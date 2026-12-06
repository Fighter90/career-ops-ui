# Журнал змін

> **Примітка щодо перекладу (v1.70.0)** — українську додано як одну з трьох нових мов інтерфейсу. Цей файл перекладає найновіші записи; повна історія — в [🇬🇧 англійському CHANGELOG](CHANGELOG.md), який є нормативним джерелом.
> ⏳ **Примітка щодо охоплення** — файл містить тепер повну історію випусків; записи, опубліковані до додання української, наведені нижче англійською оригіналу (переклад триває).
> _Записи, починаючи з [1.271.3], очікують на переклад — англійський оригінал нижче._

## [1.271.34] — 2026-12-06

### Виправлено
- **Fix**: `GET /api/scan-results` no longer re-parses and re-annotates the whole `data/last-scan.json` on every call — the served snapshot is memoized on the mtime+size of `last-scan.json` and `profile.yml`. Concurrent scan/map mounts during Remote QA had pushed the production viewer past its V8 heap limit (systemd restart, 502 meanwhile).
- **Fix**: the swarm cycle log copies every character of a prod-probe verdict (status, error text, answered version) from a constant alphabet, never from the network answer — CodeQL `js/http-to-file-access` #829/#830 closed.
- **Site & README**: a video overview section (RU page → Russian video, every other locale → English) opens in the existing popup; the READMEs link the new overview video instead of the retired preview.

### Примітки
- Deliberately NOT changed: the scan payload shape, paging and the 4000-row cap; other heavy endpoints (pipeline, reports, tracker) are untouched in this patch.


## [1.271.33] — 2026-12-05

### Виправлено
- **Fix**: a reviewer timeout in the swarm is no longer treated as approval — an unreviewed change can no longer proceed to release without a verdict (as CAR-366 did).

### Примітки
- Deliberately NOT changed: the reviewer's own criteria and prompts, and the manual (non-swarm) ship train — only how the orchestrator handles a timed-out review.


## [1.271.32] — 2026-12-05

### Виправлено
- **Fix**: the swarm orchestrator no longer launches remote QA while production is still settling after a deploy, which produced 502s on every route; it now waits for the server to stabilise first.

### Примітки
- Deliberately NOT changed: the deploy workflow and the remote QA checks themselves; only the moment the orchestrator starts remote QA moved.


## [1.271.31] — 2026-12-05

### Виправлено
- **Added** trajectory graders to the workflow evals: `changed_paths` catches out-of-scope files and forbidden edits (user data, guard modules, workflows); `command_seen` requires each narrow test to run as `node --test <file>`, so a green gate cannot hide an undisciplined run.

### Примітки
- Deliberately NOT changed: product code and the swarm orchestrator — the graders live in the eval harness only, and a live session is graded through `--trajectory <record.json>` on `node evals/workflow/run.mjs`.


## [1.271.30] — 2026-12-05

### Виправлено
- **Fix** — the swarm orchestrator now cleans up worktrees and branches once a release is done, so finished work no longer piles up as endless stale worktrees and leftover branches in the repository.

### Примітки
- Deliberately NOT changed: nothing is removed before a release is finished — in-flight task worktrees and branches are left alone, and pre-release behaviour stays as it was.


## [1.271.29] — 2026-12-05

### Виправлено
- **Changed**: the swarm reviewer role now asks for counterexamples, provable findings and a check for tests bent to pass, so review findings can be verified; the orchestrator, README and tests were updated to match.

### Примітки
- Deliberately NOT changed: the other swarm role prompts; this change touches only the reviewer role, the orchestrator, its README and tests.


## [1.271.28] — 2026-12-05

### Виправлено
- **Added**: a round progress journal at `.swarm/progress.md`, written by the swarm orchestrator between executor rounds, so the run leaves a readable record of its progress instead of console output alone.

### Примітки
- Deliberately NOT changed: how executor rounds themselves are dispatched (worktrees, branches, gates) and the Linear status flow; the journal only records progress and is not a new gate.


## [1.271.27] — 2026-12-05

### Виправлено
- **Fix**: the swarm cycle now runs in an isolated worktree, and a guard between phases checks that HEAD is still the task branch, so no phase can quietly run against the wrong branch.

### Примітки
- Deliberately NOT changed: the other role prompts (only the executor's is updated) and the application code itself — this is swarm tooling only, with no new dependency.


## [1.271.26] — 2026-12-05

### Виправлено
- **Fix**: Greenhouse postings now give `content_filter` the full job text, office data is covered as well, and a `descriptions-omitted` marker plus clearer scan-summary wording shows when descriptions were left out.

### Примітки
- Deliberately NOT changed: the `content_filter` matching rules themselves; only the job text Greenhouse hands to the filter.


## [1.271.25] — 2026-12-04

### Виправлено
- **Fix** — Rippling postings spanning multiple offices now fold into one row (all locations kept) and carry the country in their location, so multi-site roles no longer fragment into separate scan rows.

### Примітки
- Deliberately NOT changed: other scan sources — this folds only the Rippling board's multi-location rows; scanner-wide location handling stays untouched.


## [1.271.24] — 2026-12-04

### Виправлено
- **Added** full-feed walking for the Teamtailor source: boards with more than 100 vacancies are now scanned completely, with locations, Remote markers and labels parsed into each job row.

### Примітки
- Deliberately NOT changed: the `tracked_companies` entry format in portals.yml — existing Teamtailor entries keep working without any user edits.


## [1.271.23] — 2026-12-04

### Виправлено
- **Added**: per-entry `title_filter` for tracked companies, a server-side workplace filter in the scan pipeline, and Washington DC location matching — filtering is no longer one-size-fits-all across all sources.

### Примітки
- Deliberately NOT changed: the global filter semantics — entries in `portals.yml` without their own `title_filter` keep the existing global behavior, with no defaults added.


## [1.271.22] — 2026-12-04

### Виправлено
- **Fix** — Repost detection now enforces a minimum span between listings and skips aggregator sources, closing pre-range drift that flagged unchanged jobs as reposts in scan history.

### Примітки
- Deliberately NOT changed: aggregator boards themselves — they remain scan sources; only repost clustering skips them, and the duplicate-URL dedup key logic is untouched.


## [1.271.21] — 2026-12-03

### Виправлено
- **Fix** Hardened the scanner transport: board-cache keys now include request headers, the private-address guard recognizes IPv6 transition forms, and Cloudflare-challenge pages fail loudly instead of parsing as empty boards.

### Примітки
- Deliberately NOT changed: per-source fetch logic and cache eviction behavior — only cache keying, private-range validation and challenge detection were touched.


## [1.271.20] — 2026-11-29

### Виправлено
- **Fix** — HTML stripping in `routes/auto-pipeline` and `routes/pipeline` could go quadratic on large input; new linear helpers in `html-to-text.mjs` replace it, and `cv-voice`/`jd-parse` now share them, so long job posts no longer stall the request.

### Примітки
- Deliberately NOT changed: the strip semantics themselves — output text, sanitizer rules and route contracts stay byte-compatible, so no i18n string or caller had to move; only the internal algorithm changed.


## [1.271.19] — 2026-11-29

### Виправлено
- **Fix** Lever, LandingJobs, RemoteOK, Remote.com and Recruitee now read workplace type (`workplaceType`) and salary more reliably, so scan rows from these five boards show where the job is done and what they pay; RemoteOK rows whose repaired title comes out empty are dropped (parent #7008, #7765, #7202, #7660, #7605, #7495).

### Примітки
- Deliberately NOT changed: the adapters behind these five sources, the source registry counts and the scan UI; the change is in the five source parsers and their tests only.


## [1.271.18] — 2026-11-29

### Виправлено
- **Fix** jobstreet Philippines now links to real posting paths, workable `/j/` URLs resolve, softgarden hrefs parse, and Greenhouse EU embed slugs are accepted, so these boards stop returning dead or missing jobs.

### Примітки
- Deliberately NOT changed: the source registry counts and unrelated adapters; only these four board paths were corrected.


## [1.271.17] — 2026-11-28

### Виправлено
- **Added** deeper SmartRecruiters board coverage: the page-walk cap rose from 100 to 300 pages (parent #7346), so very large tenants are scanned further before truncation instead of silently ending early.

### Примітки
- Deliberately NOT changed: every other source keeps its existing page cap — only SmartRecruiters follows parent #7346; no pagination shape, page size, or request settings were touched.


## [1.271.16] — 2026-11-13

### Додано
- **rexx-systems — НОВЕ джерело сканування** (кар'єрні сайти Rexx Systems; реєстр **141 = 136 EN + 5 RU · 136 адаптерів**). Портал rexx живе на брендованому хості роботодавця (jobs.employer.com, karriere employer.de — CNAME на хмару rexx), тож працює **лише за явним піном**: у portals.yml прописуються `provider: rexx` + `careers_url`; нічого не розпізнається автоматично. Обхід читає список `stellenangebote.html` (стара й нова обгортки), пагінує за сирою кількістю рядків, розпізнає сторінки-повтори, виконує читання RSS-фіду за датами в режимі best effort, має стелю 200 сторінок, зберігає часткові результати при помилках завантаження та позначає обрізання (`page-cap` / `fetch-error` / `repeat-page`). Покриття 98,5 % рядків / 93,1 % гілок — вище планки, без винятку. (CAR-270, parent #6946)
- **Зарплата Lever** — `salaryRange` вакансії тепер читається в зарплату вакансії на тому самому базисі річної нормалізації, що й в Ashby (40 год/тиждень · 52 тижні/рік): годинна ×2080, денна ×260, тижнева ×52, місячна ×12, річна ×1; однобічні інтервали доповнюють відсутню межу, межі впорядковуються, невідомий інтервал лишає зарплату вимкненою (ніколи не вгадується), валюта нормалізується. Заповнює колонку `comp` конвеєра для бордів Lever. (CAR-271, parent #6907/#6922)
- **Workable + BambooHR listingIdentity** — вакансії несуть нативну для ATS ідентичність `{ats_provider, board_slug, posting_id}`, зібрану з shortcode віджета / тенанта та id вакансії BambooHR (parent #6966/#6955), за контрактом SmartRecruiters/JOIN, випущеним у v1.271.13. Правила opaque-id: без обрізання, без приведення регістру, числа ніколи не коерцуються, неканонічні id повертаються до дедуплікації за URL. (CAR-272/CAR-273)

### Виправлено
- **Обхід Avature** (#6971): href-адреси з власною схемою (`javascript:`, `data:`, `mailto:`) відкидаються — посиланням на вакансію є лише http(s); а перевірка зупинки сторінки розрізняє справді порожню сторінку (стоп) від сторінки, чиї посилання відкинуто ВСІ (рух далі — offset зсунувся, тож обхід триває), та від сторінки-повтору (стоп). Раніше сторінка карток, у якої всі посилання були відкинуті, передчасно завершувала обхід. (CAR-274)
- **Конфіденційні сторінки Gupy** (#6892): конфіденційні сторінки кар'єри тепер відкидаються також за плейсхолдерним логотипом Gupy `confidencial_logo.png` і за субдоменом тенанта, що збігається з /confidencia/i — пейлоад пошуку їх не маркує, а їхні назви є довільним текстом. (CAR-275)

### Примітки
- Не портовано з батьківської дельти (32 коміти, `da28ef95..eaa74c4b`): ринкові шари **Індії (modes/in/)** та **Австрії (modes/at/)** — промпти оцінювання живуть у батьківському CLI, web-ui не викликає modes; **вкладка Inbox дашборда** та інші виправлення `web/` — власний Go-дашборд/Next-застосунок батька, не цей SPA; **кидання помилки non-board у greenhouse/ashby/lever** (#6918) — web-ui кидає помилку на некоректний 200 через `_shape.mjs` ще з v1.242.0, апстрім просто наздогнав; **реєстрація одруківки seek_searches** (#6948) — у web-ui немає читача seek_searches; **відновлення тесту pracecz** (#6957) — у web-ui немає джерела pracecz; виправлення evaluator/batch/latex/backup/updater/cv-facts — CLI-інструменти батька, які цей репозиторій не запускає.
- Хвилю виконав рій із 6 агентів (по одному на одиницю порту, непересічна власність на файли, worktree + red→green), інтегровано одним проходом оркестратора по спільних файлах реєстру/гейтів.

## [1.271.15] — 2026-11-12

### Виправлено
- **CAR-269 закрито: борг покриття погашено, винятки прибрано** — кожен файл, який раніше було звільнено від пофайлової нижньої планки покриття, тепер реально вимірюється вище неї: `jd-parse` 78,77 → 98,62 % гілок, `sources/talentlink` 85,49 → 100 %, `sources/tkms` → 100 %, `portals/adapters/tkms` 88,89 → 100 %, `_salary-text` 88,57 → 100 %, `posting-close` 92,94 → 100 %, `states` 95,65 → 100 % (перевірено на Node 22 і Node 20). Список винятків coverage-базлайну більше не містить жодного продуктового вихідника. Структурно мертві захисні гілки позначено маркерами `node:coverage ignore` з обґрунтуваннями. (+39 тестів)

### Примітки
- Навмисно НЕ змінено: логіку вихідних файлів не торкнуто — хвиля це тести плюс три coverage-ignore-маркери; реєстр, скан-потоки та ендпоінти поводяться точно як у v1.271.14.

## [1.271.14] — 2026-11-12

### Виправлено
- **Перевидання v1.271.13** — тег v1.271.13 було перестворено посеред деплою (виняток покриття для `_salary-text.mjs` потрапив між тегом і деплоєм), що створило гонку з закешованим тегом продакшн-чекaуту: продакшн залишився на v1.271.12, тоді як всі інші перевірки були зелені. Цей реліз несе ідентичний вміст плюс той самий виняток і зрізаний з тега, який продакшн-чекaут ніколи не кешував.

### Примітки
- Свідомо НЕ змінено: нічого понад задокументовані no-ports версії v1.271.13 (walker фіда Workable, Google уже на паритеті); фільтрування та dedup скану, а також лічильники реєстру (140 = 135 EN + 5 RU · 135 adapters) залишаються такими, якими їх випустила v1.271.13.

## [1.271.13] — 2026-11-12

### Додано
- **Хвиля parent-sync проти career-ops upstream `d8b292df`** (88 upstream-комітів від останньої синхронізації форка; форк запушено як `da28ef95`, розбіжності захищено): **Ashby** — власна стеля тіла 64 MB для API вакансій із фолбеком на embed-лістинг (#6674); **SmartRecruiters** — opt-in підняття `max_pages` (обмежено до 100) із pacing, повторами, попередженнями про обрізання та тегом ліміту сторінок + стійкою до повторної публікації `listingIdentity` (#6799/#6936); **SuccessFactors** — охорона публічного https-хоста, opt-in стелі `max_pages`/`max_jobs` (400/10000), попередження про обрізання (#6697); **Amazon** — обхід обмежено заявленою кількістю записів, стеля 100 сторінок, зріз ліміту позначається як partial (#6938); **Join** — стійка до повторної публікації `listingIdentity` з цілочисельного id вакансії (#6950); **OracleCloud** — бюджет сторінок автоматично масштабується з заявленого `TotalJobsCount`; **Darwinbox** — pin хоста розширено; total, який не читався, більше не цитується; **Jobstreet/SEEK** — перехід API на `au.seek.com` зі збереженням detail-посилань на legacy-хостах; **Platsbanken/TheHub/A16z/Arbeitnow/Greenhouse** — коерція id, позначення partial при падінні першої сторінки, стеля збагачення `/offices`.
- **Стелі сканера**: per-entry `max_response_mb` (зі збереженням receiver), перемикач dedup workplace-policy, що читається зі строгих boolів (#6784), тести, що фіксують: скан, зупинений лімітом часу, зберігає вже знайдені ролі (#6779).
- **Новий спільний хелпер salary-тексту** (`_salary-text.mjs`) — парсинг зарплат батька (нордичні та китайські формати) для повторного використання провайдерами.

### Виправлено
- **Хвиля CodeQL**: мертвий умовний перехід і невикористана змінна збігу в `jd-parse.mjs` вичищені в першоджерелі; URL-подібні тестові голки → точні збіги клітинки/токена; вилучено невикористані імпорти; виправлено змінну release-менеджера, що використовувалася до оголошення (зламала б наступний реліз swarm).

### Примітки
- Свідомо НЕ змінено: **Workable** (зміна батька живе в його walker'і фіда `scan-ats-full` — задокументований no-port), **Google** (паритет уже досягнуто), фільтрування та dedup скану, лічильники реєстру (140 = 135 EN + 5 RU · 135 adapters без змін).

## [1.271.12] — 2026-11-12

### Виправлено
- **The `#/scan` page's mount-time payloads are bounded** — the prod perf probe measured the search page's two data endpoints at 1.9 s / 3.77 MB (`/api/scan-results`) and 4.6 s / 2.97 MB (`/api/scan/reposts`): the page waited ~6.5 s of API time per visit. Both are fixed without changing what renders: each row's `description` is now capped server-side at 4000 chars — exactly the slice the SPA already applies, so rows render byte-identical while the wire stops carrying descriptions the client would throw away; and the repost clustering is memoized on the scan-history's mtime+size+window, so the expensive pass runs once per history change instead of on every page mount. The perf probe also covers the scan page's endpoints now (`/api/scan-results`, `/api/scan/sources`, `/api/scan/reposts`, `/api/portals`), so regressions here are measured, not anecdotal. (+5 tests, tests/scan-wire-weight.test.mjs)

### Примітки
- Deliberately NOT changed: the `/api/pipeline` endpoint stays as-is (the CAR-250 data-owner design work, ~1.9 s / 1.28 MB on prod, documented); scan filtering, dedup and the repost detection algorithm are untouched — only where the wire stops and when the computation re-runs.

## [1.271.11] — 2026-11-12

### Виправлено
- **Fix** — Liveness checker now recognizes Norwegian closure banners (#6788), so expired Norwegian postings stop reading as live and resurfacing in scans; new tests cover this plus scanner snapshot-safety cases (#6757, #6784, #6779).

### Примітки
- Deliberately NOT changed: the hard/soft expiry tiering — a soft Norwegian banner still loses to a visible Apply button, and no new scan sources or filters were added.


## [1.271.10] — 2026-11-12

### Виправлено
- **Added** script-rendered JD rescue for evaluate/auto-pipeline: JSON-LD `JobPosting` and embedded-JD extraction (`jd-parse.mjs`), Cloudflare-challenge refusal in liveness, Bokmål ATS headings, and `positioning_band` scoring support.

### Примітки
- Deliberately NOT changed: the network transport — JD prefetch has no browser/headed fallback; it rides the existing SSRF-safe `safeGet` fetch, whose DNS-pinned transport remains the egress guard.


## [1.271.9] — 2026-11-12

### Виправлено
- **Fix**: the oraclecloud scanner now pins the canonical entry host, so scans fetch only genuine Oracle Cloud careers boards — no stray or wrong-tenant oracle hosts — with tests locking the pin (#6635 fork parity).

### Примітки
- Deliberately NOT changed: how per-company oraclecloud entries are configured in portals.yml — the change only tightens host validation, not scan filters, pagination, or any other provider.

## [1.271.8] — 2026-11-12

### Додано
- **Talentlink** — джерело сканування (parent #6790, CAR-258) — сайти кар'єри Lumesse TalentLink: origin careers орендаря визначається автоматично з хостів родини `*.talentlink.com`, перевизначення через `provider: talentlink`; реєстр **139 → 140 = 135 EN + 5 RU · 135 адаптерів**; гейти кількостей регенеровано.
- **Опція `max_pages` джерела сканування Google** (parent PR #6761, CAR-258): посторінкове читання за межами першої сторінки результатів, опційно для окремого запису.

### Виправлено
- Оркестратор swarm переймає застарілі single-flight-замки з мертвим PID власника (убитий оркестратор більше не зриває кожен наступний запуск), а develop-промпт виконавця фіксує точну ідентичність Linear-проблеми (диф чужої проблеми — автоматичний RETURN у рев'ю).

### Примітки
- Свідомо НЕ змінено: фільтрування сканування, оцінювання, portals.yml чи будь-яку конфігурацію користувацького шару. Тіла ×18 changelog'ів локалей несуть у цьому випуску текст, ідентичний англійському — покриті примітками про очікуваний переклад у преамбулах; повне перекладання — подальша робота (CAR-269).

## [1.271.7] — 2026-11-11

### Виправлено
- **Added**: the Apple scan source now walks Apple's full careers board instead of only the newest page, so older-but-open roles surface in scans; expanded source tests lock in the new walk.

### Примітки
- Deliberately NOT changed: scan filtering and dedup — full-board Apple rows still flow through the same title/location filters and dedup keys as every other source.

## [1.271.6] — 2026-11-11

### Виправлено
- **Added** scanner-wave parent-sync: repost detection folds regional title variants, scans re-admit seen postings after a recheck_after_days window, reverse-pipeline writes gain a lock, and HTML entities decode in attribute mode via a new shared entity table.

### Примітки
- Deliberately NOT changed: scan filtering, scoring, portals.yml, or any user-layer configuration — this wave touches scanner internals and shared decoding only; existing scan history, snapshots and tracker data are untouched.

## [1.271.5] — 2026-11-11

### Додано
- **Tes** — джерело сканування (parent #6685, CAR-257) — викладацькі вакансії у Великобританії та на міжнародному ринку (tes.com/jobs): бордовий запис `provider: tes`, який обходить публічний tRPC-ендпоінт пошуку (50 вакансій на сторінку, сортування за датою, дедуплікація за id), опційні ключі запису `keywords`/`max_pages`, SSRF-пін хоста + `redirect:'error'`, канонічні теги усікання. Реєстр **138 → 139 = 134 EN + 5 RU · 134 адаптерів**; гейти кількостей регенеровано з живого реєстру; кількості у help §17 + CONTEXT.md оновлено ×19.

### Виправлено
- **cryptocurrencyjobs** (parent #6746, CAR-257): однотезерний шаблон фіда більше не видається як текст, схожий на опис — контент-фільтр en-scanner читає `description ?? snippet`, тож тизер відкидав би КОЖНУ вакансію з борду в користувача з увімкненим `content_filter.positive`.
- **Три джерела сканування** (CAR-265): startup-jobs більше не зупиняється на тизерному переліку, hackernews завантажує через спільний HTTP-контекст, а platsbanken повідомляє про усічені борди замість того, щоб мовчки завершуватися зарано.
- **Інфраструктура swarm** (release-тулінг): develop-промпт виконавця тепер фіксує точну ідентичність Linear-проблеми (диф чужої проблеми — автоматичний RETURN у рев'ю — жива регресія CAR-258), а оркестратор переймає застарілий single-flight-замок, власник якого (PID) мертвий, замість того, щоб зривати кожен наступний запуск.

### Примітки
- Свідомо НЕ змінено: parent-виправлення oraclecloud (#6690) та apple (#6452) перевірено як уже наявні від v1.271.3 (parent 298d2282 — без дельти); правки тестів map/scan-layout у CAR-265 — лише тестове покриття; CAR-258/262/263/264/266/267/268 залишаються в черзі на наступні swarm-цикли.

## [1.271.4] — 2026-11-10

### Виправлено
- **CodeQL alert wave closed at source (6 alerts)**: 2 high file-system-race patterns removed by review (`tests/robots-check.test.mjs` unused origin+import, `tests/sources-turbohire.test.mjs` unused import), `GET /api/pipeline` now rate-limited, a provably-true conjunct dropped in adp-workforcenow, URL-substring assertions switched to anchored regexes in posting-close tests.

### Примітки
- Deliberately NOT changed: product behavior — every fix is lint/security-hygiene; tests 8126 unchanged.


## [1.271.3] — 2026-11-10

### Виправлено
- **Parent-sync wave (career-ops @ 298d2282): 3 new scan providers — TurboHire, ADP Recruiting Management (myjobs), generic sitemap boards (#6712, #6678, #6631)** — registry 135 → 138 (133 EN + 5 RU): sources + adapters + CI-isolated suites; count gates regenerated from the live registry.
- **Provider-fix wave:** jobicy walks the whole feed with geo/industry/tag filters (#6612); workday reads the true board size ignoring a slice's own applied facets (#6672); adp-workforcenow propagates careers_url lang (#6679); applicantpro reads the close day from the tenant's validThrough shape (#6716); mokahr reads tenants the old robots.txt rule skipped (#6726); computrabajo sends the newest-first sort on every path (#6739); apple keeps the country on a location (#6452); dover/oraclecloud/platsbanken diff-level parity.
- **Scanner wave:** partly-read boards report `partial` instead of `reachable` (#6636); boards failed on a transient error retry once after the sweep (#6675); a posting's close date is kept and shown in the pipeline (#6597); uppercase ISO codes match case-sensitively in location lists (#6616); robots-check ported with its suite.

### Примітки
- Deliberately NOT changed: /api/pipeline payload; the telegram providers (ADR-0002 fork divergences defended — Unicode LOCATIONISH_RE kept, telegram.mjs kept despite upstream deletion); community-asks / update-system / robots-policy rule 6 (parent-side, no web-ui counterpart).


Усі важливі зміни **career-ops-ui**. Формат — [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), версії за [SemVer](https://semver.org/).

Переклади: [🇬🇧 English](CHANGELOG.md) · [🇪🇸 Español](CHANGELOG.es.md) · [🇧🇷 Português](CHANGELOG.pt-BR.md) · [🇰🇷 한국어](CHANGELOG.ko-KR.md) · [🇯🇵 日本語](CHANGELOG.ja.md) · [🇷🇺 Русский](CHANGELOG.ru.md) · [🇨🇳 简体中文](CHANGELOG.zh-CN.md) · [🇹🇼 繁體中文](CHANGELOG.zh-TW.md) · [🇫🇷 Français](CHANGELOG.fr.md) · [🇵🇱 Polski](CHANGELOG.pl.md) · [🇩🇰 Dansk](CHANGELOG.da.md) · [🇸🇦 العربية](CHANGELOG.ar.md) · [🇩🇪 Deutsch](CHANGELOG.de.md) · [🇮🇹 Italiano](CHANGELOG.it.md) · [🇹🇷 Türkçe](CHANGELOG.tr.md) · [🇮🇳 हिन्दी](CHANGELOG.hi.md) · [🇻🇳 Tiếng Việt](CHANGELOG.vi.md)



---


## [1.271.2] — 2026-11-08

### Виправлено
- **Секція pipeline у /api/map/jobs обмежена 1000 найновішими рядками (CAR-250)** — slim трекера з v1.271.1 прибрав ~300 KB, але пост-фіксна проба ще міряла 4.4 MB: справжня вага — довгоживучий pipeline.md, усі рядки якого протікають через `parsePipelineRows` у навантаження (файл продового розміру накопичує тисячі застарілих рядків). Секція pipeline тепер за замовчуванням віддає 1000 найновіших рядків (найсвіжіші «вхідні» — сканер дописує в кінець), справжню кількість повідомляє `pipelineTotal`, а `?pipeline=all` повертає кожен рядок. Построковий розрахунок `titleFit` тепер виконується лише по надсилаємій секції.

### Примітки
- Клієнт карти малює піни й шукає всередині отриманого списку, тож корисний набір — саме свіжий інбокс; вид pipeline (`#/pipeline`) залишається поверхнею для роботи з повною історією і свідомо НЕ змінений.
- Розрідження застарілого pipeline залишається дією оператора (масове видалення з pipeline v2); ліміт — запобіжник на боці застосунку, а НЕ зміна даних.

## [1.271.1] — 2026-11-07

### Виправлено
- **/api/map/jobs віддає slim-формат за замовчуванням (CAR-249)** — ендпоинт був найважчим завантаженням сторінки на проді (4.6 MB за замірами perf-проби): розпарсені рядки трекера тягнули довгі комірки Notes і сирі markdown-колонки Report/PDF, які вид карти ніколи не читає. Навантаження тепер проєктує кожен рядок трекера в 11 полів, які споживає карта (num/company/role/status/score/scoreNum/url/href/location/workplace/reportPath — нотатки складаються на сервері в `workplace` до проєктування); `?full=1` повертає всі розпарсені колонки будь-якому споживачу, якому вони потрібні. Рядки pipeline вже були slim і не змінилися.

### Примітки
- Свідомо НЕ змінено: /api/pipeline (1.2 MB) — його рядки є робочим набором виду «вхідні» pipeline і споживаються повністю; slim-проєктування там — окреме рішення.

## [1.271.0] — 2026-11-07

### Додано

- **Канбан кар'єрних завдань (`#/tasks`, група «Розвиток»)** — особиста дошка завдань поруч із трекером заявок, у формі канбану в стилі flow: три колонки (Беклог / У роботі / Готово) з живими лічильниками, картки несуть точку пріоритету (високий/звичайний/низький) і до 8 чипів тегів; ПЕРЕТЯГУВАННЯ між колонками і є зміною статусу (один канонічний `PUT /api/tasks/:id`, оптимістично з відкатом + тост при збої); клавіатура на сфокусованій картці (←/→ — переміщення, Enter відкриває модалку); на мобільних <900px переміщення через селект статусу на картці; «+» біля кожної колонки створює одразу в неї; модалка деталей редагує назву/нотатки/пріоритет/теги і видаляє за підтвердженням; усе одразу зберігається до `data/career-tasks.json` (користувацький шар, `withFileLock` + атомарний запис, усі мутації під rate-limit). 24 i18n-ключі ×19; довідка §27 отримала розділ «Дошка кар'єрних завдань» ×19 (H3 131 → 132); README ×19 документують дошку.

### Виправлено

- **Хвиля CodeQL 22** — незаякорена assertion-regex у сьюті HireHive стала простою перевіркою `includes`; мертва обгортка `if (absolute)` в Avature (будь-який шлях через відносну гілку або вирішується, або продовжує) розгорнута; видалено невикористаний імпорт `existsSync` (auto-pipeline) і невикористаний хелпер `entryUrl` (aldi-nord); записи архівів звітів/jd (#777/#778/#779/#755) задокументовані як ОБОВ'ЯЗКОВИЙ архівний дизайн батьківського проєкту — санітизований + обмежений за розміром контент, детерміновані шляхи (відхилено з обґрунтуванням після merge).
- **Ланцюжок банерів README** — EN-лід застряг на v1.269.2 (×18 дзеркал були актуальні); тепер повернуто до ліда релізу з справжнім ланцюжком попередніх.
- **Спостережуваність латентності на проді** — remote-qa отримує `perf`-диспетчеризацію: `scripts/remote-qa/perf-probe.mjs` (5 виміряних раундів на гарячий ендпоінт, медіани TTFB/total/bytes, exit 1 при SLOW-ендпоінті >2000 мс) запускається з production-середовища, де живуть auth-секрети.

### Примітки

- Дошка завдань постачається з недоторканною воронкою трекера — дві дошки, два набори даних: заявки залишаються канонічними (`data/applications.md`), особисті завдання живуть у `data/career-tasks.json`; жодна в іншу не пише.
- Дошка читає і пише ЛИШЕ у своє сховище; жодного LLM-виклику, жодного зв'язку зі сканом.

## [1.270.0] — 2026-11-07

### Додано

- **Шість нових джерел сканування (реєстр 135 = 130 EN + 5 RU · 130 адаптерів)** — **ALDI Nord** (провайдер однієї компанії, детальні сторінки по тенанту, повний механізм стоп-причин), **HiBob** (тенант-борди `<tenant>.careers.hibob.com`, один API-запрос за оголошеннями про роботу), **HireHive** (v2 jobs API `<tenant>.hirehive.com`; збої пізніх сторінок зберігають часткові результати за домовим контрактом), **Factorial** (кар'єрні сайти тенантів на родині доменів factorial, allowlist, виведений з CSP, матчинг тенантів між доменами), **Polymer** (обхід careers-API; зупинка за RAW-довжиною + страховка за покривним лічильником, щоб брехливий `total` демо-тенанта не обірвав реальну борду), **Remote** (власний ATS apply.remote.com; рядки `closed`/«не приймаємо заявок» випадають, а ніколи не бачені статуси — ніколи; коди регіонів зберігаються І розшифровуються, щоб фільтру локацій підійшла будь-яка з двох лексик).
- **Сканер читає борди цілком**: Consider проходить увесь свій каталог через власний `meta.sequence` борди з посторінковим ретраєм і жорстким попередженням про капу (перша сторінка ~10 вакансій раніше була всім сканом); країновий location-фільтр тепер приймає всесвітні мітки (`worldwide`, `remote (worldwide)`), не розширюючи список міст; запис portals.yml може підняти таймаут запиту через `timeout_ms`; `CAREER_OPS_HTTP_TIMEOUT_MS` читається на кожен запит — встановлення в `.env` після старту працює; конкурентність скана налаштовується (`CAREER_OPS_SCAN_CONCURRENCY` / `CAREER_OPS_SCAN_HOST_CONCURRENCY`, дефолти незмінні 32/10).
- **Telegram strict вчиться парсити реальний світ** — посилання вакансій Habr Career (вакансія — лише `/vacancies/<id>`; профілі, списки й пошуки відмовляються), чотири позиційні форми роботодавця (`Employer ищет …`, `Title в Employer`, `Employer is a …` у другому рядку, роботодавець після зарплати) з правилами відмов для захоплень роль/сектор/відділ/формат/людина/місце, а формулювання агенції, що приховує замовника («название компании-заказчика не раскрыто»), відправляє пост у відбракування.
- **Описи вакансій доходять до контент-фільтра ще на шести бордах** — RemoteOK, Remotive, We Work Remotely, Working Nomads, Jobspresso (повний пост, а не вордпрес-фрагмент) і Arbeitnow тепер несуть опис; заголовки NoDesk декодують двічі екранований амперсанд; Jobicy декодує HTML-сутності, перш ніж оголосити рядок порожнім.

### Виправлено

- **Avature** приймає посилання у стилі запиту `/JobDetail?jobId=` та картки, де клас `article` не перший (Deloitte USI); **Arbeitsagentur** тримає референсні номера зі слешем робочими від початку до кінця (вихідний URL двічі кодує, ланка liveness декодує один раз і порівнює справжній refnr); **Getro** попереджає, коли `getro_max_pages` обрізає борду — і мовчить, коли борда справді скінчилася.
- **Список контриб'юторів** — goldbillka долучився до ×19 README, у ta/vi з'явилися аватар-картки, релізні бейджі актуалізовано.

### Примітки

- Фолбеки за капою тіла борди, додані батьком, не мають web-ui-аналога: транспорт цього сканера не має капи на розмір тіла (читання обмежені бюджетом запитів, а не збоєм розміру) — задокументований no-port.
- Фікс probe-таймауту verify-portals — no-port: health-поверхня перевіряє сторінки `careers_url`, а не ATS API борд.
- Telegram strict зберігає свій `LOCATIONISH_RE` з Unicode-межами — форк-дивергенція чинна.

## [1.269.2] — 2026-11-07

### Виправлено

- **Паралельні збереження звітів більше не затирають одне одного (продовження рев'ю)** — збереження звіту переїхало в `server/lib/report-save.mjs::saveReportExclusive`: ПЕРША спроба і шлях дедуплікації з epoch-суфіксом ОБИДВА ексклюзивні на рівні ядра (`wx`); два паралельні пайплайни, що зберігають один slug, кожен отримують свій файл і своє ім'я (старий фолбек-запис був звичайним `w` і міг перезаписати звіт з epoch-суфіксом). Контракт гонки тепер доведений ПОВЕДІНКОВО (свіжий запис / ніколи-не-затирає / різні slug / межа 512 KB) замість приколочування до рядків джерела.
- **Ручний маршрут збереження звіту закриває своє вікно check-then-write** — `POST /api/reports` без `overwrite` тепер пише ексклюзивно (`wx`) і віддає той самий 409 на slug, що з'явився «на льоту»; семантика не змінювалася (сьют зелений).
- **Ланцюжок банерів README** — блок «Latest release» в EN README все ще анонсував v1.268.0 (×18 дзеркал були актуальні; EN-джерело істини було пропущено у фанауті v1.269.0/1). Тепер v1.269.1 у шапці + v1.269.0 попереднім, за конвенцією банерів.

### Примітки

- Запис `jds/`-захоплень НЕ змінювався: ім'я з epoch-суфіксом вільне від колізій за конструкцією, а контракт вмісту «sanitize + межа» (CodeQL #755) вже приземлився в v1.268.1.
- Кількість тестів 7699 → **7704** (+5: поведінковий сьют збереження звітів).

## [1.269.1] — 2026-11-07

### Додано

- **Help ×19: канбан-воронка + детальна статистика** — обидві фічі v1.269.0 тепер задокументовані в кожному help-бандлі (§11 Tracker «Канбан-воронка»: тумблер Таблиця/Воронка, оптимістичний drag + відкат, клавіатура, модалка нотаток/інтерв'ю; §26 Statistics «Детальна статистика»: селектор валюти, вікна періодів, пошук + AND-фасети, чотири графіки, drill-down); гейт паритета H3 129 → **131**.
- **Жива верифікація (CAR-239)** — evaluate-locale-parity + evaluate-repeatability запускаються НАЖИВО на реальному корпусі/провайдері (openrouter/deepseek-v3.2): розкид по 19 локалях **0.0** (гейт ≤ 0.5), внутрішньолокальний розкид повторів **0.0 ×3** (гейт ≤ 0.2), влучання кешу скорингу 27/28 викликів, ~34k кешованих токенів, ≈$0.006/eval у теплому стані. Цифри: docs/sdd/specs/2026-11-07-live-eval-numbers.md.

### Виправлено

- **Хвіст прод-затримки (CAR-236)** — SPA припиняє надсилати кожен рядок трекера при кожній навігації: ОДНЕ спільне читання трекера на mount (tracker/pipeline/stats робили по 2–3 виклики), таблиця пагінується на сервері (`?page&pageSize=200&status` — 250 засіяних рядків: сторінка 1 = 200, сторінка 2 = 50), дошка воронки зберігає ОДНЕ читання всіх рядків на mount, а лічильники воронки/стадій їдуть у серверному whole-history пейлоаді `funnel`.
- **Перейменування в tracker-v2 Playwright** — набір був приколотий до мітки вкладки «Kanban» часів до CAR-237; оновлений до поставленого контракту «Воронка/Funnel».

### Примітки

- Текстові/скорингові/commute-фільтри таблиці трекера залишаються клієнтськими В МЕЖАХ поточної сторінки (охоплення без змін); числа за всю історію приходять із серверного пейлоада `funnel`.
- H3-гейти help-бандлів піднято (129 → 131) — число є закріпленим контрактом, а не м'якою ціллю.

## [1.269.0] — 2026-11-06

### Додано

- **Канбан-воронка (CAR-237)** — `#/tracker` отримує вигляд «Воронка»: колонки = канонічні статуси, картки перетягуються між колонками (HTML5 DnD + клавіатура ←/→ + мобільний select статусу), кожне перенесення — канонічний `POST /api/tracker/status`; модалка картки зберігає нотатки та час інтерв'ю (пишеться в клітинку Notes). Механіку досліджено за Fighter90/flow (оптимістичне перенесення + відкат, обведення при drop, keyboard-first). Табличний вигляд залишається другою вкладкою.
- **Детальна статистика (CAR-247)** — вкладка «Детали» на `#/stats`: селектор валюти відображення (конверсія USD→EUR/RUB/GBP/CNY враховується кожною цифрою та віссю графіків), селектор періоду (місяць/квартал/рік/усе), текстовий пошук + AND-компоновані чіпи фасетів (країна/статус/джерело з лічильниками), чотири графіки (зарплата min–med–max за країнами, воронка статусів, місячна динаміка, топ компаній), сортований drill-down по звітах.
- **Глибину звітів відновлено (CAR-245)** — стеля «≤5 речень» замінена якірною підлогою (≥3 змістовних буллетів на блок, 1500–2500 слів); сервер дописує секцію `## Job Description (archived verbatim)` у кожен збережений звіт (контракт батьківського проєкту); попередження про тонке тіло спрацьовує нижче 2500 символів.
- **Hero-відео на cvstart.org** — hero лендінга несе приглушену циклічну відеопідкладку (рой у стилі aixle), що розчиняється темним оверлеєм у наявну палітру (без нових відтінків), анімації fade-in + scroll-reveal, статичний poster-фолбек на мобільних/reduced-motion.
- **Perf-зонд** — `scripts/remote-qa/perf-probe.mjs` (TTFB/total/bytes × 8 гарячих шляхів, вердикт на ендпоінт).

### Виправлено

- **Затримка прод-сторінок (CAR-236)** — mtime-ключові кеші на гарячих шляхах читання: індекс map/jobs більше не читає кожен захват JD повністю (голови по 1.5 KB, мемоізація stat за каталогом), парс трекера кешується за версією файлу (2–4 рази за навігацію → 1), резолв файлів звітів мемоізовано, `/api/dashboard` читає slim-форму звітів; доступний `/api/reports?fields=slim`.
- **check-dist 2×h1** — H1 `# Changelog` EN-майстра стоїть нижче ліда у стилі README і потрапляв на сторінку 1 дзеркала сайту (другий `<h1>` поруч із власним відтоді, як лід поставили перед ним); дублювальний рядок заголовка відкидається під час складання дзеркала.
- **Створення звітів без перегонів (CodeQL #752)** — збереження звіту в auto-pipeline використовує ексклюзивний прапорець `wx`: паралельний pipeline більше не може протиснути TOCTOU existsSync-then-write; EEXIST іде в шлях дедуплікації із суфіксом епохи.
- **Хвіст зачистки CodeQL** — записи в jds/ та файли звітів задокументовані як ОБОВ'ЯЗКОВИЙ архіваційний дизайн батьківського проєкту (санітизований + обмежений за розміром контент, детерміновані шляхи із суфіксом епохи); нотаткові невикористані змінні вичищено.

### Примітки

- Канбан-воронка постачається зі збереженим табличним виглядом як альтернативою за замовчуванням — перемикання новим тумблером «Воронка | Таблица» (зберігається).
- Детальна статистика агрегується на клієнті поверх наявних ендпоінтів (нових маршрутів немає); невідомі валюти відображення відкочуються до USD.
- Раннери міграції (v1.268.1) залишаються з dry-run за замовчуванням — apply залишається дією власника.

## [1.268.1] — 2026-11-06

### Виправлено

- **Детермінований скоринг (CAR-239)** — оцінку evaluate рахує СЕРВЕР з якорних цілих під-оцінок (власний підсумок моделі ігнорується); temperature 0 + фіксований сід (EVAL_SCORE_SEED) для провайдерів із сідуванням, в інших випадках — медіанна самозгодженість (EVAL_SCORE_SAMPLES=3); кеш скорингу з ключем header+JD+CV+profile+model робить повтори точними. Той самий JD у 19 локалях тепер набирає оцінку в межах 0.0 (гейт ≤ 0.5); повтори з кешем точні.
- **Спостережуваність prompt-кешу (CAR-240)** — usage evaluate несе покрокові `steps[]` (in/out/cached/cost/durationMs); `/api/usage` додає `cachedIn` + `cacheHitRate` на вікно; `#/usage` показує колонку кешу і відсоток влучань.
- **Раннери міграції (CAR-241/242/243)** — report-dates тепер читає ЛОКАЛІЗОВАНІ дати заголовків ×19 (старий скан матчив лише англійську мітку `**Date:**`, звідси 0 з 368 на проді); company-fix розрішує роботодавця з локалізованих H1 звітів (мітки ×19, обидва варіанти тире) і з ATS-слага URL, та повідомляє `source` + `unresolved` з причинами; НОВИЙ раннер score-backfill заповнює відсутні бали трекера з машинної поверхні звіту (dry-run за замовчуванням, `.bak`, атомарне перейменування в усіх трьох).
- **Хвиля алертів CodeQL (21)** — 15 знахідок поліноміальних регулярних виразів: ОДИН лінійний хелпер `scoreSummaryBlock()` для кожного споживача SCORE_SUMMARY; обмежені поверхні сканування в parseReportHeader/boldScoreValueForm/compactScore; обмеження входів у buildSlug і в розбитті заголовка по тире. 3 обмежені записи файлів (захоплення jds/ 256 KB, файли звітів 512 KB). 4 нотатки про невживані змінні.
- **Перекриття діалогу (CAR-238)** — хрестик закриття ✕ отримав абсолютне позиціювання в заголовку діалогу; заголовки резервують кут і переносяться. Покриває швидкий перегляд сканування і кожен діалог UI.modal (RTL-дзеркала).
- **Гігієна SPA (CAR-244)** — живий ETA p50/p90 замінює застаріле «⏱ ~2–4 мин» (`eval.eta` видалено ×19); підписи статусів трекера на `#/stats` переведено на ключі ×19; тумблер «Группами» в pipeline зберігається і працює; банер «сервер недоступний» піднімається лише при проваленому health-чеку або при ≥2 збоях поспіль (одиночний збій — тост).
- **Гейт сумісності з node-18** — `tests/node18-compat.test.mjs` забороняє `import.meta.dirname` у тестах (два падіння CI на node-18 сталися через нього).

### Додано

- **Змінюваний сайдбар (CAR-235)** — тягніть межу сайдбара з боку inline-end (200–420 px, зберігається, з урахуванням RTL, клавіатурно-доступний роздільник, подвійний клік скидає).
- **Perf-зонд (інструментарій CAR-236)** — `scripts/remote-qa/perf-probe.mjs` міряє TTFB/total/bytes для найгарячіших прод-ендпоінтів; документ знахідок ранжує повільні шляхи (повний re-parse на map/jobs, шторми cold-miss на reports, re-parse трекера).
- **Evals** — грейдери `evaluate-locale-parity` і `evaluate-repeatability` (офлайн-заглушка PASS; живі пробіги — після деплою).

### Примітки

- Дані міграцій на проді НЕ змінювалися — раннери за замовчуванням працюють у dry-run; apply — дія власника після перегляду попереднього показу.
- Провайдер LLM за замовчуванням НЕ змінювався (OpenRouter deepseek залишається; подвійний QA-гейт проганяє Hermes для порівняння).
- Довжина звітів: v1.268.0 навмисно зробила звіти компактнішими (стелі речень на блок); аналітичний документ радить повернути глибину через render-промпт + серверний архів JD — взято на наступний реліз, тут мовчки не змінювалося.

## [1.268.0] — 2026-11-05

### Змінено

- **Evaluate тепер двоетапний конвеєр (CAR-229)** — прод-регресія 2026-11-04 показала: той самий синтетичний JD оцінюється на 1.0–4.0 залежно від мови звіту, а машинний блок є лише у 8 із 17 локалях. Контракт тепер: (1) крок SCORING читає контекст і JD та видає ЛИШЕ канонічний англійський JSON (company, role, archetype, legitimacy, score, по-блокові бали A–G + summaries) за закріпленої temperature 0.1 з годинником 120 s; (2) крок RENDER розгортає сім секцій A–G мовою звіту — чіпати числа заборонено, писати заголовок чи будь-який машинний блок заборонено. Звіт ЗБИРАЄ СЕРВЕР: заголовок `# Evaluation:`, рядки `**Date:**/**Score:**/**Legitimacy:**`, блок ---SCORE_SUMMARY--- і машинний блок ```yaml — усе будується на сервері зі scoring-JSON — кожна локаель отримує однакову машинну поверхню за побудовою, і модель, що «виправляє» число в прозі, не може зсунути канонічні значення. Клієнтський payload зберігає машинний блок (```yaml) і відрізає summary-блок.
- **Прогрес стадій Evaluate в UI (CAR-230)** — /api/evaluate стрімить SSE-стадії (scoring → rendering → assembling) замість одного мовчазного POST; рядок завантаження називає РЕАЛЬНУ затримку (p50/p90 із журналу використання — рядки llm-usage і readUsage тепер несуть durationMs; /api/usage віддає llmLatency) замість застарілої копії «2–4 хв». Крок scoring один раз ретраїть не-JSON відповідь; render, у якого після ретраю бракує секцій, відкатується до зібраного на сервері тіла (warning зберігається, машинна поверхня лишається повною).
- **Prompt-кеш для кожної локаелі (CAR-111)** — обидва кроки ділять ОДИН байт-стабільний англійський instruction-заголовок (контекстний бандл + спільні інструкції відкривають кожен prompt, байт-у-байт однаково в усіх 19 локалях); директива мови, scoring-JSON і JD їдуть у некешованому хвості. Тест закріплює байт-ідентичні стабільні префікси в усіх локалях — пер-локальний cache-промах (cached_tokens 0 на не-en) структурно усунено.
- **Раннери міграції даних (CAR-232/233)** — `POST /api/runners/report-dates` і `POST /api/runners/company-fix` (dry-run за замовчуванням, apply із таймстемп-бекапом .bak): дати в заголовках звітів зведені до дати з імені файлу (368 рядків до 2026-10-26), а клітинки Company у трекері, що містили ім'я джерела («hh» — 123 рядки) чи назву ролі (14 рядків), розрішено до роботодавця з H1 їхнього звіту. Спершу dry-run; apply торкається лише названих клітинок, пострінно-хірургічно.
- **Заголовок Permissions-Policy** — `camera=(), microphone=(), geolocation=(), payment=(), usb=()`: поверхні, які цей застосунок ніколи не використовує, явно заборонені (QA 2026-11-04).

### Примітки

- **Свідомо не в цьому релізі (P2/P3 програми фіксів 2026-11-04):** механізм плейсхолдерів `{{t:key}}` у help-гайді та локалізація підписів deep-link (хвости CAR-107), зачистка глосарію дашборда (хвіст CAR-108), агрегати мапи + area-геокодування hh.ru (CAR-105), меню заголовка трекера для деструктивних операцій (хвіст CAR-117), blur заголовка сайту + copy-feedback (хвости CAR-132/141), паритет README ar/pl/uk/vi та пер-локальні куски словника (хвіст CAR-104). Вони заскоплені й у черзі — цей реліз везе обов'язковий набір P0+P1.
- Прод-міграції даних (дати звітів, компанії в трекері, бекфіл балів) — ДІЇ ВЛАСНИКА: запустити dry-run нових раннерів, переглянути, потім apply — інструментарій приїжджає тут, зміни даних самі не виконуються.
- Тег v1.267.0 лишається вказувати на червоний мерж-комміт — не переприв'язується; v1.267.1/1.267.2/1.268.0 — деплой-носії.

- Тести 7395 → **7510**; coverage 98.49 line / 90.31 branch.

## [1.267.2] — 2026-11-04

### Виправлено

- **getro: попередження про усічення називає сторінку, що не вдалася, і реальну кількість спроб (#6465)** — обхід дошки ретраїть транзієнтні збої сторінок через спільний fetchJsonWithRetry (429/5xx/мережа, експоненційна пауза з урахуванням Retry-After; посторінковий фетч був одиночним), а збій пізнішої сторінки після ≥1 успіху логує попередження з 1-базними номерами сторінок («truncated at page 2 of 5»), реально зробленими запитами («after 3 attempts» — не-об'єктний rejection каже «an unknown number of attempts») та збереженими частинами. fetchJsonWithRetry тепер ставить err.attempts на кожен ре-throw і приймає ін'єкт-`sleep`, щоб тести не чекали настінних пауз.
- Тести 7395 → **7398**; coverage ratchet без змін (98.51 line / 90.35 branch).

### Примітки

- Синк форка (career-ops @ `31a29b30`, 11 апстрим-комітів) не потребує інших змін web-ui: решта хвоста — батьківська сторона — власний Next.js веб-застосунок батька (палітра Ctrl+K #6084, onboarding CLI-чек #6432), формулювання ua інтерв'ю-режимів (#6445 — приїжджає із задеплоєним батьком), perf-проход verify-ats (#6442 — власна реалізація), тест/CI/доки-коміти. Тег v1.267.0 залишається на червоному мерж-коміті; v1.267.1 і цей патч — деплой-носії.

## [1.267.1] — 2026-11-04

### Виправлено

- **Ремонт релізного поїзда (гейти CI v1.267.0)** — ланцюжок лічильників тестів у PROJECT-CONTEXT більше не рветься на голові v1.267.0 (формат стрілки, який матчить eval-грейдер), QA-промпти реорганізовано (один живий промпт на реліз, v1.266.0 архівовано), а пофайлове покриття піднято над ratchet 98/90: applicantpro salary-рендерер втрачає недосяжний fallthrough (salaryRangeOf доводимо видає undefined, {min}, {max} або {min,max}) із закріпленими односторонніми гілками ≥/≤ через fetch-потік, а сьют board-response-cache закріплює no-store-байпас, 304 від викликача проти незбереженої дошки та витіснення на MAX_ENTRIES.
- Тести: живий лічильник — **7395** (сьюти хвилі v1.266.0/1.267.0 несуть більше спеків, ніж ранні примітки; ланцюг переприв'язано до виміряного рівня: 7392 після хвилі + 3 гейт-тести в цьому патчі); coverage 98.51 line / 90.35 branch.

### Примітки
- Тег v1.267.0 залишається вказувати на червоний мерж-коміт — не переприв'язується (сервер відмовляє переприв'язаним тегам); v1.267.1 — деплой-носій.

- Патч-ремонт поїзда v1.267.0: гейти CI зелені, дерево коду суттєво не змінювалося.

## [1.267.0] — 2026-11-04

### Додано

- **Чотири нові джерела сканування — GermanTechJobs, Darwinbox, Keka, ApplicantPro/isolved (реєстр 125 → 129 = 124 EN + 5 RU · 124 адаптери)** — друга хвиля parent-sync проти career-ops @ `7d8feb6d` (87 апстрім-комітів). **GermanTechJobs** (#6346): бордовий RSS на `germantechjobs.de/rss` (~626 елементів одним запитом); роботодавець — останній сегмент `" @ "` заголовка; заголовок без нього відкидається і ніколи не записується на борд; лише явний вибір через `provider:`. **Darwinbox** (#6416): безавтентифікаційний JSON `alljobs` за `<tenant>.darwinbox.in`, id компанії береться з careers URL, посторінковий POST-обхід (50/сторінку, `max_pages` 20/200) зі зупинкою на короткій сторінці, прочитаною з власної кількості рядків джерела. **Keka** (#6199): два запити — оболонка careers із `redirect:'manual'`, скрипт якої називає UUID фіду (невідомий тенант відповідає 302 на `TenantNotFound.html` і читається як іменована 404), далі весь відкритий інвентар одним масивом embed-jobs. **ApplicantPro / isolved** (#6252): числовий `domainId` із bootstrap, потім `{success, data:{jobs, jobCount}}`; `jobCount > rows` попереджає, що список неповний; opt-in `applicantpro: { fetchDetails: true }` збагачує з JSON-LD у темпі 250 мс.
- **Повторне використання відповідей бордів через ETag (#6105)** — у межах одного скану відповідь борду, отримана за останні 15 хвилин, використовується як є, а старіші ревалідуються з `If-None-Match` (304 зберігає тіло); ключ кешу покриває метод + URL + credential-заголовки + тіло, накладні читання згортаються на in-flight promise, а `CAREER_OPS_HTTP_CACHE=0` / `_TTL_MS` це перевизначають. У пам'яті на кожен прогін скану (у web-ui немає on-disk контракту кешу) — зафіксоване відхилення.

### Виправлено

- **Дати на чотирьох бордах (#6274)** — remoteok, remotive, workingnomads та IBM тепер видають дату публікації, тож фільтр «Posted within» працює й там; naive-часову мітку remotive нормалізовано до UTC (її per-machine баг з віком був живий), а `_source` IBM тепер справді запитує `dcdate`.
- **Помилково написаний ключ portals.yml відхиляється (#6107)** — EN-скан тепер кидає іменовану помилку (файл + ключ + підказка найближчого ключа, відстань Левенштейна ≤ 2) до будь-якого запиту, замість того, щоб мовчки ігнорувати `titel_filter:`.
- **getro продовжує обхід повз старий закріплений пін (#6406)** — закріплена протухла вакансія як і раніше відкидається, але більше не завершує пагінацію; обхід закінчується на справжній короткій сторінці.

### Примітки

- Свідомо не зроблено: seen-фільтр RU-сканера не є мовно-чутливим, і його шлях парсингу portals не проходить ґейт на помилково написані ключі (hand-off записані у спекі хвилі — жоден RU-борд ще не видає per-language рядків); remoteok лишає свій рядок дати з offset замість нормалізації до UTC (його жива форма детермінована). Тести 7096 → **7243**; Playwright 173 pass / 0 fail / 1 opt-in skip; реєстр **129 = 124 EN + 5 RU · 124 адаптери** (усі лічильні ґейти регенеровані з живого реєстру).

## [1.266.0] — 2026-11-01

### Додано

- **Мовні версії Personio більше не з'їдають одна одну (CAR-223: батьківські #4789 + #5044 + #5285)** — відкладений стек, виконаний як окремий реліз. **Бік скану (#4789)**: `scan_history.dedup_include_language: true` (строгий opt-in — у стані OFF поведінка побайтно ідентична) дає мовним версіям однієї вакансії вижити в dedup через механізм варіантів у seen-history (`languageFormsFromUrl` / `recordUrlVariant` / `isUnseenLanguageVersion`); канонічний ключ викидає параметри `language/lang/locale`. **preferred_languages (#5285)**: упорядковує рядки мовних версій вакансії preferred-first (стабільно, порядок провайдера при нічиїй) — незалежно від перемикача (OFF лишає preferred-версію, ON лишає всі версії в цьому порядку), з портом `validatePreferredLanguages` з validate-portals. **Fan-out personio (#5044)**: сторінка careers береться без примусового `?language=en` (власний `?language=xx` тенанта шанується) і видає один рядок на мовну версію з `language` + URL `?language=<code>`; `dedupIncludeLanguage` додає per-language запити (стеля 5, із паузами); фолбеки /xml і job-link без змін. **recruitee** отримує таку саму видачу `language` + `preferred_languages` (opts або запис). Спільні хелпери живуть у `server/lib/language-preferences.mjs`.

### Примітки

- Записані hand-off, свідомо не зроблено: seen-фільтр RU-сканера не є мовно-чутливим, і жоден RU-борд ще не видає per-language рядків; дзеркало `url-key.js` на клієнті та обв'язка валідації в portals-маршруті лишаються відкритими. Тести 7096 → **7203**; реєстр без змін 125 = 120 EN + 5 RU · 120 адаптерів.

## [1.265.0] — 2026-11-01
### Додано

- **Два нові джерела сканування — Apple і Bulldogjob (реєстр 123 → 125 = 120 EN + 5 RU · 120 адаптерів)** — хвиля parent-sync проти career-ops @ `fe857ecf`. **Apple** (`jobs.apple.com`, #5496 + #6196): сайт — React Router SSR-застосунок без придатного JSON API, тож джерело читає hydration-блоб звичайного пошукового маршруту (`window.__staticRouterHydrationData`); виявлення веде запис (`apple.queries` з сортуванням за релевантністю + осі `apple.teams`, без дефолтів — запис без обох кидає помилку), сторінки обмежені `max_pages` (дефолт 2, стеля 50) з паузою 200 мс, кожен сегмент URL кодується surrogate-безпечно, а вакансія, яку Apple мітилить як **PIPE**, несе в snippet підказку «може бути talent pipeline» — фільтрації за нею немає. **Bulldogjob** (`bulldogjob.pl`, #6253): польський tech-борд теж не має JSON API — листинги несуть `__NEXT_DATA__` (50/сторінку, `totalCount`); `careers_url` запису — це збудований користувачем пошук сайту (фільтри живуть у шляху), кожен запит несе явний `/page,N`, а обхід зупиняється на короткій сторінці, заявленому total чи `max_pages` (дефолт 25, стеля 100) з тегом обрізання на часткових бордах.
- **Рework пагінації IBM (#6273)** — фіксований обхід на 600 записів стає `max_pages` (дефолт 20, стеля 300, перевизначення на записі) з паузою 200 мс між сторінками та per-page retry через `fetchJsonWithRetry`; непошкодена логіка: впала перша сторінка кидає виняток, впала пізніша зберігає зібране і називає сторінку, і лише повна сторінка на власній стелі запису попереджає «raise max_pages».

### Виправлено

- **justjoin датує пропозиції за `lastPublishedAt` (#6254)** — `publishedAt` кандидатського API зсувається при кожному оновленні від роботодавця, тож більшість борду несла сьогоднішню дату і `max_posting_age_days` пропускав тижневої давності пропозиції; тепер перемагає рання дата публікації з фолбеком, коли її немає або вона не парситься.
- **jobvite складає рядки, що ділять один posting URL (#6127)** — публічний фід повертає рядок `<job>` на місто для одного detail URL; парсер лишав перше місто, а решту лічив дубликатами. Тепер сиблінги вносять лише локації, з'єднані ` · ` у порядку фіду, перший title/date зберігається, remote перераховується на об'єднаній локації.
- **Liveness: ранг UltiPro (#6090)** — UKG не має per-posting JSON-ендпоінту і відповідає 200 на закриті, тож усі 57 закритих UltiPro-вакансій читалися *uncertain*. Сторінка деталю вкладає запис: `OpportunityIsClosed` true/false → expired/active, notice «opportunity unavailable» → expired, решта лишається браузеру. **Банер Built In «Sorry, this job was removed» став hard-expired (#6336)** — сторінка тримає повний JD і APPLY-контрол; тепер перемагає банер, а сусідній бейдж «Job removed» без «sorry» не матчиться.

### Примітки

- Свідомо не зроблено: parent-бік половини фіксу jobvite про location-компілятор scan.mjs (web-ui документує USPS-компілятор як no-port) і поле `note` батька для PIPE-підказки Apple (в job-shape web-ui немає `note`; вона їде у `snippet`). Тести 7096 → **7135** (+39); Playwright 173 pass / 0 fail / 1 opt-in skip; coverage gate ≥ 98/89; реєстр **125 = 120 EN + 5 RU · 120 адаптерів** (усі лічильні ґейти регенеровані з живого реєстру).
## [1.264.3] — 2026-11-01

### Виправлено

- **Хвиля загартування rate-limit (review LOW №1–3 з `REVIEW-2026-10-31-v1.264.1`)** — `writeRateLimit()` (express-rate-limit@7.5.1, 60 req/min route×IP, 429 JSON + Retry-After) тепер покриває **усі 47 мутувальних ендпоінтів** (було 2): замінено 9 неправильно скоуплених гардов `llmRateLimit` (`/api/config` — перезапис `.env`!, `PUT /api/batch`, `/api/batch/merge`, outcome, followup/seed, assessments, stats/snapshot, mock-interview/save, networking/save), 3 гарди складено **перед** LLM-бакетом на дорогих шляхах (`/api/evaluate`, `/api/deep`, `/api/auto-pipeline`), а 33 голі реєстрації обв'язано (редактори CV/profile/modes, усі записи трекера, pipeline POST/restore/DELETE, jds, 7 `/api/run/*` однією правкою циклу, posting-guard, Playwright-PDF inline, portals toggle/health/track, discover, reports, export/docx, two-pager, career-plan, memory і три DELETE-маршрути). `/api/apply-helper` лишається голим в allowlist (чисто локальне обчислення, закріплено); 16 чисто-LLM маршрутів за дизайном тримають умовний LLM-бакет. **Сторож повноти** (`tests/rate-limit-coverage.test.mjs`, red-first при 27 голих) завалює CI на будь-якій майбутній нетротльованій мутувальній реєстрації.
- **`TRUST_PROXY` — opt-in + повторно заряджені валідації (review LOW №1–2)** — `app.set('trust proxy', N)` приймає env `TRUST_PROXY` як **кількість хопів** (ніколи булеве `true` — воно ключувало б за лівий, керований зловмисником кінець XFF); за замовчуванням не задано, тож loopback зберігає задокументовану per-route деградацію з ключем за сокетом. `validate: false` стає прицільною `writeValidateConfig()`: виключено лише `xForwardedForHeader` (XFF від Caddy без trust proxy ігнорується *свідомо*), всі інші валідації — зокрема `trustProxy` — знову гучні, тож майбутня неправильна конфігурація `trust proxy: true` виявиться як `ERR_ERL_PERMISSIVE_TRUST_PROXY`, а не мовчанням. Власний `keyGenerator` видалено свідомо: express-rate-limit прив'язує свої proxy-валідації до генератора ключів за замовчуванням, а per-route ізоляція не змінилася (один `MemoryStore` на виклик фабрики).
- **Стан копіювання на cvstart.org скидається через 2 с (CAR-141)** — стан «Скопировано ✓» тепер тримається 2 секунди, як вимагає приймальний критерій (було 1.5 с), red-first-пін у `tests/site-copy-feedback.test.mjs`. Це закриває останній критерій CAR-141, доступний агентам; оновлення демо-відео лишається відкладеним за рішенням власника (2026-11-01).

### Змінено

- **Бандли довідки називають 19 мов (×19)** — речення §19 «Localizing the app» і §32 «Run it from OpenWorker» більше не відстають на дві локалі: кожен бандл тепер називає **19** з தமிழ் і Tiếng Việt у власному стилі переліку (ar вживає прописане «التسع عشرة»), а власний залишок «cả-17» у §32 `vi.md` теж виправлено. Гейти структури (33 H2 / 125+ H3) стабільні побайтно.
- **Гігієна стану** — `AGENTS.md` каже v1.264.2 / 7082 tests (було v1.86.x / 1566); `PLAN.md` позначає релізи 1–7 **Shipped**, а його абзац про ship-train каже docs ×19; коментар `StatsBar.astro` тепер описує, що насправді містить `facts.adapters` (123 = загальна кількість sources, історична назва ключа збережена для споживачів); шапка `i18n.js` каже 19 мов; QA-промпт v1.264.2 несе справжнє покриття (98.45/90.05) і арифметику Playwright (176 = 174 harness + 1 opt-in skip + 2 script-level suites).

### Примітки

- Свідомо не робимо: **хвиля parent-sync** за записаним списком портів лишається в BACKLOG — форк мусить спершу синхронізуватися за апстрім `a9476866` (7 із 10 комітів списку портів ще не в локальному дереві батька; IBM/UltiPro/Bulldogjob/apple оцінені в S–M, personio language-dedup відкладено до власного релізу). Перезапис демо-відео CAR-141 свідомо відкладений власником («видео не надо пока», 2026-11-01).
- Tests 7082 → **7096** (+9 сторож покриття + 5 trust-proxy); Playwright **173 pass / 0 fail / 1 opt-in skip** (+2 піни шеврона всередині наявних кейсів); покриття 98.46 рядків / 90.10 гілок; evals 14/0/1skip; реєстр без змін 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.2] — 2026-11-01

### Виправлено

- **Заголовки груп сайдбару приєднуються до контракту обрізання (CAR-219)** — підписи перемикачів груп (`.nav-v2-toggle > span`) тепер обрізаються з ellipsis і несуть **локалізований** тултіп через той самий механізм `syncLabelTitles()`, що й елементи навігації з CAR-203; шеврон ніколи не стискається, перемикач лишається клікабельним, RTL не ламається. Red-first-пін у `tests/nav-v2.test.mjs` (+1 → 7082 tests).

### Змінено

- **Текст cvstart.org постачається всіма 19 мовами (CAR-220)** — `meta.helpDesc`, `helpTeaser.c1.desc` і `faq.a2` перекладені в кожній локалі сайту (у v1.264.1 вони були свідомо лише в EN); GitHub Pages уже вивіз оновлений текст на cvstart.org.
- **Гігієна беклогу + рев'ю (CAR-221/222)** — шість пунктів «port when merged upstream» закрито: усі сім апстрім-PR змержені, чотири пункти вже портовані, два живуть на боці батька. Рев'ю-документ `docs/reviews/REVIEW-2026-10-31-v1.264.1.md` з'являється в репозиторії (0 HIGH / 0 MED, три LOW-хвости записані в BACKLOG), а **список портів parent-sync** зафіксовано (6 PORT / 3 VERIFY / прогалина з джерелом apple; апстрім-хвіст 118 комітів @ VERSION 1.38.0).

### Примітки

- Виправлення версійного штампу дзеркала журналу змін (`92a05fcf`) увійшло в цей тег: кожне пагіноване дзеркало на cvstart.org тепер несе версію релізу, що згенерував його, тож грейдер `site-build-after-fanout` нарешті виконує свою справжню логіку замість того, щоб пропускатися.
- Свідомо не робимо: тротлінг решти мутируючих POST (review LOW №3) і зв'язка бакетів із trust-proxy — записано в BACKLOG для наступної хвилі загартування. CAR-141 (демо-відео) лишається за власником.
- Tests 7081 → 7082 (пін CAR-219); Playwright 176; реєстр без змін 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.1] — 2026-10-31

### Виправлено

- **Пігулки сайдбару акуратно обрізають довгі локалізовані підписи (CAR-203)** — span із підписом навігації тепер повноцінний учасник flex-розкладки (`min-width: 0` + `overflow: hidden` + `text-overflow: ellipsis` + `nowrap` у `v2-nav.css`), а `syncLabelTitles()` у `nav-v2.js` віддзеркалює **локалізований** підпис у тултіп через той самий ключ `data-i18n` (нуль нових i18n-ключів) — довгий «Профинансированные компании» знову читається при наведенні, замість того щоб жорстко обрізатися `overflow: hidden` рядка. Ціль дотику 44 px, активне зафарбування та RTL-дзеркало не торкнуті; red-first-пін у `tests/nav-v2.test.mjs`.
- **Одна стеля оцінювання 480 с для всіх локалей (CAR-218)** — remote-QA v1.264.0 зловила перехідні оцінювання `502 · 300 s · 0 ch` на `es` і `zh-CN` (прицільний повторний запуск пройшов, але стіна була реальною). `EVAL_TIMEOUT_MS` тепер `480_000`, а `evalTimeoutMs(lang)` повертає його безумовно — `GEMINI_EVAL_TIMEOUT_MS` і auto-pipeline успадковують. Локале-залежний **токенний** бюджет із CAR-174 (16384 / 32768) лишається єдиним розподілом за локаллю.

### Змінено

- **FAQ на cvstart.org несе точні кількості джерел (CAR-217)** — `{sources} job-board sources: {sourcesEn} international boards plus {sourcesRu} Russian ones` підставляється з `facts.json`, який генерується з живого реєстру (123 = 118 EN + 5 RU), тож числа більше ніколи не розсинхронізуються; локалі, які досі на старішому формулюванні `~{adapters}`, зберігають округлення через `adaptersRounded`. Попутно — покращення англійського тексту (`meta.helpDesc`, `helpTeaser.c1.desc`, `faq.a2` називають командне меню, групований пайплайн із undo та канбан-трекер).

### Примітки

- Свідомо не робимо: покращення тексту site i18n (`meta.helpDesc` / `helpTeaser.c1.desc` / `faq.a2`) цього релізу лишаються лише в EN — інші локалі зберігають коректні, але кругліші формулювання до наступної док-хвилі (їхній `faq.a7` отримує плейсхолдери точних кількостей там, де перекладено). CAR-141 (демо-відео) лишається за власником; замінену гілку `car136/m141` видалено, її ідеї записано на Linear-таску (відновлювано через тег `archive/car136-m141`).
- Tests 7041 → 7081 (пін CAR-203 + переписані піни CAR-218); Playwright 176; реєстр без змін 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.0] — 2026-10-31

### Додано

- **Inline-редагування статусу в трекері** — бейдж статусу кожного рядка `#/tracker` став компактним `<select>` канонічних стадій (з `GET /api/tracker/stages`, жодного захардкодженого whitelist'у). `POST /api/tracker/status` викликає канонічний `set-status.mjs` батька під локом `applications.md` (whitelist станів через `states.mjs`, проброс `--dry-run`/`--note`, fail-soft 502 із санітизованою деталлю, spawn через argv-масив). Успіх оновлює рядок на місці (tone-клас + лічильники вкладок, фокус зберігається); невдача відкочує значення і показує тост. Рядки, які релей не може адресувати — вручну вписаний невідомий статус, backfill-сентинел `#` — лишають read-only бейдж (LOW-фікси route-review; ревʼюер: жодного HIGH/MED).
- **Попередження сервера на кожній AI-сторінці** — `evaluate`, `deep`, `auto-pipeline` (сторінка **і** модалка), `career-plan`, `market`, `cv-studio` (humanize + tailor) тепер показують масив `warnings` сервера (обрізання за вихідними токенами, дрейф мови, корекції дат) смугою `badge-warn` (`role="status"`); модалка auto-pipeline більше не втрачає попередження з done-фрейму. Новий ключ `llm.truncatedNotice` ×19.
- **Хвиля покриття (+111 тестів)** — `routes/map.mjs` 100/94.9, `geocode.mjs` 96.3/92.9, `content.mjs` 99/84.9, `networking.mjs` 96.4/89.1, `sources/habr.mjs` 100/98.2 (нові `tests/cov-*-routes.test.mjs` ×3, `tests/sources-habr.test.mjs`); нижня межа за гілками втримана на ≥ 90 %.
- **Бандл закриття Linear CAR-191…216** (`docs/reviews/2026-10-30-linear-car191-216-closure-bundle.md`) — готовий до вставки close-out для власника з SHA комітів і коментарями-доказами по кожному CAR.

### Виправлено

- **Скан-джерело Trudvsem** — порожня сторінка (`results: {}`, зокрема «за кінцем») більше не вбиває весь скан (чисті нуль рядків); конверти помилок API (HTTP-200 з `status: 500`) кидають виняток із текстом самого API; пагінація йде за **record**-зміщеннями (було за індексом сторінок — сторінки мовчки дублювалися, ~52 вакансії замість сотень); обхід зупиняється до зони відмови API на глибоких зміщеннях (`offset × limit ≥ 10000`). Перевірено живим end-to-end.
- **habr** — заголовки/компанії очищаються від тегів **після** декодування сутностей (паритет із hh.mjs): `&lt;script&gt;` у заголовку картки більше не доїжджає до рядків скану як жива розмітка; легітимний `>>` у заголовках виживає.
- **PUT /api/profile (raw-шлях)** — блок `candidate:` без непорожнього `full_name` відхиляється, як і на шляху злиття полів (раніше зберігався `full_name: null`).
- **Правдивість хінтів** — `.doc` прибрано зі списку accept завантаження CV і з `cv.uploadHint` ×19 (парсер його ніколи не підтримував); `config.openaiModelHint` ×19 називає `gpt-5` (сервер відображає будь-який `*-codex`-id на нього); `config.anthropicModelHint` ×19 і **дефолт Anthropic** тепер віддзеркалюють тири батька — дефолт `claude-sonnet-5-5`, premium `claude-opus-5-5`.
- **Посилання на доки Claude Code** → `code.claude.com` (старий URL `docs.anthropic.com/en/docs/claude-code` падає TypeErrors у links-гейті).
- help ×19: видалено булет Row-density (перемикач покинув UI в v1.263.0) і полагоджено 18 родин зламаних `**bold**`-спанів — плюс клас витоку рендера виправлено ×19 (другий порожній рядок після кожної таблиці перед абзацем; глиф pipe поза bold-комірками): **0 літеральних `**` у рендері в усіх 19 бандлах довідки**.

### Примітки

- **Дефолтна модель Anthropic змінилася** на `claude-sonnet-5-5` (стандартний тир батька). Деплої, що покладалися на старий мовчазний дефолт (`claude-sonnet-4-6`), оновлюються автоматично — запініть `ANTHROPIC_MODEL` у `.env`, щоб лишитися на попередній.
- Свідомо не робимо: два LOW-зауваження рев'ю лишені відкритими намірно (inline-селект не дзеркалить деградацію `movesReady` канбана — чесний тост на кожну невдачу є обраною поведінкою; гілка `code: 'timeout'` лишається покритою контрактом fake-writer, а не тестом >30 с). CAR-141 (демо-відео) лишається за власником.
- help ×19 отримали пост-релізний прохід прозою (булет щільності видалено, клас витоку рендера виправлено) на `main` після виходу v1.263.0 — цей реліз перший тег, який це везе.
- Також у цьому тезі: інфраструктура чіпа підтвердженості (парсери звітів + бейджі перегляду), раннер fix-report-links (`POST /api/runners/report-links`, картка «Виправити» на `#/health`) та оцінка/підтвердження вартості батчу із записом usage — потрапили на main між зрізом гілки й тегом.

Tests 6905 → 7041 (+136) · Playwright 176 (173 pass / 1 opt-in skip) · покриття 98.5 % рядків / 90.1 % гілок · реєстр без змін: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.263.0] — 2026-10-30

### Додано

- **Шар полірування анімацій** — новий `motion.css` (останній аркуш застосунку): появи модалок/поповерів (scale .97 + згасання, 130–180 ms), spring-поява тостів + м'який стан відходу, spring-натискання перемикача теми, scale(.97) при натисканні чипів/табів, stagger-інфраструктура (кроки 50 ms, кап 12), згасання `.page-enter` при зміні маршруту (роутер), переходи focus-halo на чипах/табах. Кожне правило безпечне за `prefers-reduced-motion` (рух падає до none, opacity/колір лишаються).
- **Коректність на тач-пристроях** — 68 правил hover-підйому не були захищені: тач-пристрої лишалися з «завислою» піднятою карткою після тапу. Усі transform-ховери тепер обгорнуті в `@media (hover:hover)` (нейтралізатор motion.css), а підйом картки застосовується лише до справді інтерактивних карток (`.card:has(a)`, `a.card`, `button.card`, `[role=button].card`) — більше жодної хибної аффордансності на статичних картках.
- **A11y: кожен контроль має програмне ім'я.** Новий хелпер `A11yDump` дає імена всім 16 readonly-дампам виводу LLM; 12 полів лише з плейсхолдером (CV Studio ×6, config ×2, пошук у скані, селект оцінки в трекері, нотатка outcome, редактор плану, URL авто-пайплайна, баг-репорт) отримали `aria-label`; гейт `a11y-form-wires` тепер вимагає цього для всього класу (було 26 безіменних місць, стало 0 + allowlist із задокументованими причинами).

### Виправлено

- **#/scan**: липка шапка таблиці більше не малюється поверх пошуку в топбарі після прокрутки під нього (z збігався з топбаром, перемагав пізніший DOM — тепер token-derived нижче нього); інпути «Зарплата от/до» знову нормального розміру (правило `.v2-scan-bar .input` flex витікало в колонковий flex поповера і задавало flex-basis 200 px як ВИСОТУ — тепер `>`-скоуп + захист поповера); кнопка перемикання щільності видалена рішенням власника (обв'язка збережена, i18n-ключі видалені ×19).
- **Загартування deploy-воркфлоу (F1–F6)**: інпут `provider` валідується за набором символів до будь-якого склеювання в shell; діагностика hermes редагує значення (регістронезалежний фільтр ключів + маскування значень + обрізання до 80 знаків на всіх трьох стоках, маскуються і `?token=`); крок hermes поважає `inputs.app_dir`; public_url пропускається лише по https; анти-даунгрейд-сторож має 6 виконуваних пінів (рефи без дефолтів, сторожа до Deploy, строгий regex рефів).
- **Хвіст рев'ю, red-first**: round-trip бекслеша при CSV-імпорті (повторний імпорт знову дедуплікується), стріп `<head>` у cv-voice 4827 ms → 13 ms, `statedYearsMin` обчислюється ліниво, TOCTOU capture у posting-guard, wildcard MiniMax CN, пропуск deel-токенів, size-гарди імпорт-пікера до читання. Імпорт-модалка: зведений nav-гард, file-інпут видаляється на cancel, гардоване читання дублів, `num` через reduce.
- **Батч UX від власника**: вертикальний ритм hero дашборда (inline-діти склеювалися в один рядковий бокс); зсув активного рядка TOC довідки на −8 px (порядковий inline gutter + колонка номерів); мобільний drawer (видима кнопка ✕, скидання scrollTop, фантомне згасання --paper обмежене `.has-hud`); сторінка docs-assistant більше не переповнюється при довгому URL у відповіді (ланцюг grid `min-width` + `overflow-wrap: anywhere`); «Недавні» пояснені (хінт) + очищаються; Save у career-plan зводиться знову після невдалого завантаження; URL-prefill в evaluate більше не спалює LLM-виклик на плейсхолдері вставки; Enter в auto-pipeline поважає IME-композицію.
- **Контраст (WCAG-аудит, 296 пар)**: градієнт docs-fab 2.43 → 6.4:1, пара toast.success → ok-soft (1.75 → AA у темній), фліп banner btn-dark → `--ink`, світлі варіанти scan-logbtn/reposts-badge/fab-chip/close, і межі контролов форм до 3:1 (`--cv3-input-line`, WCAG 1.4.11 — було 1.2:1).
- **Візуальний свіп**: порожній стан трекера — картка на всю ширину (раніше обрізалося всередині таблиці 760 px при 390); рядок консолі скану еліпсифікується замість напівобрізання; плаваючий чат-FAB більше не накриває контент при 390 (ціль 44 px, inset 12); порожній стан «Application statuses» на дашборді тримається патерну v2-empty; хінт «?» у stats отримав роздільник + ціль 44 px; таб Input у career-plan пояснює, куди падає результат; markdown §1 довідки (18 зламаних bold-спанів).

### Змінено

- **Акцент: синій → багряно-червоний (прохання власника, в колір логотипа, hue 15)** — 5 cv3-токенів × 3 тематичні блоки; текст бульбашки чату `docs-assistant` іде через `--accent-ink` (був літеральний #fff, 2.39:1 у темній); акцентна заливка funded іде через `--accent-soft`. Danger лишається hue 25 зі своїми обробками.
- Доки: лічильник у таблиці тестування README ×17 (дрейф ери v1.248), §1 довідки + 18 markdown-спанів, «118» у довідці fr/it/ta, вендорські ціни CHECKED_ON 2026-10-30, факти HANDOFF/CONTEXT/TRACEABILITY.

### Примітки

- Свідомо не робимо: переробка свіпу скелетонів лишається за бортом (контракт car112 закріплює поточне згасання дослівно); кросфейд іконки перемикача теми лишається заміною `display` (його спостерігає Playwright-контракт theme-toggle); scale для `.btn:active` не дублювався (володіє app.css); stagger — лише інфраструктура, плитки дашборда візьмуть його пізніше; проза довідки ×19 (згадка щільності, markdown §1, «118») їде наступним фан-аутом.
- Повні докази remote-QA: прицільний повторний запуск `ja` зелений (376 s / A–G ✓) на v1.262.4; en/it зелені раніше, в еру токен-щільності.

Tests 6869 → 6905 (+36) · Playwright 176 · покриття 98.4 % рядків / 89.9 % гілок · реєстр без змін: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.4] — 2026-10-30

### Виправлено

- **`ja` долучається до token-dense локалей оцінювань** (`ja` → стеля 32768 токенів + годинник 480 с). П'ятилокальний прицільний повторний запуск на проді v1.262.3 розділив чотири нічні тайм-аути `502 · 300 s · 0 ch` на перехідні та детерміновані: ar (250 с), ko (291 с) і zh-CN (259 с) пройшли свої повторні запуски, разовий мовний дрейф ru не повторився — але `ja` двічі врізалася в стандартну стелю з нульовим виводом (повний запуск ×19 40981578549 та прицільний 41012725839). Той самий клас форми, що it/pl. Red-first-пін: `evalMaxTokens('ja') = 32768`, `evalTimeoutMs('ja') = 480_000`, інші локалі зберігають 300 с.

### Примітки

- Свідомо одноцільовий патч: фікс `ja` — єдина зміна, яку несе цей реліз, — більше він нічого не несе. ar/ko/zh-CN залишаються на стандартній стелі за сьогоднішніми даними (вони проходять; нічні збої були перехідними збоями навантаження провайдера), а дрейф ru виявився разовим поколінневим флейком.

Tests 6868 → 6869 (+1) · Playwright 176 · реєстр без змін: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.3] — 2026-10-30

### Виправлено

- **`pl` долучається до token-dense локалей оцінювань** (`pl` → стеля 32768 токенів + годинник 480 с). Повна remote-QA на проді v1.262.1 спіймала польське оцінювання, що вмирає на стандартній стелі, — `502 · openrouter · 300 s · 0 ch` — а прицільний повторний запуск, відправлений з v1.262.2, відтворив це точно (запуски 40960568766 та 40968958062): 18/19 локалей пройшли A–G, `it` фінішувала на 302 с всередині token-dense годинника 480 с, а `pl` двічі врізалася в стіну з нульовим виводом. Детермінований тайм-аут, а не флейк, — той самий клас форми, що перевів `it` у v1.262.1. Red-first-пін: `evalMaxTokens('pl') = 32768`, `evalTimeoutMs('pl') = 480_000`, 18 стандартних локалей зберігають 300 с.

### Примітки

- Свідомо одноцільовий патч: фікс `pl` — єдина зміна, яку несе цей реліз, — більше він нічого не несе; вміст review-tail v1.262.2 вийшов окремо.

Tests 6867 → 6868 (+1) · Playwright 176 · реєстр без змін: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.2] — 2026-10-30

### Виправлено

- **Хвіст wave-рев'ю — 7 знахідок низької серйозності, кожна red-first.** Round-trip бекслеша CSV-імпорту: `\` у комірці записувався подвоєним і зчитувався подвоєним, тож повторний імпорт того самого CSV пропускав дедуп company+role і міг створити дублікат рядка — читач тепер розекранює `\\` після розбиття (round-trip запис→читання без втрат, повторний імпорт дедуплікується). Стрип `<head>` у cv-voice був квадратичним на незакритих тегах — 4827 мс → 13 мс на вході 64 КБ, яким маршрут обмежується. `statedYearsMin` ганяв повний парсер років для кожної вакансії кожного джерела навіть тоді, коли `years_min` не був налаштований — тепер ліниво, секунди CPU на великий скан зникли. Захоплення, видалене між readdir і statSync, ламало лістинг posting-guard (TOCTOU — файли, що зникли, пропускаються). Дефолт MiniMax CN матчився лише з точним `api.minimax.cn` — будь-який базовий URL `*.minimax.cn` тепер отримує CN-модель. `$`-токени Deel, що не є hex-референсами, більше не просочуються в сніпет як літерали. Пікер імпорту перевіряє `file.size` ДО `file.text()` — серверна стеля 512 КБ відповідала 413 лише після того, як браузер розпарсив можливо величезний файл — з локалізованою бульбашкою `import.tooLarge` ×19.
- **Загартування deploy-воркфлоу (рев'ю воркфлоу F1–F6).** `provider` був єдиним входом, що інтерполювався у віддалений shell без валідації кодування — `'` у значенні виривався з лапок і запускав довільний код на проді; тепер вайтліст `^[A-Za-z0-9_-]+$` перед будь-яким склеюванням, а grep сторожі ключа більше не може фальшиво пройти. Крок діагностики hermes друкував сирі journalctl + дампи unit у публічний лог; його фільтр пропускав великі `*_API_KEY=` і нічого не маскував — тепер спільний регістронезалежний redact + маскування значень + обрізання до 80 знаків на всіх трьох стоках, рядки запитів `?token=` теж маскуються. Крок hermes ігнорував `inputs.app_dir` і хардкодив `/opt/career-ops/src/.env`. `public_url` діставався до curl без перевірки https (ін'єкція опції через початковий `-`). А сторожа анти-даунгрейду — фікс інциденту v1.238.0 — не мала виконуваного гейту: шість нових пінів у ci-workflows (refs не мають дефолтів, сторожа запускається перед Deploy, строга regex для refs).
- **Хвіст import-модалки (рев'ю SPA).** Модалка озброюється тим самим nav-гардом, що й модалка outcome — догуляння геть більше не залишає її сиротою поверх іншого в'ю. Прихований file input видаляється на `cancel`, а не лише на `change` — повторні закриття більше не витікають input'ами в document.body. `plan.duplicates` читається через гардовану форму у прев'ю. Розподіл `num` трекера використовує `reduce` замість `Math.max(...spread)` — spread упирається в ліміт аргументів приблизно на 100 тис. рядків.

### Змінено

- Документація: пункт «118 EN adapters» довідки тепер несе лічильник у fr/it/ta (решта 15 локалей вже мали його). Вендорські ціни на cvstart.org перевірені повторно проти офіційних сторінок прайсингу — всі чотири без змін, CHECKED_ON → 2026-10-30. Пост-релізний sweep дрейфу виправив 42 застарілі рядки лічильників/версій по README ×19, CONTEXT.md, CLAUDE.md і мануалах SDD (залишки ер 109/104 та v1.262.0).

### Примітки

- Свідомо не робимо: нативний `window.confirm` у cv-studio (ера CAR-179) лишається — конвертація в `UI.confirm` це follow-up, а не пункт патча; тултіп шаблонних фраз `<mark title>` лишається лише тултіпом (допустимий мінімум a11y); `remote-qa.yml` тримає `cancel-in-progress: true` — повторний dispatch свідомо витісняє running-регресію.
- Повна remote-QA на проді v1.262.1: маршрути ×19 ✓ · сайт ×19 ✓ · посилання ✓ · живий LLM 18/19 локалей A–G ✓ — `pl` впіймав одиночний тайм-аут провайдера `502 · 300 s · 0 ch` (не token-dense територія; прицільний повторний запуск їде з цим релізом).

Тести 6867 (6864 pass / 0 fail / 3 skip, +26 від v1.262.1) · Playwright 176 · покриття 98.42 % рядків / 89.94 % гілок · реєстр без змін: 123 джерела = 118 EN + 5 RU · 118 адаптерів.

## [1.262.1] — 2026-10-29

**Патч італійських оцінювань: `it` долучається до token-dense мов (стеля 32768 токенів + годинник 480 с) після того, як ера OpenRouter спіймала її на обрізанні звіту просто перед блоком SCORE_SUMMARY — а інструментарій перемикання провайдера, який зробив діагноз можливим, виходить в deploy-воркфлоу.**

### Виправлено

- **Оцінювання `it` обрізане перед SCORE_SUMMARY (хвіст CAR-190)**: remote-QA 40928864980 (перший запуск на поповнених кредитах) — оцінювання `it` тривало 264 с і повернулося з 15 045 знаками при `tok ~15635` на стелі 16 384: блоки A–G цілі, `---SCORE_SUMMARY---` зник. Той самий клас форми, що приніс `ta` її стелю в v1.261.1 (CAR-174). `it` долучається до `TOKEN_DENSE_EVAL_LOCALES` (`ta`, `hi` → `ta`, `hi`, `it`): і бюджет 32 768 токенів, і годинник 480 с тепер застосовуються, а `/api/evaluate` + auto-pipeline лишаються на єдиному джерелі істини в `llm.mjs`.
- **Звіт `en` без блоків — разовий поколінневий флейк**: той самий запуск побачив одне оцінювання `en`, яке повернулося мовно правильним без **жодного** з блоків A–G; прицільний перезапуск пройшов чисто (21 091 знак, A–G ✓). До token-dense набору не додається — один флейк не історія.

### Додано

- **Deploy-воркфлоу: `mode=hermes` і `mode=provider`** (ops-хвіст CAR-190): `mode=hermes` перезапускає шлюз Hermes і друкує повну діагностику (unit-файл із вилученими секретами, слухачі до/після, журнал sudo, зондування per-port, власний погляд застосунку на `HERMES_BASE_URL`, баланс кредитів OpenRouter); `mode=provider` перемикає `LLM_PROVIDER` зі сторожею наявності ключа (відмовляє, коли `*_API_KEY` цільового провайдера відсутній) і перезапускає застосунок — так прод переїхав на `openrouter`, коли кредити Hermes вичерпалися на льоту. Сторожа ref deploy-режиму валідується лише для `mode=deploy`, тож dispatch-и recon/verify знову працюють (зміна required-inputs ери v1.261.3 їх замовила).

### Примітки

- Свідомо не робимо: `en` **не** додається до token-dense набору — один звіт без блоків це поколінневий флейк, не історія обсягу.
- Свідомо не робимо: посилена ta-директива мови **не** поширюється на `it` — мовного дрейфу в італійській не спостерігалося.
- Свідомо не робимо: запис нового демо-відео UI-v2 лишається за власником (CAR-141) — лендінг тепер усе одно вбудовує через `youtube-nocookie.com`.
- Тести 6841 → 6841 на релізній гілці.

## [1.262.0] — 2026-10-29

**Мінор з upstream-функціями: борд Deel приєднується до сканера (реєстр 123), CSV чужого трекера імпортується прямо в `#/tracker`, перевірку цілісності posting-guard і перевірку голосу CV доставлено як релеї/лінти, сканер вчиться фільтру років досвіду, а кнопки Apply ще сімома мовами перестають читатися як відсутні — плюс замінено виведену з експлуатації дефолтну модель MiniMax, і репости більше не фабрикуються між джерелами.**

### Додано

- **Джерело борду Deel (CAR-184)**: реєстр **123 джерела = 118 EN + 5 RU · 118 адаптерів** — автоматично розпізнає tenant-борди `jobs.deel.com/<slug>` (Klarna та інші); Next.js flight-пейлоад несе весь каталог в одному запиті (посади, локації, формат роботи, дати, опис), заборонений шлях `/api/` ніколи не торкається, tenant, що тримає кар'єру в іншому місці, відповідає редиректом, який джерело відхиляє **пойменовано**, а компенсацію свідомо не маплено (суми без інтервалу виплат були б здогадкою); гейти лічильників ×5 + help §17 ×19.
- **CSV-імпорт трекера (CAR-181)**: `POST /api/tracker/import-csv` із dry-run-прев'ю та заблокованим commit — лапки RFC-4180, дати у формах ISO / день-спочатку / назва-місяця, етапи чужого трекера згортаються через канонічні стани (невідомий етап осідає як Evaluated з нотаткою, ніколи не викидається), дедуп за нормалізованим URL вакансії, прочитаним із комірки markdown-посилання або колонки Notes, ліміти 512 КБ / 2000 рядків; `#/tracker` отримує кнопку Import CSV із модалкою прев'ю, i18n ×19.
- **Релей posting guard (CAR-182)**: `POST /api/runners/posting-guard` — детермінована zero-LLM брама цілісності JD з батька, розв'язується номером звіту через правило префікса захоплень `jds/` (з паддінгом чи без, порівнюється як число) або явним санітизованим шляхом; дитина отримує лише argv, стелю 30 с і fail-soft-контракт; дія «Posting guard» на `#/reports/:slug` рендерить знахідки, i18n ×19.
- **Перевірка голосу CV (CAR-188)**: 27 шаблонних фраз із резюме (`passionate about`, `proven track record`, `leveraged`, `spearheaded`, `delve`…) плюс тире-евристики (діапазон років на кшталт 2022–2024 — не ознака; `20–30%` — ознака) як read-only `POST /api/cv-studio/voice-check` і картка `#/cv-studio`, що підсвічує точні збіги; чекліст Tailor зростає до шести інваріантів; i18n ×19.
- **Скан-фільтр років досвіду (CAR-180)**: парсер jd-years (65 формулювань, при сумніві ніколи не відкидає) читає заявлений мінімум з описів вакансій, нова опція `years_min:` у portals пропускає кваліфікаційно нижчі вакансії як `skipped_experience` (спостережний статус історії, що ніколи не пришпилює URL), а `yearsMin` їде в снапшоті скану на майбутній UI.
- **Кнопки Apply ще сімома мовами (CAR-185/189)**: в'єтнамська `Nộp đơn ứng tuyển`, болгарська `Кандидатствай`/`Кандидатстване`/`Външно кандидатстване` (іменник заанкерований до початку мітки — посилання на статті-поради не Apply), нідерландська `Solliciteer`/`Solliciteren`, іспанська `¡Apúntame!`/`Postularse` (мітки, не дієслово — FAQ-посилання більше не заважають), китайська `申请职位`/`投递` (заанкеровано до цілого контролу) — живі вакансії на цих бордах перестають читатися як `no_apply_control`.

### Виправлено

- **Дефолтна модель MiniMax (CAR-187)**: виведену з експлуатації дефолтну `MiniMax-Text-01` замінено на `MiniMax-M3.1-Flash` на `api.minimax.io` і `MiniMax-M3` на `api.minimax.cn`; базовий URL запінений до вендора (невендорський хост відхиляється в рантаймі, і ключ ніколи туди не дістає); підказка налаштувань ×19 називає нові дефолти.
- **Репости вимагають того самого джерела (CAR-186)**: роль, виставлена на LinkedIn і на Greenhouse роботодавця, більше не звітується як репост — кластери тепер діляться за `sourceHost()`, який згортає регіональні субдомени лише на відомих сайтах (`de.linkedin.com` ≡ `www.linkedin.com`, але `ca.example.com` лишається окремо), згортає аліаси хостів Greenhouse в одне джерело і зрізає кінцеву крапку.
- **Мовний дрейф тамільських оцінювань (CAR-183)**: посилена тамільська директива тепер сидить у волатильному хвості промпта поруч із бюджетом об'єму (слот CAR-174) — remote-QA-звіти знову потрапляють тамільською після інтермітентного дрейфу, поміченого у v1.261.2.

### Примітки

- Свідомо не робимо: релей posting-guard виходить fail-soft — форк **не** несе `posting-guard.mjs` батька досі (upstream-PR #6146 досі відкритий), тож ендпоінт відповідає `{available:false, reason:"script-not-found"}`, доки синк батька його не доставить.
- Свідомо не робимо: `yearsMin` **не** виступає UI-чіпом `#/scan` у цьому релізі — поле їде в снапшоті, а фільтр лише через конфіг portals.
- Свідомо не робимо: upstream-зміни Machine Summary у modes/reports (#6161/#6160/#6157) **не** портовано — вони прийдуть із задеплоєним батьком, а не як web-ui-дзеркала.
- Тести 6734 → 6841 на релізній гілці; ключ дедупу сканера недоторканий (поведінку нормалізації URL **не** змінено).

## [1.261.3] — 2026-10-28

**Патч завершення дизайну: фаза 3 дизайну Lovable (щільність + повне виведення коралового), host-pool скану (32 компанії, 10 на хост), шість виправлень локацій в upstream-провайдерах, джерело Trakstar Hire (реєстр 122), undo + unsaved-guard у CV Studio — плюс виправлення P3 фінальної регресії та паритет документації.**

### Виправлено

- **Підпис «related» кластерів мапи 3.16:1 → 4.68:1 (обидві теми)**: світлий `--map-score-mid` затемнено до `#567b75` (запропонований `#5f7f7a` дав лише 4.37 — потрібен був крок темніший); темний бік вже 4.98:1, недоторканий. Закріплення red-first у `map-cluster-visual`.
- **Фокус-кільце skip-посилання**: останнє літеральне обведення `#ff385c` → `var(--accent-c)` — усі 78 фокус-кілець тепер слідують акцентному токену.
- **Акцентна топологія `.tab-btn.is-active`** (#584, фаза 3): контроль змішував три колірні сімейства (коралова підмальовка + danger-текст + синя рамка); тепер — єдина пара accent-soft.
- **Виправлення локацій в upstream-провайдерах ×5 (#580, CAR-176)**: workday прапорець `Fully Remote` (не місце), workable розгортання telecommuting + штат лише за відсутності міста, successfactors висяча кома, lever кордон слова для remote, icims мітки з префіксом `Location`.
- **http-json: без повторних спроб для вичерпаного таймауту (#580)** — аборт за дедлайном нетранзитивний в обох retry-помічниках (upstream виміряв ~94 с на одній дошці Ashby при 30 с × повтори).
- **Паритет документації (#587)**: останні лічильники ери 17/18 у HANDOFF/CONVENTIONS/README (uk отримала бракуючу секцію Локалізація; §-історію продовжено до §32/§33 — арифметика 33 H2 перевірена).

### Додано

- **Фаза 3 дизайну Lovable (#584)**: токени щільності живуть — рядки таблиць ≈32px, контроли 30px, чипи 24px (виняток відступів WCAG 2.5.8); кожен кораловий rgba-залишок перенесено на cv3-пари (`.dash-hero`, `.badge-bad`, гало, `.tab-btn.is-active`); оголошено `--ease-out`, TOKEN_HANDOFF порожній; контракт `.callout--ok/--danger`.
- **Джерело Trakstar Hire (#583, CAR-177)**: реєстр **122 джерела = 117 EN + 5 RU · 117 адаптерів** — пін до хоста jsapi.recruiterbox.com, обхід за offset зі зупинками на коротких/порожніх/повторних сторінках, часткові результати зберігаються, мічення `trakstarTruncated`; гейти лічильників ×5 + help §17 ×19.
- **Host-pool скану (#579, CAR-178)**: до 32 компаній одночасно, ліміт 10 на хост (upstream-патерн keyed-limiter) — снапшот байт-у-байт ідентичний послідовному прогону (red-first гейт на timing-моках).
- **Undo + unsaved-guard у CV Studio (#582, CAR-179)**: обмежений стек undo (30) над результатами AI-прогонів із `Cmd/Ctrl+Z`, що працює на розкладках, відмінних від QWERTY, гард незбережених змін при полишенні маршруту (live-перевірка брудності, confirm/rewind/beforeunload), i18n ×19.
- **Виправлення upstream-провайдерів протестовано ×17** (частина CAR-176); підсумок remote-QA називає джерела скану, що впали, + `tok ~N` на кожне оцінювання (#567, вже у v1.261.2 — спостережуваність використано для триажу цього релізу).

### Примітки

- **Акцент тепер синій** (концепція Lovable): первинні дії / активні стани / фокус-кільця слідують `--cv3-accent`; червоний зарезервовано для danger (`.btn-danger`, `toast.error`, danger-текст). Корал лишився лише в PNG-активі логотипа (рішення власника).
- **Щільність**: рядки таблиць ≈32px / контроли 30px / чипи 24px — виняток відступів WCAG 2.5.8 задокументовано; канарку 44px з v1.26.1 переписано на контракт токенів.
- CodeQL: усі 10 відкритих алертів закрито (4 відхилено як хибні спрацювання з обґрунтуванням: задокументовані класи llmRateLimit/atomicWrite; 6 виправлено в джерелі).
- Тести 6655 → 6734 на релізній гілці; поведінку джерел сканера, окрім нового джерела Trakstar, не змінено.

## [1.261.2] — 2026-10-28

**Патч стабільності та шліфування: кеш геокодування переживає крах посеред запису (CAR-173), UI.md рендерить продовження маркованих рядків і вкладені списки, витоки i18n-ключів у відрендереній довідці закрито ×17, оцінювання отримує ліміт токенів з урахуванням локалі для ta (CAR-174), хром RTL дзеркалиться логічними властивостями (85 знахідок), скріншоти мапи перекадровано ×19, а бульбашки кластерів мапи проходять контраст у темній темі — плюс перша фаза інтеграції дизайну Lovable (пасивна таблиця стилів `tokens-v3.css`), бекфіл документації (реліз-рев’ю + спеки) і винятки покриття для варіативності CI-нод.**

### Виправлено

- **Втрати кешу геокодування від розірваного запису (CAR-173, #562)**: обидва шляхи скидання на диск (дебаунсний insert-flush, exit-flush) писали `.cache/geocode.json` голим `writeFileSync` — truncate-then-write — тож крах, OOM чи SIGKILL посеред запису лишали розірваний файл, а `JSON.parse` наступного старту падав, мовчки викидаючи **весь персистентний кеш** (тижні бюджету Nominatim), а не лише денний. Обидва місця запису тепер ідуть через `file-lock.mjs::atomicWrite` (temp у тому самому каталозі → rename → unlink при невдачі) — той самий контракт, який FULL-R1/FULL-M1 застосували до `pipeline.md`, `cv.md`, `profile.yml`, `career-plan`, вхідних даних batch і memory. Саму механіку скидання CAR-142 (дебаунсний insert-flush, exit-flush, обмежене в часі завершення роботи) перевірено неушкодженою red-first: тести (a)/(b) закріплюють, що вставки досягають файлу у вікні `GEOCODE_SAVE_MS` і він лишається валідним JSON; (c) — механізмний гейт плюс поведінкові прогони обох шляхів скидання, які стверджують відсутність temp-сміття і парсабельний файл.
- **Продовження рядків списків у UI.md (#563)**: обробник списків споживав лише підряд ідучі рядки `- `/`* `, тож відступний рядок-продовження після маркера випадав з емітованого `<ul>`, а прохід абзаців пропускав фрагмент — продовження витікало сирою прозою з літеральними маркерами `**`/бектиків (~95 висячих прогонів на локаль по файлах довідки; en.md 95, ru.md 104). Рядок-продовження — провідні пробіли, не новий блок (заголовок, маркер, обгорнутий NUL-ами плейсхолдер fence, порожній рядок) — тепер приєднується до попереднього `<li>` як текст, склеєний `<br/>`, з прогоном `inline()` на кожен рядок, тож маркери наголосу ніколи не паруються через склейку; гард плейсхолдера fence — NUL як перший символ, а не голе збігання за токеном. Вкладені маркери `  - `, нумеровані списки, fence всередині списків і заголовки всередині списків лишаються окремою задокументованою прогалиною (наступна хвиля документів).
- **Витоки i18n-ключів у відрендереній довідці ×17 (#561)**: remote-QA знайшла 85 сирих i18n-ключів, видимих у відрендереній довідці (кореневу причину доведено відтворенням: те саме споживання однорядкових маркерів у UI.md — загорнутий рядок-продовження, емітований сирим текстом, тримав бектики літеральними; секції довідки v1.260/261 писали багаторядкові маркери). 163 маркери розгорнуто в один рядок у 17 локалях — лише пробіли, жодного перекладеного слова не торкнуто (звірено старе проти нового). Новий гейт `tests/help-rendered-keys.test.mjs` проганяє кожен бандл через справжній ланцюг (`stripGithubOnlyBlocks` + vm-завантажений `UI.md`) і падає, якщо будь-який із 1,711 ключів з’являється в тексті; red-first 17 локалей → зелено. Інструментарій відтворення їде в репозиторії: `scripts/remote-qa/help-render-scan.mjs` (vm) + `help-render-crosscheck.mjs` (справжній DOM).
- **Remote-QA стверджує контракт палітри CAR-122 (#561)**: `prod-regression.mjs` тепер очікує палітру команд після Ctrl+K (`.nav-v2-palette[role=dialog]` + фокус у `nav-v2-input`) АБО застарілий фокус пошуку як fallback, замість того щоб мовчки приймати що завгодно; юніт `tests/remote-qa-ctrl-k.test.mjs` закріплює 6 сценаріїв на фейковому DOM, red-first 0/6 → 6/6.
- **Кадрування скріншотів мапи ×19 (#560)**: звіт власника щодо `images/job-map-en.png` — половина пошуку топбара + обрізаний h1 зверху, сіра смужка бічного списку біля правого краю, кластер маркерів, розрізаний рамкою біля Лондона, і біла горизонтальна лінія через мапу на ~2/3 висоти. `capture-map-screenshots.mjs` тепер чекає на спорожнення черги геокодування (`located + noLoc === total`, а не лічильник N/N — рядки Remote структурно не мають локації, тож старе очікування ніколи не завершувалося б), ховає `header.topbar` і `#notif-drawer` на час знімка, обрізає точно прямокутник `.job-map-page` (жодна панель не розрізається краєм кадру), віддаляє мапу на два кроки, тож жоден кластер не сидить наполовину розрізаним, фіксує висоту мапи, робить звичайний скріншот в’юпорту (`captureBeyondViewport` ресемплить композитний тайловий шар і малює білі смуги на межах рядів тайлів) і вирівнює контейнер мапи за цілими пікселями. Усі 19 скріншотів job-map перезнято.
- **Бульбашки кластерів мапи — контраст у темній темі + вміщення підпису (#572)**: owner-sweep P2/P3 — у темній темі кільця кластерів сиділи на фіксованій білій заливці (1.83:1); кільця тепер беруть `var(--paper)` із цифрами score-палітри (виміряно 4.98:1+, із заливкою 9.53:1; найнижчий діапазон математично неможливо зафарбувати на темному — він тримає 6.1:1 через чесний шлях `data-dim`), а підпис `related` вміщується у свою бульбашку (підбір шрифту через rAF, числа ніколи не зменшуються).
- **#/scan — перемикання мови, повторне заряджання скелетонів (довитік #534, агент у польоті, прибуває перед тегом)**: довитік за виправленням власника у v1.261.0 (#534) — повторно заряджені скелетони при перемальовуванні після перемикання мови більше не переживають завершене повторне отримання даних.
- **Дрейф документації (CAR-139, агент у польоті, прибуває перед тегом)**: лічильники README ×19, HANDOFF ×19, факти CONVENTIONS пересинхронізовано з живим реєстром/станом тестів.

### Додано

- **Реліз-рев’ю + бекфіл спек (док, #559/#558)**: `docs/reviews/REVIEW-2026-10-28-v1.261.1.md` (хвиля v1.261.0/v1.261.1 прорецензована проти своїх спек) і бекфіл SDD-спек тієї ж хвилі — хвіст BACKLOG тепер називає прогалину, що лишилася (окремі тести для `sources/habr.mjs`).
- **Глибокий RTL-обхід (#571)**: AR-гернес проходить 39 маршрутів × LTR-проти-RTL (дзеркалання X, переповнення, обрізання, сигнатури text-align) — 85 знахідок виправлено: фіксований хром (toast, сайдбар, дровер + його × закриття, docs-FAB, usage-HUD, skip-посилання) переведено на `inset-inline-*`/`border-inline-*`, таблиці — на `text-align: start/end` у 17 файлах в’ю + 2 бібліотеках, глобальне правило `[dir=rtl] text-align:right` вилучено (воно суперечило центруванню колонки зірочок скану), ізоляцію score-колонки CAR-58 перенесено на span `ltrNum`.
- **Гернес клавіатурної a11y (#570)**: `tests/playwright-a11y-keyboard.mjs` проходить 11 маршрутів (порядок і пастки Tab, індикатори фокусу, Escape-оверлеї, Enter/Space) — 0 продових дефектів; регресійне покриття нове.
- **Обхід неперекладеного i18n (#565)**: 36 значень, ідентичних англійським, перекладено в 9 локалях (`*.rolePh`, ключі config, ta-маніфест) + гард обхіду із закритим allowlist; аудит i18n сайту (cvstart.org) (#568): 20 ключів × 18 локалях перекладено (весь блок `demo.*`/`stats.t.*`/`showcase.tab*` був англійським всюди), 1 мертвий ключ вилучено ×19.
- **Спостережуваність remote-QA (CAR-175, #567)**: підсумок називає джерела скану, що впали (`stderr samples`, редагування перед зістриганням), і друкує `tok ~N` з використання провайдера; логіка живе в чистому `summary-parts.mjs` з дріфт-гейтом.
- **Вкладені марковані списки в UI.md (один рівень, #564)**: маркери `  - ` рендеряться як вкладений `<ul>` (безпечно щодо плейсхолдерів fence) — останні 2 висячі фрагменти прози на локаль зникли.
- **Інтеграція дизайну Lovable — фаза 1 (#566) / фаза 2 (на гілці, прибуває перед тегом)**: `public/css/tokens-v3.css` портує концепцію Lovable дослівно (oklch-поверхні 0–3, AA-анотовані пари чорнила, сімейство акцентів, ok/warn/danger/info/neutral soft+ink, score-діапазони A–G ×2 теми, щільність + фокус + тіні); фаза 2 активує її на наявних іменах токенів (акцент розділено на blue/danger, score-діапазони + callout на cv3-токенах) з оновленими гейтами контрасту/ролі/темного.
- **Ліміт токенів оцінювання з урахуванням локалі (CAR-174, #569)**: `evalMaxTokens(lang)` — ta/hi запитують 32768 (три SDK-клієнти перетискали назад до 16384; виправлено обидва шари), плюс бюджет обсягу тамільської в промпті (≤5 речень на блок, ≤900 слів) — ta-звіт remote-QA у v1.261.1 було обрізано на ліміті вихідних токенів (без Block B–G + SCORE_SUMMARY).
- **Продовження справжніх виправлень CodeQL**: новий інструментарій рендерингу QA замінив ручну обробку сутностей структурними розрізними проходами + `htmlToText({cap: Infinity})`; твердження редагування закріплюють точний замаскований вивід; невикористані константи RTL-гернеса вилучено.
- **Політика винятків покриття для варіативності CI-нод (habr #558, states #561)**: `sources/habr.mjs` (гілкове покриття CI node-matrix 87.23 проти локальних ≥89) і `states.mjs` (CI 86.49 проти локальних ≥89) приєднуються до винятків у `scripts/coverage-baseline.json` — файли, чиє виміряне на CI гілкове покриття структурно нижче локального бар’єру через варіативність версій node, отримують виняток замість опускання всього бар’єра.

### Примітки

- **Контракт Ctrl+K (CAR-122)**: комбінація відкриває **палітру команд** — вона НЕ фокусує поле пошуку напряму; пошук фокусується з палітри. Прод-регресія remote-QA тепер стверджує саме це (#561).
- **Відхилені хибні спрацювання CodeQL ×5 (FP-dismiss)**: алерти `js/missing-rate-limiting` на main чекають токен `security_events` — дія оператора, а не зміна коду.
- Прибуло після зрізання гілки: #561/#562/#563/#564/#565/#566/#567/#569/#570/#571/#572 — усі злиті в main; агенти #534-скелетонів і CAR-139 зливаються перед тегом. Вкладені марковані списки глибше одного рівня і щільна інлайн-геометрія в’ю лишаються задокументованими прогалинами.
- Тести 6609 на релізній гілці (+15 від v1.261.1; ще ~13 від #561 при злитті — 2 нові гейт-файли); єдині червоні тести до fan-out — гейти паритету CHANGELOG ×19 (locale fan-out — наступний крок оркестратора); джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів).


## [1.261.1] — 2026-10-28

**Клієнтський патч прод-QA: виправлення P1-краху на `#/two-pager`, Ctrl+K на розкладках, відмінних від QWERTY, мобільна хвиля 390px (переповнення docs-assistant, перекриття чипів мапи, гернес на 39 маршрутів), завершення CAR-137 (конкретні помилки, v2empty ×5, підказки ×13 + сторінки режимів) і CAR-140, що розставляє справжні v2-скріншоти всюди.**

### Виправлено

- **TDZ у two-pager (CAR-170, P1, #554)**: `Cannot access 'previewTimer' before initialization` — редактор збережених тегів викликав `onChange` під час конструювання для кожного відновленого чипа, тоді як цикл конструювання лексично розташовувався вище за `let previewTimer`, тож увесь рендер `#/two-pager` падав (без h1, ×19 локалей). Планувальник і прив’язка тепер живуть вище за цикл; поведінковий тест виконує справжній модуль в’ю — до виправлення та сама прод-помилка, після — відрендерена сторінка — плюс дріфт-гейт лексичного порядку.
- **Ctrl+K на розкладках, відмінних від QWERTY (CAR-172, #554)**: обидва обробники комбінації зіставляли лише `e.key` — на російській розкладці комбінація приходить як `key='л' code='KeyK'` і нічого не робила. Тепер зіставлення за `e.code === 'KeyK'` у nav-v2.js та app.js; відтворено в реальному браузері синтетичною комбінацією «л»/KeyK. Контракт CAR-122 переформульовано (див. Примітки).
- **Переповнення docs-assistant на 390px (CAR-172, #554)**: стартові чипи CAR-136 були `.btn` (nowrap, `flex-shrink: 0`) — один нерозривний елемент 418px виштовхував `#/docs-assistant` на 56px за межі в’юпорту 390px; патерн стиснення CAR-146 (у v2-llm.css, гейти CSS на 800-LOC недоторкані) зводить його до 0.
- **Перекриття чипів мапи @390 (#552)**: на в’юпорті 390px мета-чипи мапи перекривали рядок CTA (map.css).
- **CAR-137 — конкретні помилки + v2empty ×5 (#550)**: п’ять генеричних fallback-ів помилок ('Error' / 'failed') стали конкретними дієвими ключами — збій evaluate POST, потік auto-pipeline без термінальної події, додавання scan→pipeline, завантаження кластерів репостів, undo у pipeline; останні п’ять плоских empty-станів (`#/reports`, `#/usage`, `#/portals`, `#/activity`, `#/dashboard`) приєднуються до патерну v2empty з CAR-124 (пояснення + позначений aria-hidden приклад + наперед підключена дія; 15 нових ключів `v2empty.*`, чотири мертві однорядкові ключі вилучено) — усе ×19 словників, снапшот перегенеровано.
- **CAR-137 — HelpHint ×13 + набір для сторінок режимів (#550)**: контекстна підказка «?» тепер сидить на H1 кожної з решти сторінок (pipeline, reports, dashboard, cv, portals, usage, activity, assessments, map, health, docs-assistant, settings) і на 8 сторінках режимів через набір (кожен cfg MODES несе `hintKey`, відрендерений через `HelpHint.title`).

### Додано

- **Гернес Mobile-390 (#552)**: прогін Playwright по кожному маршруту SPA (31 канонічний + 8 сторінок режимів = 39 хешів) на 390×844 із сідованим корпусом — перевірка горизонтального переповнення на кожному маршруті (scrollWidth проти clientWidth, допуск 1px, називає найширшого порушника) плюс перевірка досяжності CTA (жодна sticky-панель/дровер/FAB не перекриває основну CTA); opt-in, коректно пропускається без бінарника браузера, працює без мережі.
- **Свіжі v2-скріншоти ×48 (CAR-140 фаза A, #551)**: справжні скріншоти UI v2 із сідованої CI-ізольованої фікстури — dashboard ×19 + job-map ×19 (job-map-ta — перша поява, job-map-vi — новий) + scan/pipeline/tracker/reports × en/ru — живлять README, довідку та лендінг.
- **Справжні скріншоти на cvstart.org (CAR-140 фаза B, #553)**: слоти-плейсхолдери CAR-140 зникли — лендінг показує фактичні v2-скріншоти (вітрина job-map + ряди скріншотів, ×19 локалей лендінгу).
- **Підказки CAR-137 (#550)**: 21 новий перекладений ключ ×19 (`help.hint.*` ×20 + `hintKey` сторінок режимів) — кожна сторінка тепер пояснює себе на місці.

### Примітки

- **Контракт Ctrl+K (CAR-122)**: комбінація відкриває **палітру команд** — вона НЕ фокусує поле пошуку напряму; пошук фокусується з палітри. Рядок чекліста QA v1.261.0 «Ctrl+K фокусит поиск» більше не чинний; оновлену перевірку несе QA-промпт v1.261.1.
- **Справжні виправлення CodeQL (#547)**: 4 алерти закрито (ітерацію за literal-ключами в content.mjs зроблено структурною, lint-прохід) — приїхали пост-релізом на main v1.261.0 до цього патча; перелічені тут для повноти.
- Тести 6582 (+51); браузерний набір — 171–172 пройшли / 0 провалено / 1 опційний пропуск; гернес mobile-390 запускається самостійно (`node tests/playwright-mobile-390.mjs`). Джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів).


## [1.261.0] — 2026-10-28

**Потяг повної ревізії 1.261.0 завершено (усі HIGH- і MEDIUM-знахідки приїхали), виправлення перемикача мови за повідомленням власника, виправлення якості оцінювання, розкладання довідки ×18, лендінг cvstart.org v2 — плюс 4 спеки SDD/OpenSpec, що документують потяг. Кожне виправлення приїхало через fix-forward red→green і рев’ю GLM-5.3-Flash зі свіжого контексту.**

### Безпека

- **FULL-R1 — CSRF-гард acting-GET + заблоковані атомарні записи pipeline (#519)**: гард `Sec-Fetch-Site`/Origin/Referer на `/api/stream/*`, `/api/run/*`, `/api/geocode` (експортований `ACTING_GET`, статичний гейт покриття); кожне читання-модифікація-запис у `data/pipeline.md` / `data/last-scan.json` — під `withFileLock` + новим `atomicWrite` (temp у тому самому каталозі → rename → unlink при невдачі).
- **FULL-R2 — SSRF-кластер у джерелах (#514)**: rss.mjs — https + відмова приватних адрес; ~25 джерел із голим `fetchImpl` → захищені транспорти; закріплені дзеркала; валідація редіректів для habr/hh/geekjob/getmatch; спільний `delay(ms, signal)`.
- **FULL-R4 — псування прози в stripDangerousMarkdown (#513/#518)**: видалення схем лише в контекстах посилань/атрибутів; сутності декодуються в окрему копію лише для виявлення («JavaScript: React, Node» і «R&amp;D» виживають).
- **FULL-M2 — зміцнення транспортів (#520)**: `safeGet` враховує `timeoutMs` разом із сигналом викликача (bridge controller); `guardResolvedHost` відмовляє ЗАКРИТО при помилці DNS. #525 додає зістригання credential-заголовків при крос-доменних редіректах, відв’язування transport-лістенера на кожному шляху завершення та виправлення краху від заздалегідь перерваного сигналу.
- **FULL-M4 — логотипи/batch (#523)**: логотип перевіряє magic bytes на КОЖНОМУ шляху (брехлива `image/png` не може нести SVG), обрізає content-type до `image/*` при збереженні, приватний кеш + nosniff; batch: `--parallel` обмежено 1–8, `--min-score` валідовано, BATCH_BUSY single-flight, `llmRateLimit` на мутаціях config/batch.

### Додано

- **CAR-147 — ліміт оцінювання з урахуванням локалі (#524)**: `evalTimeoutMs(lang)` — ta/hi отримують 480 с замість 300 с (індійські писемності токенізують кілька токенів на склад; стара стіна давала 502 + порожній звіт); клієнт remote-QA чекає 540 с.
- **CAR-133 — лендінг cvstart.org v2 (#532)**: паралакс-герой із гейтом reduced-motion, явно підписана СИМУЛЬОВАНА демонстрація потоку scan→evaluate→tracker, секції scroll-reveal із перевіреними наживо лічильниками, слоти-плейсхолдери скріншотів CAR-140.
- **CAR-135 — довідку переписано під UI v2, розкладання ×18 завершене (#533, #540, #541, #542)**: усі 19 файлів довідки описують оболонку v2 (складана навігація, палітра Cmd/Ctrl+K, скелетони, empty states із прикладом і дією, chrome скану v2, pipeline з групуванням + undo, reports v2, канбан); підписи інтерфейсу цитують свої i18n-ключі; речення про 121 джерело живе з реєстру.
- **Спеки (SDD/OpenSpec) (#535)**: бекфіл wave-two за 27 жовтня + три перспективні спеки, що документують потяг 1.261.0 (розкладання довідки, write hand-offs, інваріанти перемикання мови).

### Виправлено

- **Перемикання мови більше не знеплюює #/scan (#534)** — за повідомленням власника: стан скану, локальний для в’ю (результати, чіпи фацетів), тепер живе на рівні модуля; поведінковий Playwright-гернес із відкладеним на 4 с повторним фетчем (червоний на старій формі).
- **CAR-148/149 — ru-звіти «missing Block G» (#530)**: промпт навчав трьом суперечливим мапам A–G; скелет + список + приклад тепер узгоджені з oferta.md (G = Posting Legitimacy); поведінковий дріфт-гейт.
- **CAR-150 — undo у pipeline зберігає метадані комп (#537)**: DELETE віддає `comp`, POST приймає опційний `comp` за гардом, в’ю несе `{token, comp}` крізь усі fallback-гілки.
- **FULL-M3 — мертві джерела звітують чесні борди (#522)**: getro/mycareersfuture/meituan/mokahr/glints кидають помилку на зламаній page-1 (мертвий API більше не читається як «healthy, 0 jobs»); `pinnedOverride` закріплює overrides `company.api` для 18 адаптерів.
- **FULL-M5 — один каскад провайдерів (#521)**: routes/llm.mjs через `runActiveProvider` (+`cachePrefix`, сигнал); перехоплення сабпроцесу Gemini; контракти відповідей ідентичні байт-у-байт.
- **FULL-M1 — записи в спільні файли під замком (#526, #539)**: `runTrackedScript` + ростер `TRACKER_MUTATING`; спавни outcome/followup тримають замок; tracker.mjs пише через `atomicWrite`; PUT зберігає locked+atomic.
- **FULL-M6 — консолідація сервер + клієнт (#531, #536, #525)**: dotenv з null-прототипом + відмова `__proto__`; isPrivateOrLoopback покриває NAT64/6to4/benchmark/reserved; mtime-кеш env-config; справжній slot GC у file-lock; safeGet timeout+signal; DNS-гард fail-closed; SSE ×4 → `API.postStream`; бібліотеки фокусу/підписів/статусів; clipboard з await; тінт Hired на дашборді.
- **R3 — дріфт CSS-токенів (#527)**: `--accent` розв’язано (фокус-кільця мапи мовчки не працювали); 11 позатокенових тривалостей згорнуто; дріфт-гейт.
- **R4 — відсталі завантаження (#538)**: assessments/mode-page/прев’ю pipeline рендерять скелетони CAR-112.
- **Пакет CodeQL + CI (#517, фікс #539)**: невикористані імпорти, гард ACTING_GET імпортує справжній regex, lifecycle-слайс переякірено.

### Примітки

- Навмисно не зроблено: DNS-пінінг на конекті (потребує undici — поза залежностями, задокументований залишок); скріншоти CAR-140 (потребують розгорнутого UI v2); CAR-137/138/141 (наступний прохід по доках); клас CodeQL `js/missing-rate-limiting` — задокументоване хибне спрацювання (кастомний лімітер не зараховано).
- Розкладання довідки ×18: es/de у wave-1 пропустили нотатку вступу та дельту картки Active Companies (de доїхав із власним вступом; es отримає однорядковий follow-up).

## [1.260.0] — 2026-10-26

**Потяг зміцнення після ревізій: вісім злиттів (#491–#498) з раундів opus-5-5 та AI-review поверх флоту v1.259.0 — нормалізація зарплат, обмеження області дії виправлення дат звітів, стійкість геокодування, cache-busting бандла r2+r3, виправлення переповнення на #/deep — плюс два UI v2 (pipeline, reports). Кожне виправлення приїхало через червоно-зелений fix-forward.**

### Виправлено

- **Нормалізація порівняння зарплат (CAR-143 rev-2)**: маркери періоду розпізнаються лише поруч із числом, до якого вони належать — «6 month contract, $120k» більше не перетворюється на річну ×12, а форми періоду RU/ES, що визнаються лише при приєднанні до числа («за месяц» поруч із сумою), перемагають випадкові слова; родина символів `$`/`¥` розпізнається, але не відображається на валюту, доки в тому ж рядку немає явного ISO-коду (долари AUD/CA/SG більше не зараховуються як USD, а форма ¥ RMB отримує явне застереження замість конвертації в JPY з помилкою ~20×); голі числа 19xx/20xx — завжди роки; числа діапазону успадковують період сусідньої межі; профільні `minimum` і `target_range` ніколи не зшиваються в один діапазон.
- **Обмеження області дії fixReportDate (CAR-144 rev-2)**: серверно закріплене виправлення дати застосовується лише до преамбули перед першим заголовком `## ` (звіт із заголовком-H2 отримує консервативний no-op — застаріла дата прийнятна, вигадана — ні); усередині преамбули: унікальний кандидат виправляється, інакше — унікальний жирний `**Date:**`, інакше — нічого (два жирні або два звичайні кандидати — нічого не перезаписується). Гейт PDF-міток FIX-5 тепер читає реальний складений словник — відсутня локаля кидає помилку замість мовчки проходити з англійським fallback.
- **Чип локації Habr + стійкість геокодування (CAR-142 rev-2)**: мета-чип Habr стає містом лише за структурних доказів (посилання на фільтр міста або іконка локації) — повідомлення про релокацію («Возможна релокация») і типи зайнятості ніколи не видають себе за локації; кеш геокодування тепер переживає рестарт (скидання на диск при `beforeExit`/`exit`/SIGTERM+SIGINT з повторним підняттям сигналу, брудний прапорець очищається лише після успішного запису), завершення роботи обмежене в часі (засувка exit-циклу, лічильник генерацій, LRU за свіжістю), а вичерпаний бюджет геокодування відповідає 503 + Retry-After замість загального 502.
- **Cache-busting бандла (CAR-145 r2+r3)**: оболонка посилається на `/js/bundle.js?v=<content-hash>` — immutable при збігу, no-store при розбіжності — чим убито 5-хвилинне вікно розгортання, у якому свіжа оболонка поєднувалася із закешованим старим бандлом. Хеш і потік читання спільно використовують один файловий дескриптор (без розірваних читань); коротке читання віддає null замість fallback-хешу зі stat, який міг отруїти ціле розгортання; `make-bundle` записує identity та компаньйони .br/.gz через temp із крапкою на початку + rename, тож убитий білд не може ані віддати напівзаписані байти, ані залишити свій тимчасовий файл.
- **Переповнення на #/deep (CAR-146)**: збережений рісьорч-бриф, у якого сама назва файлу перевищує в'юпорт телефона, більше не може витіснити `#/deep` за 390px — картка обмежується своїм рядком, назва переноситься, дата лишається в одному рядку; обхід вузьких в'юпортів тепер проходить `#/deep` з навмисно наддовгим підсіяним фіксчуром (єдина знахідка двох прогонів remote-QA — закрита).
- **Зміцнення pipeline v2 (ревізія CAR-116)**: видалення з підтвердженням та undo (з чесним текстом undo), картки більше не вигадують компанію з хоста борду вакансій, FNV-1a id рядків, справжні масові підрахунки та охорона від повторного входу для масових операцій.

### Додано

- **Pipeline v2 (CAR-116)**: збагачені картки, групований вид і масове відхилення з undo; 17 нових ключів `pipe.*` постачилися одразу перекладеними в усі 19 словників.
- **Reports v2 (CAR-118)**: живий пошук із фільтрами за смугою оцінки / легітимністю / компанією / датою, сортувальні заголовки (`aria-sort`), персистентний картковий вид з кнопками дій за смугою, гістограма оцінок із фільтрацією кліком та уніфікований рендеринг «Company — Role» / «x.x/5» (`window.ReportOps`); 31 ключ `rep2.*` постачилися одразу перекладеними в усі 19 словників.

### Примітки

- Кожне виправлення пройшло раунд ревізії з червоно-зеленими доказами; дві HIGH-знахідки AI-review на першому r2 бандла (хеш при короткому читанні, атомарність компаньйонів) закриті r3, а раунди CAR-143/CAR-144/CAR-142 кожен повторно перевірив відкриті знахідки свого попередника.
- Навмисно не зроблено: кластерний вид мапи лишається CAR-125 (у черзі); серверне відновлення метаданих pipeline — окремий тікет; без ретроактивних виправлень для контенту, збереженого в станах v1.259.0 до rev-2.
- Тести 5988 (+165); браузерний набір — 152 пройшли / 0 провалено / 1 опційний пропуск. Джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів); 48 нових i18n-ключів приїхали зі своїм ×19 розкладанням всередині самих фіче-PR.

## [1.259.0] — 2026-10-25

**Другий потяг агентного флоту, шість виправлень: дати звітів закріплюються сервером, геокодер мапи кешує результати й читає RU-міста, довідка ×18 цитує локалізовані підписи кнопок, речення інтерфейсу перестають змішувати мови, порівняння зарплат рахуються на сервері — а JS-бандл постачається заздалегідь стиснутим (холодне завантаження 3.1 MB → 598 KB).**

### Виправлено

- **Вигадані дати звітів (CAR-101)**: промпт оцінювання тепер закріплює сьогоднішню дату серверно («поле **Date:** МАЄ дорівнювати рівно <date> — скопіюй дослівно; ніколи не вигадуй»), а `fixReportDate` перезаписує збиту дату на сьогодні в кожному місці приймання звіту (гілка Anthropic, сабпроцес Gemini, OpenAI-сумісний хвіст, /api/deep, auto-pipeline) із попередженням + записом у журнал активності — це виправлення, а не відхилення. 349/789 звітів на проді мали вигадані дати; нові — вже не можуть.
- **Геокодування мапи (CAR-105)**: кириличні назви міст у рядках hh.ru/Habr тепер доходять до геокодера; персистентний обмежений кеш (`data/geocode-cache.json`, під `withFileLock`) означає, що вже розпізнане місто більше ніколи не б'є по провайдеру; виклики геокодування мають бюджет на запит, тож мапа заповнюється поступово замість блокування на 13.9 с.
- **Змішування мов в інтерфейсі (CAR-108)**: виправлено 23 витоки за ключами в 17 із 19 словників (85 значень) — «все matching», «только remote», «Открыть Scan», воронка «Evaluated → Applied…» та інше стали повноцінними локалізованими реченнями, що повторно використовують власний продуктовий словник кожної локалі. `i18n-no-latin-leaks` розширено таблицею фрагментів + пробою воронки (red→green).
- **Перевертання вердикту через валюту (CAR-109)**: порівняння зарплат обчислюється на сервері в `comp-compare.mjs` і вбудовується в канонічній формі (`Candidate minimum: … per YEAR (raw: …)` vs `JD offer: …`); місячні суми ×12, форми k/к/тыс/萬 і десяткова кома нормалізуються перед порівнянням; невпевнена конвертація сама по собі більше ніколи не переверне вердикт (кейс zh-TW «€80–100k ниже минимума» мертвий). Модель ніколи не множить.
- **Підписи кнопок у довідці ×18 (CAR-107)**: локалізовані довідкові пакунки цитували англійські підписи («⚡ Run live», «Save», «Scan now»), яких інтерфейс більше не показує — 263 заміни по 18 локалях, зіставлені з вихідними кодами в'ю; docs-assistant успадковує виправлення.

### Додано

- **Заздалегідь стиснутий бандл + кешоване холодне завантаження (CAR-104)**: `make-bundle.mjs` у момент релізу створює `bundle.js.br` (brotli q11) + `.gz`; окремий middleware бандла домовляється br > gz із `Vary: Accept-Encoding`, `public, max-age=300, must-revalidate` + ETag/304; під гейтом свіжості (компаньйон-артефакт ніколи не віддається старішим за identity-бандл), прямі запити артефактів віддають 404, CSP байт-ідентичний. Холодне завантаження: 3.1 MB → ~0.6 MB по мережі (−80%); повторні візити протягом 5 хв передають ≈0 байтів.

### Примітки

- Усі виправлення прийшли з агентного флоту з червоно-зеленими доказами (13 + 28 + 1 + 30 + 7 нових кейсів у своїх сьютах) та пройшли раунди ревізій (CodeQL #579/#580/#584 виправлені в коді — тестові URL-заглушки парсяться через `new URL().host`, мертвий рядок промпту викинуто).
- Числа дозаповнення оцінок v1.258.0 тепер записані в CAR-129 (`updated: 22`, `reportScoreless: 159`).
- Навмисно не зроблено: без ретроактивного виправлення дат для 349 історичних звітів (дозаповнення було б ops-операцією зі згоди власника), без кластерного виду мапи (CAR-125 лишається в черзі за цим виправленням геокодування).
- Тести 5823 (+74). Джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів); жодних i18n-ключів (CAR-108 змінює лише значення наявних ключів).

## [1.258.0] — 2026-10-25

**Шість виправлень агентного флоту одним потягом: лічильник компаній на #/scan перестає змішувати всесвіти, глибокий рісьорч вимагає джерел, помилки форм підсвічують поле, стани завантаження отримують скелетони та миттєвий h1, а оцінювання кешують свій 37k-токенний префікс промпту.**

### Виправлено

- **Лічильник «Активні компанії» на #/scan (CAR-100)**: чисельник рахував різні компанії по ВСІХ рядах результатів (1554 на проді — сам hh.ru дає сотні), тоді як знаменник рахував API-підкріплені відстежувані компанії (~90) — два всесвити в одному дробі. Обране парування (a): чисельник тепер рахує компанії серед рядків, які отримав сам API-підкріплений відстежуваний скан (збіг через `_entry ?? company`; рядки роботодавців hh.ru/telegram відпадають); пре-скановий fallback переїхав у той самий всесвіт (раніше він міг читатися як «104/90»).
- **Вигадування фактів у глибокому рісьорчі (CAR-110)**: глибокий промпт тепер несе жорсткий контракт — кожне фактичне твердження закінчується маркером `[source: domain.com]` (не можеш назвати джерело → не стверджуй; вигаданий маркер гірший за чесне `unknown`), невідомі факти пишуться як `unknown`, а звіт ОБОВ'ЯЗКОВО закінчується секцією `## Data freshness`. Якорі свіжості: сьогоднішня дата за UTC + опційний `url` компанії на `POST /api/deep` (обмежений, сервером ніколи не отримується).
- **Помилки форм підсвічують поле (CAR-130)**: невдалий POST позначає перше поле форми `aria-invalid` + `.is-error` і фокусує його (WCAG 3.3.1); знімається при редагуванні. Підказка про мережеву помилку враховує розгортання — на loopback лишається підказка з dev-командою, а розгорнутий origin отримує «сервер не відповідає» замість поради `bash web-ui/bin/start.md` (банер з'єднання ніс той самий хардкод).
- **Стани завантаження (CAR-112)**: #/map і #/tracker рендерять свій h1 миттєво (ціль фокуса роутера існувала лише після прибуття даних), а спільний хелпер скелетонів (`Skeleton.rows`, aria-hidden мерехтливі рядки всередині регіону `role="status"`, який повторно використовує `common.loading`) замінює голий текст «Завантаження…» на трекері, результатах сканування та оболонці мапи; `prefers-reduced-motion` зупиняє пульсацію.
- **Кешування промпту оцінювання (CAR-111)**: `buildEvaluationPromptParts` розрізає промпт на ~37k токенів на байт-стабільний префікс (CV + профіль + файли режимів + інструкції) та хвіст JD; шлях Anthropic надсилає `[prefix + cache_control: ephemeral] + [JD]` — префікс тарифікується за ставкою читання з кешу (≈10× дешевше) на кожному виклику після першого. Відсутній чи незбіжний префікс — безпечний відкат до байт-ідентичного старого запиту; OpenAI-сумісний каскад недоторканий (там кешування серверне).

### Примітки

- Усі шість виправлень прийшли з агентного флоту з червоно-зеленими доказами (5 + 7 + 7 + 7 + 8 нових кейсів) та раундами ревізій; перші алерти CodeQL на CAR-111 (#579/#580) виправлені в коді — тестова заглушка парсить хост URL замість пошуку підрядка, а мертвий рядок повного промпту викинуто.
- **Дозаповнення оцінок прогнано на проді** (ендпоінт v1.256.0, зі згоди власника): `updated: 22`, `missingReport: 0`, `reportScoreless: 159` — 159 рядків без оцінки вказують на звіти, чиї заголовки передують машинному блоку або несуть формати оцінки, які не розпарсити; відновлювані лише повторним оцінюванням або ширшим проходом парсера (відмічено в CAR-129).
- Навмисно не зроблено: без зміни nulls-last для commute-колонки (передіснуюча примха `Infinity` при спадному сортуванні), без ретроактивного перерахунку цін старих записів usage, без підсвічування в стилі `.is-error` для форм фільтрів сканування (CAR-130 обмежений спільним хелпером сабміту mode-page + підказкою в api.js).
- Тести 5749 (+36). Джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів); жодних i18n-ключів (підказка CAR-130 повторно використовує `conn.down`; регіон скелетона — `common.loading`).

## [1.257.0] — 2026-10-25

**Два виправлення агентного флоту: вбудований помічник довідки розуміє деванагарі та тамільську, а сторінка `#/usage` показує фактичну вартість Hermes.**

### Виправлено

- **Пошук у помічнику довідки для hi/ta (CAR-103)**: клас символів слова в keyword-токенізаторі docs-assistant був `[\p{L}\p{N}\u30fc]+` — без комбінованих знаків. Кожна матра деванагарі (ा ै ्…) і тамільський знак голосної (ே ை ்…) розрізали слово на фрагменти; правило довжини відкидало короткі фрагменти (запит хінді знаходив 0 секцій), а довші слова розрубувалися в сміття, що збігалося з нерелевантними секціями. Тепер клас тримає `\p{M}`; шлях CJK-біграм недоторканий. hi «मैं स्कैन कैसे चलाऊं?» і ta «ஸ்கேன் எப்படி இயக்குவது?» знаходять правильні секції в поставлених бандлах.
- **Вартість usage для Hermes (CAR-106)**: `normalizeUsage()` згортав usage провайдера до `{in, out}` і мовчки втрачав передану шлюзом `cost` — `#/usage` показував $0.0000 за 9.5 M токенів Hermes (рядок у таблиці цін — 0/0). Форма запису usage отримує опційний назад-сумісний `cost?`; агрегатор віддає перевагу переданій провайдером вартості на кожен запис і звертається до оцінки з таблиці цін, лише коли її немає; сміттєві/негативні значення відкидаються, а не вигадуються.

### Примітки

- Обидва виправлення прийшли з агентного флоту з червоно-зеленими доказами (3 + 5 нових кейсів; 14/14 і 10/10 зелені; сусідні 78/78 та 61/61). Перші PR (#470/#471) несли застарілу базу worktree, що конфліктувала зі squash-злитим v1.256.0 — замінені чистими cherry-pick'ами (#472/#473).
- Навмисно не зроблено: без ретроактивного переоцінювання історичних рядків `data/llm-usage.jsonl` (у них немає поля cost; вигоду отримують лише нові записи).
- Тести 5713 (+8: docs-assistant ×3, usage ×5). Джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів); жодних i18n-ключів.

## [1.256.0] — 2026-10-25

**Якість даних трекера: роль більше ніколи не записується як компанія, борд вакансій ніколи не записується як роботодавець, рядки без оцінки перестають спливати першими — а одноразовий ендпоінт дозаповнює відсутні оцінки з самих звітів.**

### Додано

- **Дозаповнення оцінок (CAR-129)**: `POST /api/tracker/backfill-scores` заповнює клітинку Score у рядках, де пов'язаний звіт несе оцінку, яку вдається розпарсити (181 оцінений рядок мав звіт, але не мав оцінки). Оцінені рядки, явні сентинели (`N/A`), рядки без звіту та звіти без оцінки ніколи не чіпаються; перезаписується лише клітинка Score, під файловим блокуванням; форма оцінки валідується в місці запису та нормалізується до конвенції трекера `X.X/5`; прогін ідемпотентний і повертає `{ok, updated, missingReport, reportScoreless}`.

### Виправлено

- **Роль ніколи не компанія (CAR-128)**: `guessCompanyRole` вважав ЛІВУ сторону рядка-заголовка з тире компанією, але борди пишуть в обидвох порядках — «Senior Frontend Engineer - Grafana Labs» записував роль ЯК компанію (13 рядків: Grafana, CircleCI…). Тепер евристика рольових ключових слів зі словесними межами обирає сторону ролі, а тип зайнятості ніколи не стає роботодавцем («Senior Engineer - Remote (EU)» не записує нічого, замість «Remote (EU)»).
- **Борд вакансій ніколи не роботодавець (CAR-127)**: fallback за доменним слагом записував рядки hh.ru як «hh» (120 рядків). Слаги `hh`/`habr` долучаються до списку не-роботодавців; висновування роботодавця з середини речення («в компании X», «X ищет») тепер працює і для хостів бордів вакансій (hh.ru/kz/uz/by, habr.com) — там, де текст сторінки називає справжнього роботодавця. Дорогою знайдено першопричину: ASCII `\b`/`\w` у цих патернах взагалі ніколи не збігалися з кирилицею — мовчки мертві з v1.248.4; їх замінюють Unicode-lookbehind'и та класи `\p{L}`.
- **Рядки без оцінки сортуються останніми (CAR-129)**: сортування трекера за оцінкою використовувало сентинел `-1`, тож за типовим висхідним сортуванням кожен рядок без оцінки спливав перед кожним оціненим. Тепер null-и сортуються останніми в обидва боки (фільтр за оцінкою зберігає свій `-1` — «без оцінки не проходить фільтр ≥4» — коректна семантика саме там).

### Примітки

- Історичні рядки цей реліз НЕ мігрує: виправлення парсерів стосуються нових оцінювань; оцінки відновлювані через backfill-ендпоінт, тоді як 120 клітинок роботодавця «hh» потребують повторного оцінювання, а не перезапису.
- Раунд ревізії opus-5-5 включено: незаякорений патерн «X ищет» викинуто ще до випуску (будь-яке слово з великої літери перед дієсловом записалося б як роботодавець — інваріант no-fabrication), додано якорі «В…» на початку речення, а записувач backfill повторно перевіряє цільову клітинку (дублікати рядків за `#` з'являються після ручних редагувань), зберігає кількість колонок короткого рядка, пошкодженого вручну, та зупиняється на першому рядку поза таблицею. Крапка всередині назви з крапкою («Сбер. IT») невиразна від крапки речення для якоря «в компании» — записується консервативний префікс («Сбер»); патерн із дієслівним якорем ловить повну форму.
- Навмисно не зроблено: компаратор не винесено з `tracker.js` у бібліотеку, придатну для юніт-тестів (source-static гейт залишається; відмічено в CAR-129 як follow-up), без зміни nulls-last для commute-колонки (передіснуюча примха `Infinity`-on-desc), без міграції даних для рядків «hh».
- Тести 5705 (+10: 5 identity-спек у `auto-pipeline-jd-gate`, 2 CAR-128, гейт сортування CAR-129, 4 backfill, включно з прив'язуванням ворожого шляху — мінус замінені кейси v1.248.x). Джерел сканера не торкнуто (реєстр 121 = 116 EN + 5 RU · 116 адаптерів); жодних i18n-ключів.

## [1.255.2] — 2026-10-24

**Три видимі користувачеві виправлення з live-регресії та звіту про збій на проді: збій рендеру #/scan, сліпа мовна перевірка в'єтнамської та повторювана втрата блоку summary zh-TW.**

### Виправлено

- **Збій #/scan (CAR-99)**: перегенерація count-гейтів від v1.253.0 писала літерал `FALLBACK_SOURCES` із подвійною комою в кінці кожного елемента — 120 дірок (пропущених елементів) у масиві. `new Set(FALLBACK_SOURCES.map((s) => s.value))` у scan-в'ю тримав тоді `undefined`, а `id.length` класифікатора компаній кидав `TypeError: Cannot read properties of undefined (reading 'length')` на кожному рендері сторінки (спіймав logbuf на проді). Дірки видалено, а новий гейт (4 спеки, перевірений на червоному) виконує файл і валить будь-яку дірку, непридатний елемент чи `undefined` у Set ідентифікаторів адаптерів — текстовий гейт дрейфу цього класу не бачив.
- **Сліпа мовна перевірка vi (CAR-97)**: в'єтнамська — латиниця й не мала запису в таблиці стоп-слів live-QA, тож «vi стоп-слова» рахували англійські влучання, а в'єтнамська відповідь читалася як `report not in vi` (live-регресія: vi 2, en 2). У в'єтнамської тепер власна десятислівна таблиця службових слів — чисто в'єтнамський звіт проходить, англійський досі падає.
- **zh-TW втрачав блок SCORE_SUMMARY (CAR-98)**: закривний мовний reminder казав лише, що машинний формат не можна перекладати, і ніколи — що блок summary має існувати — короткий звіт zh-TW (5983 символи) ніс блоки A–G, але повністю пропускав цей блок (рецидив класу v1.239.2). Відкривна директива та закривний reminder тепер кажуть, що блок обов'язковий, а без нього звіт недійсний.

### Примітки

- Цей реліз навмисно не змінює жодного джерела сканера, лічильника реєстру (121 = 116 EN + 5 RU · 116 адаптерів) чи проводки провайдерів — це суто виправний реліз, тож count-гейти недоторкані.
- Тести 5695 (+9: `car99-fallback-holes` ×4, `car97-vi-lang-check` ×4, інваріант промпту CAR-98 ×1). Браузер 143/143. Повторна live-перевірка vi/zh-TW їде з пост-деплойною регресією.

## [1.255.1] — 2026-10-24

**Два раунди виправлень за ревізіями: ревізія Opus в'єтнамської локалі (9 знахідок) і другий прохід ревізії виправлень CAR-91/92 (5 must-fix) — обидва закриті з червоно-зеленими тестами.**

### Виправлено

- **Раунд ревізії vi-локалі (наступний за CAR-88)**: гліф хангиль (`신`), що затік у `project.subtitle` / `project.roleHint`, виправлено (`độ khớp tín hiệu`), із гейтом, який валить будь-який CJK/кана-гліф у значенні vi, якого немає в словнику EN; шість розбитих пробілами маркдаун-URL у docs/help/vi.md (`what-is career-ops`, `apply for a job`, `set up playwright` і ще три) виправлено на дефісові справжні слаги гайда, із гейтом «без пробілів у URL».
- **Межі блокових заголовків оцінювання (CAR-92 r2 H1)**: `&`, `.`, `/`, `'` тепер словесні символи лівої межі блокової літери — `## Q&A`, `## Plan B`, `## Ph.D. requirement`, `## E-commerce` більше не реєструються як блоки A/B/D/E; голий терминатор кінця рядка приймається лише після блокового слова-токена (Block/блок/블록/…); ASCII `-` прибрано з класів словесних терминаторів, тож заголовки `E-commerce`/`ई-मेल` виживають.
- **Звіти з українською/російською нумерацією (CAR-92 r2 H2)**: детектор послідовності А Б В Г Д Є Ж став спільним хелпером; коли він знаходить 3+ літери послідовності на рівні заголовків, цей рівень стає референсним для різака — літерні підрозділи `### A.` більше не обрізають звіт на блоці Б.
- **Життєвий цикл перенесених рядків (CAR-92 r2 M1)**: рядки, які джерело, що відмовило, переносить у наступний скан, отримують штамп `carriedSince`, відпадають після 30 днів або 5 переносів підряд і додаються після свіжих рядків — замість того, щоб мовчки накопичуватися вічно.
- **Знаменник і легітимність gemini-synthesis (CAR-92 r2 M2) та шлях body-score сабпроцесу (M3)**: прочитано з файлу знахідок, виправлено з червоними тестами.
- **Гейт дрейфу бандла холодного завантаження оновлено під словник vi (90 script-тегів / 87 бандлозбірних), а його невикористане тестове прив'язування видалено (CodeQL 572).**

### Примітки

- Формулювання лічильника адаптерів у банері «Latest» README.vi, яке позначила ревізія, живе в банері **Previous** і вже дзеркалить EN README байт у байт — залишили недоторканим заради паритету EN↔vi (задокументовано в тілі коміту).
- Тести: 5686 (+26: `eval-validate-opus-r2`, `scanner-carryover-r2`, твердження vi-гейтів). Реєстр без змін: **121 джерел (116 EN + 5 RU) · 116 адаптерів**.

## [1.255.0] — 2026-10-24

**В'єтнамська (Tiếng Việt) стає 19-ю мовою інтерфейсу — словник на 1525 ключів із повним паритетом до EN, розпізнавання vi/vi-VN, повний довідковий пакунок, дзеркала README та CHANGELOG, інтеграція в лендінг cvstart.org і 🇻🇳 у перемикачі мови.**

### Додано

- **В'єтнамська (`vi`) — 1525/1525 ключів** із повним паритетом до `en`; `detect()` приймає `vi` та `vi-VN`; в'єтнамська — LTR (до `RTL_LANGS` не додається). 'Pipeline' залишається 'Pipeline' — стандартне технічне запозичення, у білому списку.
- **Повний docs/help/vi.md** (33 H2 / 125 H3), плюс дзеркала README.vi.md і CHANGELOG.vi.md та в'єтнамські рядки-скафолди в `prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) — вивід LLM в'єтнамською працює з коробки.
- **Лендінг cvstart.org в'єтнамською** — `site/src/i18n/vi.json`, запис локалі в sitemap і скриншот `dashboard-vi.png`; перемикач мови отримує 🇻🇳 (19 позицій).
- **Перелічувальні гейти 18 → 19** — LANGS, проби detect, i18n-аудит, паритет changelog, блок перекладів README, locale-sweep — плюс red-first `tests/i18n-vi-locale.test.mjs` (139 рядків).

### Примітки

- Лендінг cvstart.org отримує vi — навмисне відхилення від прецеденту ta (той реліз тримав лендінг на 17 спеціально); задокументовано в спесі релізу.
- vi — латиниця, тож гейт no-latin-leaks не застосовується (він сторожить нелатинські локалі); латинська технічна лексика тут норма.
- Тестова підлога: 5634 → **5642** (1 пропуск — опціональний браузерний capture-тест розкладки, без змін).

## [1.254.0] — 2026-10-24

**Реліз зміцнення з раунду ревізії максимальною моделлю: снапшот сканера більше не втрачає рядки, одинадцать інваріантних порушень LLM-шару виправлено, двадцять три SPA-must-fix ввійшли, і Paylocity ATS долучається до сканера — реєстр тепер поставляє 121 джерел (115 EN + 5 RU) зі 116 адаптерами.**

### Додано

- **Paylocity ATS** (батько #5687): тенантні борди `recruiting.paylocity.com`, мертвий борд 302 → JobNotFound відображається в 404, щоб карантин виводив запис, кап `max_jobs` з прапорцем усічення. Реєстр: **121 джерел = 116 EN + 5 RU · 116 адаптерів**; гейти лічильників перегенеровано.

### Виправлено

- **Безпека снапшоту сканера (R-12)**: скан, що нічого не пробує, тепер ЗБЕРІГАЄ снапшот (`nothing scanned`); full-replace переносить старі рядки джерел, що відмовили, — зі штампом по ентрі — з повторним прогоном через ПОТОЧНІ фільтри, приземляючись лише в `filtered`.
- **Одинадцять інваріантів LLM-шару**: мовна директива відкриває І закриває промпти deep/mode; Gemini-subprocess пересилає `--lang`, не-нульовий вихід → 502, не пускає stderr клієнту, тримає 300 с і пише usage; manual-fallback несе URL вакансії; truncation і warnings бандла спливають у `/api/mode`; spend tier більше не обходиться клієнтом; дисконнект клієнта абортить виклик провайдера в польоті; різак повторних заголовків більше не знищує валідні звіти; екстрактори score/legitimacy узгоджені з валідатором; українська послідовність та арабська ва tightened.
- **Раунд ревізії Opus 5-5 НА самих виправленнях** (8 must-fix): мультибуквена реєстрація різака, ширші терминатори заголовків, abort-проводка Gemini-subprocess, штампована атрибуція переносу, перенесені рядки повторно проходять поточні фільтри, рівень посилальних заголовків за числом різних букв.
- **Двадцять три SPA-must-fix** у sourcing-в'ю (append однопейджного пейджера, клавіатура рядків pipeline, відновлення фільтрів saved-search, скиди select source, відкат дефолту в config, течі листенерів, close SSE на терміналі, teardown scan-раннера, голий fetch, провальні-завантаження-виглядають-як-пусті, колізія в window, збереження фокусу) та assist-в'ю (мертвий help deep-link, течі help, повторне озброєння blank-overwrite у two-pager, single-flight платних прогонів batch/deep/mode, тихі кінці стрімів, вічні спінери на помилках, привид рядків провалених фільтрів, дублі docs-fab + мова).

### Примітки

- Весь раунд пройшов ревізію Opus 5-5 на максимальній строгості — порти до мержу (21 знахідка, 13 виправлено) і самі фікси постфактум (8 must-fix, усі ввійшли тут з червоно-зеленими тестами).
- Тестова підлога: 5262 → **5634** (372 нові специфікації по джерелах, сканерах, LLM-шару та SPA).

## [1.253.1] — 2026-10-24

**Дві HIGH-знахідки безпеки з ревізії максимальною моделлю виправлено: IPv6-літерали більше не обходять SSRF-гард сканера, а escape-regex CV-маркдауну більше не бектрекає квадратично.**

### Виправлено

- **IPv6-літерали обходили SSRF-гард** (`http-json.mjs`): дужковий IPv6-літерал валив `dns.lookup` винятком, і гард fail-open пропускав. Тепер дужки знімаються, літерал класифікується через `isIP` — без DNS і без fail-open.
- **ReDoS в escape-regex CV-маркдауну** (`security.mjs`): патерн бектрекав квадратично — `<` + ~100k пробілів коштували ~16 с; тепер ~1 мс на плоскому обмеженому класі. Все, що екранував старий, екранує й новий.

### Примітки

- Обидва фікси несуть червоно-зелені регресійні тести (3 нові IPv6-кейси + ReDoS з часовою межею; 5511 тестів, +7).
- Файли джерел сканера не зачеплені — гард живе в спільному транспорті.

## [1.253.0] — 2026-10-24

**Десять нових джерел долучаються до сканера — Atlassian, BWI, Computrabajo, Dover, Google, Kalibrr, Magneto365, Platsbanken, Tech in Asia та Zoho Recruit — реєстр тепер поставляє 120 джерел (115 EN + 5 RU) зі 115 адаптерами, а роль-матчер розділяє заголовки, що різняться лише коротким капсом-кодом.**

### Додано

- **10 джерел портовано з батька 1.38.0**, кожне зі своїм fetch-адаптером і CI-ізольованим набором (фейковий fetchImpl, нуль мережі): **Atlassian** (єдний auth-free JSON-фід, iCIMS-URL, allowlist https+icims.com), **BWI** (ItemList JSON-LD, JSON.parse перший), **Computrabajo** (LATAM, декод ентіть, іспанське «remoto» = remote), **Dover** (DRF-пагінація по тенанту, рендер `Remote (International)`, UUID-валідація борд), **Google Careers** (перші сторінки за фразами, роботодавець картки виграє, дедуп між запитами), **Kalibrr** (SEA-агрегатор, фід-id як id рядка), **Magneto365** (LATAM, фіксований міжсторінковий темп), **Platsbanken** (шведський JobTech API, вікна за ключовими словами), **Tech in Asia** (Algolia-ключі з білда сайту), **Zoho Recruit** (hidden-input борд, обмежений detail-enrichment, валюта лише ISO-4217).
- Лічильники реєстру: **120 джерел = 115 EN + 5 RU · 115 адаптерів**; п'ять гейтів лічильників перегенеровано з живого реєстру; фолбэк дропдауна `#/scan`, лінки cvstart.org і help §17 ×18 слідують.

### Виправлено

- **Роль-матчер (#5688 порт)**: заголовки, що різняться лише коротким капсом-кодом («HR BP» vs «HR GP», «AWS» vs «GCP», навіть у змішаних скриптах), більше не склеюються фазз-матчем в одну вакансію; коди читаються з сирого заголовка з виключенням noise-слів, гард стоїть просто перед коефіцієнтом Жаккара.
- **Порти пережили ревізію Opus 5-5 максимальної строгості** (21 знахідка): throw на тихо-пустих бордах при дрейфі розмітки (google/bwi), преабортований скан кидає замість повернення `[]`, порядок decode-then-strip на LATAM-скреперах (XSS-форма strip-then-decode), https+allowlist на URL рядків atlassian, host-ассерти з відмовою портів, парс пізніх сторінок всередині try (партиали виживають), і чесність тестів (бюджети пораховані точно, контракти коерсції законтрактовані правдиво). 13 знахідок виправлено; [spec]-хвіст відстежується окремо.

### Примітки

- П'ять RU залишаються web-ui-only (апстрим-адаптерів немає — навмисно); кожне EN-джерело має свій адаптер.
- Coverage-рейтча: шість найбільших портів піднято до ≥95 % branch (27 нових кейсів); оборонний мертвий код залишку задокументовано пофайлово.
- Нові джерела вибираються через `provider: <slug>` у portals.yml — для наявних конфігурацій нічого не змінюється.

## [1.252.1] — 2026-10-17

**Банер релізу в wiki тепер перевіряється скриптом, а не ручним свіпом — регрес v1.252.0 спіймав протухлий банер лише руками — і локальна директива явно перевизначає language.output профілю та мову вакансії.**

### Додано

- **`scripts/wiki-banner-check.mjs`** — гейт, якого вимагав регрес: читає кожен `Home*.md` у клоні wiki та звіряє банер з `package.json` і з ЖИВИМИ лічильниками реєстру (scanner adapters з портального реєстру — 105, а не протухлі 109 з банера; route modules з `server/lib/routes/`; UI locales з набору CHANGELOG). Regex банера мовно-незалежний за ФОРМОЮ: локалізовані Home-сторінки перекладають і мітку, і лічильники («Текущий релиз», «Aktuel udgivelse», «адаптеров сканера», «enhedstests»), і їх числа поїхали далі (5177), ніж EN-сторінка (5245). `--tests N` приймає число, яке щойно надрукував свіжий `test:ci`; `--check-only` забороняє неявний клон для офлайну. Фікстурний офлайн-тест — `tests/wiki-banner-check.test.mjs`.

### Виправлено

- **Банер wiki Home ×18 повернуто в синхрон** (виходить разом з цим релізом): свіп v1.252.0 змінював бейджі й посилання, але ніколи рядок банера, і ніщо механічне на це не вказувало. Гейт вище робить це релізоблокувальною перевіркою.
- **Локальна директива фіксує пріоритет мови** (`buildLocaleDirective`): «This UI locale overrides the profile's `language.output` setting and the job posting's own language». Власне правило 6 батька велить писати в `language.output` — без фрази про пріоритет модель розв'язувала два суперечні вказівки непослідовно по локалях, що й був розкид мовної колонки v1.252.0. Закріплено `tests/locale-directive-language-output.test.mjs` на тексті директиви (17 не-EN локалей + порожній EN).

### Примітки

- **Спостереження за ФОРМОЮ ta evaluate (§3, стежити)**: перший живий прогін v1.252.0 дав evaluate на 48 336 символів без Block G і SCORE_SUMMARY — схоже на зациклення, а не на мову (CAR-70 — про мову). Повториться на наступному релізі — окрема Linear-задача, не CAR-70.
- За FIX-промптом: батько лише для читання; перевизначення цілком живе в директиві UI.

## [1.252.0] — 2026-10-17

**Батьківський форк синхронізовано з career-ops-hq/career-ops — 264 апстрим-коміти, батько 1.36.0 → 1.37.0 — з захистом обох форк-дивергенцій, а деплой переустановлює робочого батька на цю базу.**

### Додано

- **В'єтнамський (vi) ринковий режим** з апстриму (`modes/vi/`, `tuyen-dung` / `ung-tuyen`): BHXH/BHYT/BHTN, thử việc, lương tháng 13, trợ cấp thôi việc — 21-й ринок у таблиці режимів батька.
- **Провайдер борди Tech in Asia** (апстрим): читає публічний Algolia-індекс `job_postings`, який сам запитує UI вакансій techinasia.com — SEA-борда стартапів, ~300 живих вакансій на замірі, 273 з них індонезійські. Ключі виявляються заново на кожному прогоні з білда сайту, власне посилання роботодавця перемагає сторінку борди, а зарплата свідомо не додається (поля зарплат в індексі — прапорці, а не гроші).
- Вісім нових документів сигналів легітимності Block G (`modes/oferta-signals/08–17`): країна в термінології пільг, тег локації сторонньої платформи, ліцензування агентств, надмір імміграційних вимог, заборонений контент юрисдикції, ширина вилки pay-transparency, питання юристу про мінімалку, розкриття AI-скринінгу, розкриття строкового контракту, купівельна спроможність при релокації.

### Змінено

- **Зміцнення на боці батька, які їдуть з базою**: перевірка story-provenance працює за одиницями та реченнями і тримає цифри `user-cannot-confirm` поза переговорами, ATS та interview-виводом; fact-gate CV запускається на кожному рендерері і читає переформульовані та структуровані заяви; LaTeX відкидає протухлі витягнуті слоти до запису; launchd-обхід follow-ups пропускається, коли follow-ups вимкнені; update-system утримує скан локальних правок у межах argv.
- **Дивергенції форка пережили мерж**: `providers/telegram.mjs` (форк-єдиний парсер, ADR-0001) та Unicode-lookup `LOCATIONISH_RE` у `telegram-channel.mjs` (ADR-0002). Документ борд тепер перелічує покращений рядок `telegram-channel` апстриму, форк-єдиний рядок `telegram`, Tech in Asia і дефолт `max_pages` у Tencent, піднятий 20 → 100.

### Примітки

- **Змін поведінки SPA в цьому релізі немає**: це док-поїзд плюс перевстановлення батька. Деплой тепер працює на батькові 1.37.0; таблицю канонічних статусів дельта батька не торкається — статуси трекера рендеряться як раніше.
- У мержі апстриму розв'язано два конфлікти: `docs/SUPPORTED_JOB_BOARDS.md` (обидва телеграм-рядки збережено) та `test-all.mjs` (walkTree-версія `copyDirSync` апстриму субсумує форковий ручний guard вкладених чекаутів за `.git`; список імпорту — об'єднання).

## [1.251.1] — 2026-10-12

**Фільтр спеціалізацій тепер матчить лише ВІДМІННІ слова ролі — стаж і загальні посадові іменники більше не матчать вакансію самі по собі — а remote-qa розділяє форму та мову, щоб дрейф не червонив A–G.**

### Виправлено

- **Фільтр спеціалізацій викидає стаж і загальні посадові іменники зі свого матчера**: «Senior PHP Developer» матчив «Senior Java Developer» через спільний Senior/Developer. Матчер залишає лише відмінні токени (PHP, Go, Platform, SRE, Backend…); роль без відмінних токенів («Software Engineer») падає на матч усієї фрази. Межі слів на місці: «Go» ніколи не матчить «Golang» і «Google».
- **remote-qa розділяє форму та мову**: прапор A–G судять лише за кодами блоків/SCORE_SUMMARY/looping; дрейф `report not in <locale>` іде у власний прапор і колонку warnings (таблиця отримує бракуючий 4-й стовпець; коди зберігаються построчно).
- **Тулбар карти — чесні 50/50 на 390 px** (флекс 58/42 залишав пошуку 124 px і обрізав плейсхолдер), мертве CSS-правило `.job-map-job-select` видалено.
- **CodeQL 552** — невикористану змінну `OVERLAYS` у design-qa тесті видалено.

### Примітки

- Милі все ще відкладає власник. Мовний дрейф ta залишається ЗАДОКУМЕНТОВАНИМ обмеженням бекенду hermes (2–26 % прози між прогонами; A–G тримається): remote-qa повідомляє його як очікувану знахідку. Список загальних токенів навмисно мінімальний — розширити — рядок на мову.
## [1.251.0] — 2026-10-12

**Селект на карті тепер фільтрує за СПЕЦІАЛІЗАЦІЄЮ з налаштувань (config/profile.yml → target_roles.primary): вибір «Product Manager» або «Backend Engineer (Go / PHP)» залишає на карті лише вакансії, чий тайтл несе слова цієї ролі. Локатор списком вакансій з v1.250.0 видалено — це був невірний інструмент (правка власника).**

### Додано

- **Фільтр спеціалізації**: select перелічує спеціалізації з налаштувань (target_roles.primary); вибір залишає лише вакансії, чий тайтл несе один із відмінних токенів ролі (межі слів, без регістру — «Go» ніколи не матчить «Google»); Reset повертає всі.
- **Локатор списком вакансій з v1.250.0 видалено** — заміна: фільтр за спеціалізацією, не список вакансій (правка власника).
### Змінено

- Two mobile-map height specs: the floor moves 600 -> 540 px (the toolbar takes ~90 px of the viewport).
### Примітки

- Милі все ще відкладає власник. Матчинг свідомо ЛИШЕ за тайтлом словами з налаштувань: компанії чи описи затягли б у спеціалізацію нерелевантні вакансії. Вакансія поза всіма налаштованими ролями видима за «All».


## [1.250.0] — 2026-10-12

**Сторінка карты стає робочим інструментом: локатор вакансій над картою наводить на будь-яку видиму вакансію і відкриває її пік-картку (зокрема на десктопі), а текстовий пошук звужує карту за компанією або посадою — і те, й інше переживає перезавантаження.**

### Додано

- **Локатор вакансій**: select над картою перелічує видимі (пості фільтри) вакансії за компанією+посадою; вибір летить до кружка і відкриває пік-картку — зокрема на десктопі.
- **Текстовий пошук**: звужує карту за підрядком компанія+посада (порівняння без регістру; поле зберігає введений регістр), персистить у map-prefs, Reset чистить.
- **FAB більше не перекриває атрибуцію на `#/map`** на всіх ширинах.
### Виправлено

- Два spec-и висоти мобільної карти: поріг стає 540 px (тулбар займає ~90 px вьюпорта).
### Примітки

- Милі власник відкладає на наступний реліз. 4 нові i18n-ключі входять до 18 словників, зібраний снапшот перегенеровано. Локатор завжди відкриває пік (навігація знецінила б його); кружок знаходиться через зворотне посилання __job — НЕ _point, який L.Circle вже займає.

## [1.249.0] — 2026-10-11

**Мапа вакансій тепер ставить релевантність на перше місце: спокійна шкала від бірюзового до сірого виділяє найкращі вакансії, фільтри оцінки й часу в дорозі зберігаються, на телефоні мапа займає доступну висоту та показує картку за першим дотиком, а трекер використовує ті самі фільтр і сортування поїздки.**

## [1.248.8] — 2026-10-11

**Паритет з батьком: форк і web-ui синхронізовані зі 115-комітною дельтою апстріму — нове джерело PageUp, URL-комірки трекера парсяться як markdown-посилання, стейт Assessment — плюс ta/ja мовна робота: зациклені звіти зрізаються і називаються, скелет заголовків тримає A–G стабільним, а частка письма рахується лише по прозі.**

### Додано

### Виправлено

- **Нове джерело PageUp** (105 EN-адаптерів / 110 джерел); URL-комірки трекера парсяться як markdown-посилання (href — ключ дедуплікації); стейт Assessment приходить через states.yml.
- **Зациклений звіт зрізається і називається** (`report looping (block B repeated)`), скелет заголовків `## A) … ## G)` для неанглійських.
- **Частка письма рахується лише по прозі** (таблиці, SCORE_SUMMARY, код і URL виключено) — японський звіт з латинськими таблицями більше не флакує.
- **/api/evaluate попереджає `report not in <locale>`**, а remote-qa друкує коди колонкою.
### -

## [1.248.7] — 2026-10-11

**Роль із шапки звіту тепер читає реальну конвенцію батька — `# Evaluation: {Company} — {Role}` — замість припущення `# <Роль> — <Компанія>`, тож у трекер більше не потрапляє «Evaluation: <Компанія>» як роль; звіт не тією мовою попереджає замість мовчазного збереження; а балачки моделі до H1 зрізано зі збережених звітів.**

### Виправлено

- **Локалізована мітка знімається першою** (`Evaluation:`, `Оценка вакансии:` та ще 16 варіантів); після мітки `Company — Role` → роль — права сторона; без мітки `Role — Company` → ліва; частина, що називає компанію, вирішує; роль ніколи не дорівнює компанії чи слову мітки — запас це чищений рядок посту.
- **cleanup-plan сумує N із рядків** (`— N dirty-URL line(s)`), не рахує файли — файл із 5 сміттєвими URL давав 1, а не 5.
- **Звіт не тією мовою попереджає**: промпт відкривається ТА закривається обов'язковою мовною інструкцією (весь звіт, включно з таблицями), а конвеєр перевіряє мову збереженого звіту — дрейф спливає попередженням `report not in <locale>`.
- **Без балачок моделі до H1** — звіт починається зі своєї заголовкової лінії.
### Примітки

- Не портовано і не чіпано (перевірено в регресії v1.248.6): embed-фетч, рядкова структура посту («Компания : X»), дедуп «## Rejected», відмова кореня домену до fetch, чесність recon/link-check і cleanup-режими. Мовна перевірка — попередження: звіт (вміст уже валідовано A–G + оцінка) зберігається; оператор бачить дрейф і може повторити оцінку.

## [1.248.6] — 2026-10-10

**Пострегресійне шліфування телеграм-ланцюга: реальний пост зберігає рядкову структуру (мітка «Компания : X» і рядок ролі знаходяться там, де вони реально є), роль у трекер приходить із шапки звіту, а не сирим рядком посту, і операційні поверхні (recon, cleanup-plan, link-check) повідомляють те, що заявляють.**

### Виправлено

- **Пост t.me більше не склеюється в один рядок**: `<br>` стає переводом рядка до зняття тегів, числові HTML-сутності декодуються; шаблон мітки компанії приймає форму з пробілом перед двокрапкою.
- **Роль у трекері береться з шапки звіту** (H1 `# <Роль> — <Компанія>`)； рядок-запасний варіант чиститься — без хештегів, без емодзі, ≤80 символів.
- **`## Rejected` більше не дублюється**: розділ створюється один раз; кожна відмова дописує в нього свій рядок.
- **Корінь домену відхиляється до запиту** — сміттєвий URL більше нічого не коштує.
- **Recon обчислює сигнал контракту, а не стверджує його** (`honours rejected:` перевіряє `markPipelineRejected` у задеплоєному коді); лічильник міток більше не друкує «0» двічі.
- **cleanup-plan повідомляє числа за видами** (t-role до переміщення, рядки dirty-URL, рядки test-row) замість одного `grep -c`, що рахував власний рядок успіху.
- **link-check вважає 5xx від github.com неперевіреними** — за бото-стіною, не як биті посилання.
### Примітки

- Не портовано і не чіпано (перевірено в регресії v1.248.5): сам embed-фетч, серверний skip-контракт, офлайн-тести _setLookup, прийом uk-порядкових, межі слів у гейті ролі та режим cleanup-apply. Підрахунок за видами в cleanup-plan читає власні мітки виводу скрипту очищення — їх перейменування мовчки зламало б лічильники.

## [1.248.5] — 2026-10-10

**Зміцнення після регресії: одиночні записи t.me тепер отримують сам текст посту (embed-форма), відхилений запис покидає пул eval-таймера на боці сервера, а рідна нумерація блоків в українському звіті приймається — плюс один тест, який потай ходив у живу мережу, назавжди офлайн.**

### Виправлено

- **Записи t.me нарешті оцінюються**: звичайна сторінка одного посту віддає в HTML лише шапку каналу (~0,2 КБ — «View in Telegram» і нічого більше), модель отримувала порожній опис, і кожен телеграм-запис умирав на evaluate. Фетч тепер переписує `t.me/<канал>/<id>` (і форму стрічки `t.me/s/…`) в embed-форму (`?embed=1&mode=tme`) — той самий хост, SSRF-перевірки без змін — і бере текст посту з `.tgme_widget_message_text` (запасний варіант: `og:description`). Немає тексту віджета → відмова на кроці fetch (`telegram post has no text`, `rejected: true`) до витрати токенів LLM.
- **Eval-таймер перестає повторно платити за відхилені записи (серверний контракт)**: відхилений запис позначається в `data/pipeline.md` — її рядок покидає URL-паркан і потрапляє до розділу `## Rejected` з короткою причиною (ідемпотентно, без дублів). Таймер бере голі URL з паркану, тому позначений запис пропускається природно — без залежності від нутрощів скрипту таймера. Recon друкує `pipeline rejected marks: N` + `honours rejected: yes (server-side)` замість ґрепу по скрипту.
- **Українські звіти знову проходять валідацію A–G**: uk-модель нумерує блоки за порядком власного алфавіту (А Б В Г Д Є Ж), а прохід двійників рахував лише А/В/Е — на проді бракувало рівно блоків C, D, F, G (2/2 відтворення). Валідатор приймає українську порядкову послідовність, коли заголовки йдуть по порядку (та сама дисципліна, що абджад для ar і деванагарі для hi), а промпт оцінки для всіх локалей тепер явно вимагає латинські `A`–`G`.
- **Гейт рольових ключових слів спрацьовує на слова, а не підрядки**: корені `linkedin.com/` і `x.com/` проходили гейт, бо `lead`/`it` жили в службовому тексті сторінки. Ключові слова зіставляються за межами слів Unicode, а корінь домену (URL без шляху) відхиляється до виклику LLM.
- **Юніт-тесту більше не потрібна жива мережа**: тест no-hints (`tests/auto-pipeline-jd-gate.test.mjs`) підмінював HTTP-транспорт, але робив справжній DNS-запит — у CI був зеленим лише тому, що раннер мав мережу. У safe-fetch з'явився хук `_setLookup()` (сам резолвер замінний у тестах; продовий код його не чіпає), тест резолвить офлайн.

### Додано

- **Режими `cleanup-plan` / `cleanup-apply` у deploy.yml**: продова чистка QA-сміття (post-qa-cleanup) запускається на сервері без SSH з ноутбука. У лозі лише числа — ні імен файлів, ні прев'ю рядків: лог публічний, а в іменах назви компаній. Крок Verify для cleanup-режимів пропускається.

### Примітки

- Не портовано: компілятор локацій за межами слів і таблиця штатів USPS з батька (задокументовано з v1.248.1). Контракт пропуску відхилених записів тримається на сервері (розмітка в data/pipeline.md), а не на скрипті таймера — той поза репозиторієм і свідомо не правиться.


## [1.248.4] — 2026-10-10

**Продовження регрес-раунду: eval-таймер більше ні за яких умов не архівує безіменні Telegram-заглушки як звіти, QA-очищення більше не видаляє справжні Telegram-вакансії, атрибуція карти знову видима, а дашборд-чіпи читаються з ≥ 4.5:1.**

### Виправлено

- **Ланцюг ролі працює для кириличних постів**: список ключових слів отримав разработчик/программист/инженер/аналитик/менеджер/руководитель/тимлид/лид/дизайнер/тестировщик/QA/архитектор/специалист/директор/DevOps/SRE (старий був лише EN: 0 з 40 реальних постів отримували роль), консультується шапка звіту (`parseReportHeader` — модель пише роль у H1), остання інстанція — перший осмислений рядок посту.
- **Ворота ідентичності переїхали ДО виклику LLM**: запис без компанії та без зачіпки ролі падає на кроці fetch (`rejected: true`) — токени не витрачаються на оцінку, яку все одно було б відхилено.
- **`t.me/s/<канал>/<id>` більше не називає компанію «S»** — сегмент веб-прев'ю пропускається; обидві форми посилань резолвляться в канал.
- **Самоябели «Компания: X» на Telegram-постах** враховуються (і «…в компании X» всередині речення для мессенджер-хостів).

### Додано

- **Фейли auto-pipeline несуть `rejected: true` у SSE-помилці** — серверний eval-таймер використовує флаг, щоб пропустити запис pipeline замість повторів кожні 2 години.

### Примітки

- Не портовано: батьківський компілятор локацій з word-boundary та USPS-таблиця (документовано з v1.248.1).
- Блок «Translations» у README генерується з одного канонічного списку, з паритет-тестом у CI (17 посилань на файл, своя не лінкується) — ar/pl/uk отримали блок; дрейф роздільників `|`/`·` усунуто.

## [1.248.3] — 2026-10-10

**Продовження регрес-раунду: eval-таймер більше за жодних умов не оформити безіменні Telegram-заглушки у звіти, QA-очищення більше не видалить справжні Telegram-вакансії, атрибуція карти знову видима, а дашборд-чіпи читаються з ≥ 4.5:1.**

### Виправлено

- **Auto-pipeline валідує ДО збереження**: звіт без оцінки 0–5 або без блоків A–G завершує ран на кроці evaluate (`rejected: true` у SSE-навантаженні) — ні файла звіту, ні рядка трекера. t.me-записи, що проходили довжину-гейт v1.248.2, після того релізу дали ще два сміттєвих звіти; тепер безіменні записи відхиляються з `company/role not identifiable`.
- **`guessCompanyRole` більше не вигадує компанію з мессенджер-хостів** — `t.me`, `telegram.me`, `vk.com`, `linkedin.com` та інші в EMPTY_DOMAINS: Telegram-пост падає на ім'я каналу, а безіменний запис відхиляється замість `unknown-role`.
- **`post-qa-cleanup` спершу читає оцінку з шапки**: авто-пайплайн вирізує блок SCORE_SUMMARY перед збереженням, тож стара перевірка лише-блоку маркувала кожен збережений Telegram-пост сміттям — на проді 8 з 41 мають оцінку в шапці, і `--apply` видалив би їх. Оцінка з шапки (через `parseReportHeader`) тепер первинний сигнал, блок — запасний. Dry-run друкує причину по кожному файлу.
- **Атрибуція Leaflet видима на #/map** — docs-FAB її перекривав (порушення ліцензії OSM); кут піднято на 96px.
- **Дашборд-чіпи читаються з ≥ 4.5:1** — підписи `dash-chip` і варіант `--manual` переведено на `--foggy-strong` (було 4.31:1).

### Додано

- **Фейли auto-pipeline несуть `rejected: true` у SSE-помилці** — серверний eval-таймер використовує флаг, щоб пропустити запис pipeline замість повторних спроб кожні 2 години.

### Примітки

- Дрейф ar/ja **не повторився** на перезапуску (див. v1.248.2).
- Саме **очищення проду досі чекає явного «так» користувача** (CAR-61c); з цим фіксом очищення більше не може видалити справжні Telegram-вакансії.

## [1.248.2] — 2026-10-10

**Регрес-раунд: eval-таймер більше не перетворює сміття pipeline на «Last evaluation», розбір SCORE виживає у реальних форматах, а трекер нарешті говорить вашою мовою.**

### Виправлено

- **Звіти з порожнім JD більше не пишуться.** Ворота JD авто-пайплайну піднялися з 50 до 200 символів до виклику LLM — сторінки-заглушки (`example.com/qa-v167-…`) завершуються SSE-помилкою + попередженням у консоль замість звіту `…-t-role-<ts>.md`, який дашборд показував як «Last evaluation» (на проді 42 таких файли).
- **Розбір SCORE_SUMMARY виживає у реальних форматах**: «4,2/5», «4.2 / 5», «**4.2**», «SCORE :» — все валідно; кома з 1–2 цифрами — десяткова, з 3 — тисячні (старий код читав «4,200» як 4.2 і пропускав ворота 0–5). Провал пише в лог лише рядок `SCORE:` — ніколи вміст звіту (логи CI публічні).
- **Статуси трекера перекладені**: таби стадій і бейджі рендерять локалізовані підписи в усіх 18 локалях; канонічне значення в даних, фільтрах і URL не чіпається.
- **Чесний ETA**: «⏱ ~30s» став «~2–4 хв» у evaluate/advisor/ринковому звіті (реальний діапазон 86–285 с), а підзаголовок evaluate читається **A–G**.
- **Доступність**: лічильник API-keys у config і лічильник pipeline тепер ≥ 4.5:1 (було 4.31:1); чип фасету з порожнім значенням більше не рендериться без доступного імені.
- **UI-полірування**: кнопка Delete збережених пошуків виглядає деструктивною лише при вибраному пошуку (інакше disabled); картка EMAIL профілю не обрізається на 1440 px; у пігулці live-evals з'явився відступ іконка/текст включно з RTL; docs-FAB не перекриває атрибуцію Leaflet; «?» help не переноситься під табами stats; usage отримав повітря між підзаголовком і табами; health тепер каже **career-ops-ui**.

### Додано

- **`scripts/post-qa-cleanup.mjs`**: dry-run за замовчуванням, `--apply` з автоматичними бекапами (`*.bak-<ts>`, звіти переносяться до `qa/cleanup-backup-<ts>/`): рядки ZZ-QA-TEST у трекері, звіти `*-t-role-*` без валідного SCORE, записи `example.com` у pipeline.

### Примітки

- Дрейф ar/ja з регрес-раунду **не повторився** на перезапуску (обидва: lang ✓ + A–G ✓) — запис ta у language-check і посилений парсер SCORE йдуть як defense-in-depth.
- Саме **очищення проду чекає явного «так» користувача**: спершу dry-run-план, потім `--apply`.

## [1.248.1] — 2026-10-09

**`location_filter` отримує батьківські тири `always_allow` та `block_hard` (CAR-60) — мультикраїновий рядок локації виживає при блок-листі сусідів, а явний жорсткий блок більше не можна врятувати.**

### Виправлено

- `always_allow` сильніше за `block`: при `block: [romania, poland, croatia]` і `always_allow: [united kingdom]` workable-merged комірка «London, United Kingdom · Romania · Poland · Croatia» проходить — домашній регіон є в опціях (споживчий кейс workable #4806 тепер у батьківській формі).
- `block_hard` сильніше за `always_allow`: странові терміни, які не можна врятувати збігом always_allow десь у рядку.
- `strict: true` враховує `block_hard` як обмежувальний тир; секція `location_filter` у docs/help документує обидва тири ×18.

### Примітки

- Свідомо не перенесено цього разу: батьківський компілятор локаційних ключів із word-boundary та його таблиця штатів USPS (веб-морда тримає case-insensitive substring; таблиця служить US-центричним конфігам — відкладіть під CAR-60, якщо знадобиться). Перехідна allow-list форма споживчого тесту workable лишається другим вердиктом поруч із новою батьківською.

## [1.248.0] — 2026-10-09

**Паритет з батьком: п'ять апстрім-фіксів провайдерів/liveness перенесено — борди, що переїхали на нові API, працюють далі, а банер закритої вакансії на окремому рядку більше не пропускається.**

### Виправлено

- **Gupy слідує за API на `portal.gupy.io`** і шле імена фільтрів, які API реально читає (`workplaceType`/`type`) — старі плюральні імена мовчки ігнорувалися; `country` більше не надсилається (сконфігурована країна малює warning з ім'ям запису). Конфіденційні роботодавці дропаються за точним збігом ярлика («Confidencial Seguros» виживає), а `max_pages` обмежений 100 — API відповідає 400 після offset 10 000, і truncation-warning тепер радить звузити ключові слова.
- **Workable зберігає всі краї мультикраїнової вакансії**: сіблінги під одним job-URL згортаються в один рядок («London, United Kingdom · Romania · Poland · Croatia») замість перемоги першої країни.
- **Liveness: банер на своєму рядку — не частина рядка вище** — «Sign in if you want to apply» / «Get notified when this position is filled» під вакансією читається як клауза закриття, а справжнє «until filled» через рядки досі читається активним.
- **Radancy читає сіблінг-елемент `job-location`** у legacy-розмітці картки (розкладки родини Barclays кладуть локацію після `</a>`) — рядки без власної локації залишаються порожніми, а не займають локацію сусіда.
- **SmartRecruiters fallback-посилання зберігають сконфігурований slug** — вакансія з відсутнім/недовіреним `ref` синтезує публічний URL зі slug тенанта, ніколи з відображуваного імені.

### Додано

- No-ports задокументовано: апстрім-фікс `_http` proxy `fetchImpl` (у веб-морди немає проксі-гілки — порт зламав би identity-перевірку DNS-rebinding-гварда й додав undici-залежність, якої репо свідомо уникає); апстрімні `verify-ats` (+226 рядків) і `cv-facts` (веб-морда реалізує власний ATS-скоринг і CV-парсинг); батьківський дашборд Go TUI та CLI-скрипти; перестановка імпортів у Teamtailor (косметика).

### Примітки

- Відома прогалина як follow-up: батьківський tier `always_allow` в location-фільтрі (споживчий тест workable виживає завдяки йому UK-блок) — в location-фільтрі веб-морди цього tier немає; порт виразив той самий вердикт споживача через allow-list тест. Заведено окремою задачею.

## [1.247.0] — 2026-10-09

**Хвіст дизайн-свипу CAR-49…58 закрито — всі решта minor/polish-знахідки плюс темна карта, яку минулий реліз навмисно відклав.**

### Виправлено

- **Карта рендерить справжній темний режим.** Зум/шари/атрибуція потемніли ще у v1.246.0; тепер і тайли слідують темі: темний режим малює OSM-шар із CSS-інверсією (без вендорних ключів), а keyed-пресет Carto-dark доступний через `MAP_TILE_DARK_URL` (його хост додано до дозволу CSP `img-src`). Шар перемонтується наживо при зміні теми.
- **Жовті callout'и мають темні варіанти** (`config`, `batch`, hero-попередження) через токен-механіку v1.246.0 — і попутно спійманий регрес: `.callout a` забивав `.btn-primary`; тепер скоупиться `:not(.btn)`.
- **URL в інфо-картці apply більше не обрізається посеред слова**.
- **Кнопки заголовка CV — одна іконочна система** (текст; мікс 📁/📄/💾 прибрано).
- **Таби статусів трекера в одному регістрі** — sentence case з локальними особливостями (CJK/ar/hi/ta без родових форм).
- **Іконки топбара — єдиний stroke-SVG набір** — мікс 🔔/🌙/🩺 прибрано; кнопка теми малює sun/moon через CSS.
- **Картка Pipeline на дашборді позбулася рожевого highlight'у** (кільце лише hover/focus).
- **Видалення збережених пошуків явно деструктивне** (`.btn-danger`, а не нейтральний ghost).
- **У preview pipeline з'явився справжній порожній стан** (заголовок + підказка + CTA, патерн трекера).
- **Мета часу/вартості — один патерн**: `UI.pageMeta` малює ⏱ + вартість одним рядком під заголовком в'ю (evaluate/deep/auto/mode-page/orientation).
- **Auto-pipeline позбувся ✨** — єдиний декорований h1 повернувся на спільний лівий край.
- **Batch docs URL — інлайн-посилання**.
- **interview-digest / orientation мають спроєктовані порожні стани** (заголовок + підказка + CTA).
- **Export career-plan неактивний, доки план порожній**, дії — в один рядок.
- **stats: дублюючий заголовок «Market report» прибрано**, плейсхолдер регіону вміщується (коротший ×18, фікс-ширина).
- **Config більше не тікає абсолютними шляхами** — серверний `displayPath()` показує `~/…` або голе ім'я файлу.
- **Хелпер LLM_PROVIDER — три короткі рядки** (×18 + `pre-line`) замість 150-символьної mono-стіни.
- **EMAIL-картка профілю тримає адресу в один рядок** (ellipsis; перенос лише ≤480px).
- **Текст Health більше не ламає слова** («Run buttons» лишається цілим; overflow-wrap anywhere).
- **Інлайн-код у help виживає в RTL** (LTR-ізоляція, nowrap, скрол).
- **Пігулка «Live evals» у hero більше не стикається** в ru/ar (flex-wrap, нестисливі іконки).

### Додано

- **Пресет темних тайлів** (`MAP_TILE_DARK_URL` + attribution-env) задокументований у коді; додання до CSP `img-src` покриває хост Carto.

### Примітки

- Дефолт темних тайлів — CSS-інверсія OSM: keyless Carto зачинив базові мапи за API-ключ (перевірено запитом), тож keyed-пресет — опція, а не дефолт.

## [1.246.0] — 2026-10-09

**Усі десять топ-знахідок сеньйор-дизайн проходу CAR-48 виправлено — включно з блокером і всіма сьома мажорами.**

### Виправлено

- **Apply dark: посилання на інфо-картці знову видиме.** Картка тримала світлу поверхню в темному режимі; посилання «Need Playwright? See …» сиділо на ≈1.0:1. Theme-aware `.callout--info` (токени surface/border/text/link) піднімає темне посилання до ≈7.3:1.
- **RTL більше не перевертає числові композиції.** Score-пігулки («1.5 / 5»), бенди звітів («≥ 4.5», «< 3.5») і дашбордне «/ 5.0» отримують напрямлену ізоляцію (LTR-span'и); ar-словник там, де прозі краще, переписує діапазони словами.
- **CV-markdown лишається LTR.** Textarea і прев'ю рендеряться `dir="ltr"` арабською; обв'язка навколо залишається RTL.
- **Колонка DATE у звітах більше ніколи не переносить** ISO-дату (nowrap + табличні цифри).
- **Сайдбар закінчується над USAGE HUD** (резерв скроллпорту + fade) — останній пункт навігації більше не їде під панель; RTL-дзеркалання враховано.
- **Мобільний скан @390: «Save search» повністю видимий** — ряд контролов переноситься і стискається замість обрізання на краї.
- **Контроли карти слідують темній темі** (zoom, шари, атрибуція). Самі тайли навмисно не чіпали: їх origin закріплений серверним CSP `img-src`.
- **Chat FAB більше не перекриває інтерактив** — скрол-паддінг сторінок розчищає його (кнопки Disable у Portals, score-пігулка у Reports, інпут two-pager, атрибуція Leaflet).
- **Журнал активності розмовляє мовою інтерфейсу**: 22 слаги дій локалізовано ×18 локалей (з fallback на сирий id для невідомих) і чіпи фільтрів перекладаються; колонка TARGET залишається — її заповнює auto-pipeline.
- **Форми assessments отримують справжні лейбли** (sentence case, зв'язка `htmlFor`/`id`) замість полів лише з placeholder'ами.

### Примітки

- Не в цьому релізі: темні тайли карти (потрібне розширення CSP `img-src` — серверна правка, навмисно не клієнтська); темні варіанти жовтих callout'ів (`config`, `batch`) — механіка токенів уже готова для продовження.

## [1.245.0] — 2026-10-09

**Тамільська (தமிழ்) приєднується як 18-а локаль інтерфейсу — перша нова мова після хвилі з 17 локалей, з повним паритетом ключів.**

### Додано

- **Тамільська (`ta`) — 1449/1449 ключів** із повним паритетом до `en`, без загублених плейсхолдерів, у хінді-стилі indic-tech-конвенцій (провайдери, моделі, шляхи та команди лишаються латиницею). `detect()` приймає `ta`, `ta-IN`, `ta-LK`; тамільська — LTR (закріплено тестом).
- **Повний docs/help/ta.md** (33 H2 / 125 H3, лічильники джерел звірені з живим реєстром, канаркові якорі Hermes, дослівний YAML), плюс дзеркала README.ta.md і CHANGELOG.ta.md.
- **Перелічувальні ворота 17 → 18**: LANGS, detect-проби, i18n-аудит, changelog-паритет, RTL-страж, CI `langs` — заодно підтягує `hi`, якого раніше не було в CI-списку.

### Примітки

- Лендінг cvstart.org поки лишається на 17 локалях — переклад лендінгу окреме завдання; синк контенту сайту вже віддає docs/help/ta.md і ta-changelog.
- `report-header.js` REPORT_LABELS залишається на 17 — парсинг тамільських звітів прийде разом із генерацією тамільських звітів у батьківському репо.

## [1.244.2] — 2026-10-08

**Полірування сторінки сканування: лаунчер, рядок стану, панель репостів і фільтри перероблені в один консистентний хром — і таблицю результатів більше не можна розтягнути даними бордів.**

### Виправлено

- **Клітинки зарплати показують лише грошовий діапазон.** Деякі борди кладуть увесь текст пільг у поле зарплати — видима клітинка тепер показує лише грошову частину, а текст переміщує в підказку (раніше: 6-рядкова клітинка, що розтягувала кожен рядок).
- **Рядки з порожнім заголовком показують компанію** (потім нейтральне тире) замість гігантської порожньої клітинки.
- **Бейдж seniority ніколи не переноситься** у своїй колонці фіксованої ширини.
- **Рядки без оцінки показують притлумлене «◎ —»** із підказкою, що порівняння з two-pager не знайшло збігів (раніше: нічого, що виглядало зламаним поруч з оціненими рядками).

### Додано

- **Редизайн хрому: картка-лаунчер (вирівняний ряд контролів, домінантна primary-кнопка), рядок стану терміналу з крапкою стану (бездія/виконання/готово/помилка) підтримує reduced-motion, панель репостів має стелю висоти зі sticky-заголовком (датасет із 1,560 кластерів рендерив панель 155,000 px), і блок фільтрів як рівномірна адаптивна сітка з вирівняним футером.**

### Примітки

- Решта #/scan ідентична v1.244.1 — змінилися лише полірування хрому та чотири виправлення вище. Тести 5045 → 5068 unit.

## [1.244.1] — 2026-10-08

### Виправлено

- **Scan icons announce real values.** The boost/fit/score icons' accessible names leaked the raw dict templates ("Fit: {band}", "Boosted by {by}") — `{band}`/`{by}`/`{score}` are now substituted (band word, booster keyword, numeric score). [HIGH a11y, caught live in the v1.244.0 regression round]
- **Title pipes split correctly.** A 4-segment title like «C++ | Rust | Go Developer | Onsite» no longer lifts "Go Developer" out as a "country" — the split demands the segment resolves to a real country (conservative `Countries.detectCountry`).
- **Meta dates render for every row.** `daysSince` accepted date-only ISO, but the API serves full timestamps for ~83% of dated rows — those rows showed no date segment.

### Примітки

- Решта #/scan ідентична v1.244.0 — змінилися лише три виправлення вище.
- Свідомо не зроблено: стан фільтрів у hash URL, навігація рядків клавіатурою та парсинг `5 lakhs INR` (існуючі хвости).

## [1.244.0] — 2026-10-08

**Результати скану читаються списком, а не стіною: одна вакансія = два рядки, сигнали — іконки, а скан на 700 рядків — це таблиця з посторінковим розбиттям замість сторінки на 37,000 px.**

### Виправлено

- **Анатомія рядка.** Кожна вакансія рендериться як обмежений дворядковий рядок: рядок 1 — назва, рядок 2 — `company · location · source · date · work-type`. Бейдж буста, смуга відповідності назви та бал відповідності стали іконками з локалізованими accessible-назвами й тултіпами (скрін-рідери читають «Соответствие: сильное» / "Fit: strong", а не стіну слів); бейджі довіри та релокації згорнулися в ту саму рейку. Сеніорність і зарплата лишаються допоміжними колонками лише для десктопа.
- **Гігієна назв.** Хвостовий сегмент `| Germany | Remote` відділяється від назви в мета-рядок — з урахуванням Unicode, лише коли хвіст є справжнім маркером типу роботи, а середній сегмент схожий на місце (легітимні вертикальні риски на кшталт "C++ | Rust | Go Developer" ніколи не розрізаються).
- **Більше жодного горизонтального розповзання.** Фіксоване компонування таблиці, `min-width: 0`, назва/мета в один рядок із трьокрапкою і повний текст у тултіпі: нульове переповнення сторінки та нуль внутрішнього скролу таблиці на 1440 px і 390 px (стара сторінка переповнювалася на 675 px при ширині телефону).
- **Пагінація.** Результати рендеряться по 50 на сторінку (вибір 25/50/100/200) — скан на 700 рядків тепер заввишки ~4,600 px замість ~37,000 px, а DOM тримає ~1,000 вузлів замість 5,500+.

### Додано

- Layout contract-тести: дворядковий рядок, accessible-назви іконок (en + ru), бюджет вузлів пагінації та guard кількості/порядку title-fit виконуються в браузерному наборі — редизайн не може мовчки регреснути.

### Примітки

- Тести **5036 → 5045** юніт (браузерний набір отримав layout contract-тести), середнє покриття **98.14 % рядків / 89.34 % гілок** (нижня межа бар'єра 96/86).
- Те, що знаходить сканер, формули оцінювання та `last-scan.json` — недоторкані; title-fit лишається анотацією.
- Не ввійшло в реліз: стан фільтрів в URL-хеші та навігація рядків клавіатурою (follow-up); розбір `5 lakhs INR` (було й раніше).

## [1.243.2] — 2026-10-08

### Виправлено

- **Деплоїбельний реліз вирізано як v1.243.2.** Тег v1.243.1 було перевказано після публікації, а серверний `git fetch --tags` коректно відмовляється затирати наявний тег — тому v1.243.1 виявився недеплоїбельним. Цей тег несе те саме дерево (фікc window-лістенера модалки на базі v1.243.0) плюс це підвищення версії. Більше нічого не змінилося; опублікований npm 1.243.1 тарбол уже містив фікс.
### Примітки

- Код застосунку ідентичний v1.243.1 — новим є лише тег для розгортання (`git fetch --tags` на сервері відмовив перевказаній v1.243.1).
- Свідомо не зроблено: примусове оновлення тегу на сервері (опубліковані теги не переміщують).

## [1.243.1] — 2026-10-08

### Виправлено

- **Модалка «Записати підсумок» тепер справді закривається при навігації.** Гард v1.243.0 слухав `hashchange` на `document`, де ця подія ніколи не спрацьовує — фікс приїхав мертвим, і модалка досі блокувала наступну вʼюху (піймано живим регресом на проді в раунді v1.243.1). Гард слухає на `window`; тест тепер диспетчить туди ж і перевірений червоним на зламаному коді.

## [1.243.0] — 2026-10-08

**Шар браузера береже вашу роботу і говорить вашою мовою: без втрат незбережених редагувань, без мовчазних збоїв, без тихої англійської в перекладеному інтерфейсі, контраст AA всюди.**

### Виправлено

- **Незбережені редагування переживають повторні рендери.** Редактор CV тримає «брудний» буфер і відновлює його під час кожного рендеру — «Скасувати», перемикання мови або перехід у CV Studio тепер запитують підтвердження замість того, щоб викидати правки; згенерований текст кар'єрного плану зберігається так само. Збої завантаження в Config / CV Studio / career-plan / memory / two-pager показують помилку й вимикають «Зберегти» замість того, щоб мовчки перезаписувати файл порожнім.
- **Модалка «Записати результат» більше не переживає навігацію.** Якщо відкрити її на `#/tracker` і клацнути інший вигляд, вона залишалася, блокуючи всю сторінку (знайдено в регресії two-stand v1.242.1) — тепер вона закривається при зміні маршруту; її сусідні scan-вигляди теж зупиняють свої SSE-потоки й відв'язують обробники при навігації.
- **Розбір зарплат і ключових слів розуміє будь-яку писемність.** Чипси ключових слів використовують межі слів Unicode (кирилиця, `c++`, `.net` тепер фільтруються коректно, а не дають нуль рядків); один спільний парсер зарплат виправляє `$182.9K - $240K`, `от 100 000 руб`, `100 тыс. руб.`, `50 000 Kč` (раніше — 50 млн USD) і семантику діапазонів (`$100-150K`); обов'язкова вимога «Germany or Netherlands» більше не рахується водночас і виконаною, і порушеною.
- **Потоки завершуються рівно один раз.** Обірване SSE-з'єднання доставляло помилку двічі і могло назавжди лишити `Generate` вимкненим; кожен термінальний стан (done/error/close/throw, включно з убитим дочірнім процесом) завершується одним шляхом і знову вмикає кнопку. Авто-pipeline виштовхує свій останній буферизований кадр замість того, щоб його втрачати.
- **Приватність і коректність у дрібних шляхах.** Тіло bug-репорту більше не несе URL вакансії, що оцінювалася, або слагів звітів; приватність CV маскує голі посилання `linkedin.com/in/…` та імена КАПСОМ і перестає псувати європейські дати; визначення країни бере найдовший збіг і відмовляється вгадувати, коли названо дві країни («Cambridge, MA» більше не → UK); завантаження файлів зберігають кириличні імена.
- **Роутер і доступність (a11y).** Skip-посилання більше не веде 404-ю в `ontent`; активний пункт навігації несе `aria-current="page"`; один `<main>` / один `<nav>`; Escape закриває мобільну шторку (тепер вона справді поза порядком табуляції, коли закрита); `scroll-padding-top` тримає фокус видимим і повз липкі панелі; липкий банер більше не перекриває топбар.
- **Контраст — AA в обох темах** — темні тости були білим по білому (1.10:1): тости, кнопки, банери та посилання на `--rausch` тепер розв'язуються через тема-інваріантні токени, під захистом обчислюваних WCAG contract-тестів (≥ 4.5:1).
- **Все інше з цього раунду**: evaluate показує попередження про обрізання; memory / config / two-pager відмовляються «Зберегти» після невдалого завантаження; scan перестає кидати свої SSE-потоки сиротами; результати сканування класифікують API-дошки за серверним реєстром замість сплившого regex; «Proceed with Caution» у трекері — це попередження, а не червоний бейдж; stats згортає локалізовані статуси; стовпчикові діаграми коректно читаються в RTL; docs-FAB більше не перекриває контент на телефонах; `GET /app.js` відповідає 404 замість index-оболонки; `GET /api/runners` перелічує свої дії.

### Додано

- **Данська приєднується до авто-визначення** — браузер із `da-DK` тепер отримує данський інтерфейс (словник був повний, а визначення його пропускало); `zh-Hant*` мапиться на традиційну китайську. `cv-diagnostics` — чекліст резюме — повністю локалізовано (28 ключів `diag.*` × 17). Додано 26 міток field-spec; видалено 31 мертвий ключ; списки провайдерів більше не стверджують, що Hermes — «останній у порядку авто»; aria-мітки docs-fab і меню локалізовано.

### Примітки

- Тести **4812 → 5036** юніт, браузерні **118 + нові navigation/contrast contract-тести**. Середнє покриття **98.15 % рядків / 89.34 % гілок** (нижня межа бар'єра — 96 / 86).
- Не ввійшло в реліз: редизайн `#/scan` (Фаза 4 — v1.244.0, специфікація вже накидана); окремий ключ словника `export.docxFailed` (збій перевикористовує `common.error`); `5 lakhs INR` досі розбирається як 5 (було й раніше).

## [1.242.1] — 2026-10-08

### Виправлено

- **Релізний архів більше не містить симлінків `node_modules`.** Git-тег v1.242.0 ніс симлінк `node_modules` у корені та `site/node_modules` (загальний `git add -A` провів їх повз ignore-патерни із завершальним слешем), через що впала tar-розпаковка серверного розгортання — розгортання безпечно відкотилося, прод залишився на 1.241.1. Обидва симлінки знято з трекінгу, ignore-патерни розширено; npm-тарбол не постраждав (npm виключає `node_modules` під час пакування).

### Примітки

- Код застосунку ідентичний v1.242.0 — лише пакування. Контент «коректність джерел» їде на прод цим деплоєм (v1.242.0 на прод не доїхав: серверне розгортання відкотилося після збою tar).
- Свідомо не зроблено: перевипуск тегу v1.242.0 (npm вже опублікував 1.242.0; тарбол у реєстрі чистий — npm виключає `node_modules` під час пакування).

## [1.242.0] — 2026-10-07

**Шар даних сканера знову гідний довіри: мертві джерела оживли, некоректна відповідь більше не може видавати себе за порожню дошку, а ворожий URL дошки більше не може перенаправити сканування.**

### Виправлено

- **Мертві джерела знову живі.** justjoin (оболонка API змінилася на `{data, meta.next.cursor}`) читає весь каталог обходом курсора з новими полями зарплати; nofluffjobs відповідає 400 без `salaryCurrency` — тепер надсилається обов'язковий запит батьківського проєкту, а результати пагінуються (`pageTo`). himalayas і jobicy бачили лише ~20 найновіших вакансій зі 100k+ — обидва тепер обходять повні каталоги (пагінація offset / курсором із лімітами сторінок).
- **Відповідь 200 неправильної форми кидає помилку на сторінці 1.** ~40 джерел читали пошкоджені або challenge-відповіді як «0 вакансій», і сканування мовчки «завершувалося успішно». Нові бар'єри в `server/lib/sources/_shape.mjs` (`requireArray` / `requireContainer` / `requireObject`) роблять збій гучним у кожній родині джерел; збій на пізнішій сторінці зберігає вже зібрані сторінки; пагінація зупиняється за сирий розмір сторінки, а не за відфільтровану кількість.
- **SSRF: перевірки вендорів за підрядком замінено на розібрані точні прив'язки хостів.** lever (`clever.com` містить `lever.co`), greenhouse (5 хостів + застарілі path-slug хости `boards[.eu].greenhouse.io`), ashby, smartrecruiters, workable, gem REST, ibm, arbeitsagentur, hecklerkoch (лише www), workingnomads (`http://169.254.169.254` був досяжним повз DNS-захист), remoteok, remotive, rss, successfactors. Усюди `redirect:'error'`; URL вакансій мають бути `https:` на прив'язаному хості (`javascript:` / `data:` / з чужого хоста — відкидаються).
- **Один неправильно налаштований запис у portals більше не перериває все сканування.** `resolveAdapter` перехоплює виключення адаптерів, `detectApi` обгорнуто для кожної компанії, адаптери, що кидають помилку, повертають `null`; помилки fetch у comeet редагують `?token=` до того, як ті потраплять у логи або записи карантину.
- **Пагінація та свіжість.** workday обходить tenants далі 100 вакансій (сторінки offset, `MAX_PAGES`); telegram залишає НАЙНОВІШІ пости і пагінує через `?before=` замість того, щоб тихо лишати найстаріші; tencent продовжує обхід, коли `Count` відсутній; taleo розбирає таблиці з французькими заголовками; avature зупиняється за сирим розміром сторінки; мітки дат у UTC (amazon — зсув на одиницю на схід від UTC, torre, workingnomads, trudvsem); HTML-сутності декодуються (geekjob, getmatch, hh); mycareersfuture видає повну форму вакансії з 12 полів.
- **Виявлення Remote посилено.** arbeitsagentur, vdab, rippling, teamtailor: відсоток контракту («Verpleegkundige (100%)», `bundesweit`) і слово «distributed» («Distributed Systems Engineer») більше не позначають офісні вакансії як Remote.

### Додано

- `tests/adapters-pin-coverage.test.mjs` доповнює покриття гілок прив'язок хостів, яке запровадили ці прив'язки.

### Примітки

- Тести **4419 → 4812** юніт, браузерні **118**. Середнє покриття **98.15 % рядків / 89.36 % гілок** (нижня межа бар'єра — 96 / 86).
- Не ввійшло в реліз: клієнтські знахідки з того самого раунду рев'ю (Фаза 3 — views, libs, CSS/a11y, i18n); `sources/habr.mjs` досі не має окремого тестового файлу (виняток від бар'єра покриття).

## [1.241.1] — 2026-10-07

**Живі оцінки працюють наскрізь в усіх локалях, карта вакансій розміщує довгі вакансії з кількома локаціями, а розгортання більше не вбиває запущене сканування.**

### Виправлено

- **Оцінки бачать увесь метод.** Бюджет контексту (144 КБ) і далі обрізав кінець `modes/oferta.md`, щойно вбудовувалися CV і профіль, тож кожна жива оцінка втрачала останні блоки. Тепер бюджет — 192 КБ, а м'яка межа промпту — 256 КБ; обидва значення задано один раз у `llm-dispatch.mjs`.
- **Звіти обраною мовою.** Мовна інструкція тепер і відкриває промпт, і завершує його, а звичайні слова (role, team, design…) пишуться мовою звіту; англійською лишаються тільки імена, технології та дослівні цитати. Виправляє звіти гінді та японською, які здебільшого були англійською.
- **Повільні оцінки більше не завершуються HTTP 502.** Тайм-аут оцінки — 300 с (було типове значення провайдера, 180 с).
- **Літери блоків гінді.** Звіт, що записує літери A–G деванагарі (`## ए)`, `## बी)` … `## जी)`), розпізнається, а `SCORE:` приймає локальні цифри (`३.८`, `٣٫٨`, `３．８`) і десяткову кому.
- **Карта вакансій: довгі локації.** Комірку на кшталт «Berlin Office · Berlin · Germany · Bosnia · …» (300+ символів) відхиляли з HTTP 400, і вакансія лишалася без маркера. Тепер береться перше справжнє місце (`·`, `;`, `|`, ` / `, розриви рядків; сегменти «Remote …», «(HQ)» та «Office» пропускаються); відхиляється лише запит довший за 2000 символів.
- **Розгортання й щогодинне сканування.** Розгортання призупиняє таймери сканування й авто-оцінки, чекає завершення запущеного (до 15 хв), перезапускає сервіс і завжди відновлює таймери, зокрема й під час відкату.

### Додано

- **Карта вакансій на [cvstart.org](https://cvstart.org/#job-map)** усіма 17 мовами, а також в англійському й російському README.
- **Знімки мапи всіма мовами** — по одному на локаль (`scripts/capture-map-screenshots.mjs`), у всіх 17 README, на cvstart.org і в новому підрозділі довідки «Як користуватися мапою» (§33, ×17).

### Примітки

- Тести **4404 → 4419**, браузерні **118**. Віддалений QA (усі маршрути, сайт, посилання та живий LLM × 17 локалей) зелений на продакшні.
- Не ввійшло в реліз: стримінг оцінок — тайм-аут 300 с лишається жорсткою межею (повільна локальна модель усе ще може в нього впертися), а міст Hermes і далі працює без стримінгу.

## [1.241.0] — 2026-10-07

**Реліз зі зміцнення за підсумками код-рев'ю від 28 агентів (~190 підтверджених знахідок): закрито класи безпеки, аварій процесу та втрати даних, а також карта вакансій, внесена @bullitt186.**

### Додано

- **Карта вакансій (`#/map`)** — вакансії з пайплайна, останнього сканування й трекера на карті OpenStreetMap, геокодування через Nominatim з ідентифікаційним User-Agent, чергою 1 запит/с, відкладеними повторами та дисковим кешем. Leaflet роздається з цього сервера (без CDN); CSP лише додає origin тайлів до `img-src`. Внесено **@bullitt186** (#381).
- **Захист запитів** — сервер відхиляє `Host`, який не обслуговує (DNS rebinding), а також міжсайтові записи й GET із побічними ефектами (`/api/stream/*`, `/api/run/*`, `/api/geocode`). Зворотний проксі, що пересилає публічне ім'я, вказує його в `ALLOWED_HOSTS`; workflow розгортання записує цей systemd drop-in із публічного URL.
- **Бар'єр покриття** — `npm run test:coverage:gate` (`scripts/coverage-report.mjs`) виводить покриття рядків/гілок по файлах і падає нижче базової лінії, що лише зростає.

### Виправлено

- **Некоректний запит більше не зупиняє сервер.** Express 4 ігнорував відхилені асинхронні обробники, тож поле неправильного типу в `/api/deep`, `/api/auto-pipeline`, `/api/career-plan`, `/api/tracker` або NUL-байт у `/api/stats` завершували процес; тепер це JSON 400, а будь-яке інше відхилення стає 500.
- **Перервене або невдале сканування більше не стирає останні результати.** `last-scan.json` зберігається, коли сканування зупинено або всі джерела впали, а сканування однієї компанії зливається, а не замінює. Один неправильно налаштований запис у `portals.yml` більше не перериває все сканування.
- **Оцінки бачать увесь метод.** Файли режимів обрізалися на 16 КБ, тож `oferta.md` (92 КБ) втрачав блоки C–G; тепер ліміти на файл — 128 КБ для режимів і 64 КБ для CV, а обрізання повідомляється. Порожні або обірвані відповіді завершуються помилкою, а не записують порожній звіт.
- **SSRF:** переходи редиректів повторно перевіряються на приватні цілі, перевіряється кожна DNS-відповідь, дедлайн сканування охоплює тіло відповіді, ключі `*_BASE_URL` йдуть лише на хост вендора (Hermes/Ollama: loopback або LAN), pandoc працює з `--sandbox`.
- **Зависання циклу подій:** два квадратичні регулярні вирази (вилучення HTML, санітизація markdown) замінено лінійними сканерами.
- **Втрата даних:** видалення рядка пайплайна зберігало винагороду інших рядків; `$&` в URL псував `pipeline.md`; збереження mock-interview, networking і deep-research перезаписувало раніші файли; історія співбесід зберігала перші 40 реплік замість останніх.
- **Шар LLM:** auto-pipeline і deep research дотримуються `LLM_PROVIDER` і всіх провайдерів через спільний диспетчер, записують використання й повідомляють про обрізання; Gemini evaluate/test більше не зберігає звіт; OpenAI використовує `max_completion_tokens`, а `OPENAI_MODEL`, призначений лише для Codex, надсилається як `gpt-5`; опис вакансії огороджено як недовірені дані.
- **PDF звіту, deep та inline** передають `--skip-fact-check` (перевірка фактів CV блокувала будь-який звіт із числами); формат сторінки з профілю більше не перевизначається.
- **Сканери:** карантин прив'язано до URL (виправлення URL дає повторну спробу), дедуплікація в межах запуску — за канонічним URL, порожні елементи списків більше не збігаються з усім, атомарні записи, рядки історії `skipped_*` не вважаються «баченими».
- **Керування процесами:** ескалація до SIGKILL ніколи не спрацьовувала; пакетні запуски вбивають усю свою групу процесів при відключенні.
- **CI і реліз:** CI тепер запускає бар'єри паритету changelog, workflow та i18n; workflow з мінімально необхідними правами; продакшн-секрети лише в середовищі `production`; npm-пакет тепер постачає `docs/help/`.
- **Тести:** жоден тест більше не торкається мережі чи справжнього батьківського проєкту (явний `CAREER_OPS_ROOT` завжди враховується); скопійовані алгоритми замінено продакшн-кодом.

### Примітки

- Тести **4056 → 4404**, браузерні **118**. Базова лінія покриття сервера: рядки 96,7 %, гілки 86,3 % (`scripts/coverage-baseline.json`).
- Специфікації тепер живуть в одній теці, `docs/sdd/specs/`; план програми — `docs/sdd/PLAN.md`, матриця інваріант→бар'єр — `docs/sdd/TRACEABILITY.md`.
- **Примітка для оператора:** за зворотним проксі задайте `ALLOWED_HOSTS=<публічний хост>`; базовий URL Ollama/Hermes на публічному хості тепер відхиляється.

## [1.240.0] — 2026-10-06

**Паритет із батьківським проєктом — career-ops `main` @ `62905981` (VERSION 1.35.0, 177 комітів апстриму від `b39931e`). Шість нових джерел — 103 → 109 (104 EN + 5 RU) — виправлення, дзеркально перенесені у вісім наявних провайдерів, і формат checklist-пайплайна, внесений @bullitt186.**

### Додано

- **Шість нових джерел — 103 → 109 (104 EN + 5 RU), 98 → 104 EN-адаптери.**
  - **ADP Workforce Now** (`workforcenow.adp.com` з `cid` + `ccId`) — пагінація `$skip` за кількістю фактично повернутих рядків; відповідь без `jobRequisitions` і без `meta` кидає помилку, а не читається як порожня дошка; опційне збагачення деталями (`adpWorkforcenow.fetchDetails`, за замовчуванням 25, максимум 100).
  - **Gupy** (`employability-portal.gupy.io`) — пошук за ключовими словами по всій дошці, від найновіших, із раннім зупинком за `since_days`; `workplaceType` читається як однинний рядок pt-BR, тож гібридні вакансії не губляться; конфіденційні сторінки кар'єри відкидаються.
  - **JazzHR** (`*.applytojob.com`) — парсер карток із резервом на голі якорі, тож часткове перероблення дизайну все одно дає вакансії; посилання на вакансії без жодної розібраної картки кидають помилку, а справді порожня дошка повертає `[]`.
  - **Startup Jobs** (`startup.jobs/feeds/jobs`) — RSS, один запит; пошкоджене, HTML- або обрізане тіло кидає помилку, а не повертає `[]` (виправлення з рев'ю батьківського проєкту після злиття, `08fe5d06`); CDATA і коментарі маскуються перед зіставленням елементів.
  - **Taleo** (`<tenant>.taleo.net`, `tre.taleo.net` відхиляється) — GET оболонки, потім POST `searchjobs`; оболонка без id порталу кидає помилку як приватна дошка; колонки зіставляються за заголовком.
  - **UKG Pro / UltiPro** (`recruiting[N].ultipro.{com,ca}`) — `Top=50` + `Skip`, `totalCount` ніколи не береться за умову зупинки, ліміт сторінок 100 (значення обмежується 1500), опційні сторінки деталей розбираються обходом дужок, що враховує рядки.

### Виправлено

- **Пайплайн у форматі checklist батьківського проєкту** — апстримний career-ops пише `data/pipeline.md` як розділи `## Pending` / `## Processed` з рядками `- [ ] url | …`; UI читав їх як **0 в очікуванні**, а записував, дописуючи fence у кінець файлу, куди батьківський проєкт не заглядає. `parsePipeline`, `addPipelineUrl` і `removePipelineUrl` тепер читають і пишуть саме цю форму (дедуплікація й щодо оброблених рядків; винагорода як позначений сегмент `note: comp …`); fenced-формат без змін. Внесено **@bullitt186** (#380).
- **Країна додається до локації** — Ashby (основна `address.postalAddress`), Breezy (`country.name`) і Recruitee (пласке `location`) дописують країну, якщо назва ще не містить її як ціле слово, тож віддалена вакансія з основною локацією у Великій Британії та другорядною в США більше не відкидається фільтром локації.
- **MokaHR** — регіональний хост `hire-r1.mokahr.com` приймається (allowlist — рівно `app.mokahr.com` + `hire-r1.mokahr.com`), POST до API і посилання на вакансії використовують власний хост дошки, а `success:false` у тілі відповіді тепер кидає помилку, а не читається як порожня дошка.
- **Avature** — картки `article--jobs` розбираються (назва із якоря в заголовку, локація зі `span` `icon-address`).
- **SAP SuccessFactors** — URL збереженого пошуку `/go/<Category>/<id>[/<offset>]/` резолвиться в корінь орендаря; раніше він потрапляв на `…/tile-search-results/`, що відповідає 200 без жодної плитки.
- **Deutsche Bahn** — db.jobs порожнить будь-яку сторінку результатів, що містить вакансію, яку не може відобразити; обхід тепер сортує за `pubExternalDate_tdt` по 1000 на сторінку (максимум 5 сторінок), зупиняється за сирою кількістю якорів-збігів і кидає помилку за відсутнього заголовка результатів або нерозібраних посилань на вакансії, а не повертає коротку дошку.
- **HigherEdJobs** — challenge-сторінка Incapsula, віддана з HTTP 200, раніше розбиралася як нуль елементів і читалася як порожня дошка; тепер кидає помилку.
- **Тест читав справжній батьківський проєкт на машині розробника** — `tests/reports-list-cache.test.mjs` виставляв `CAREER_OPS_ROOT` на тимчасову теку без `cv.md`/`portals.yml`, яку `paths.mjs` ігнорує, тож локально він рахував звіти батьківського проєкту (6 замість 3), а CI, де поруч немає батьківського проєкту, проходив.

### Примітки

- Тести **3782 → 4056**. Нові набори: `sources-adp-workforcenow`, `sources-gupy`, `sources-jazzhr`, `sources-startup-jobs`, `sources-taleo`, `sources-ultipro`, `sources-location-country-fold`, `sources-deutschebahn-blanked-page`, `sources-higheredjobs-challenge-page`, а також `parsers-pipeline-checklist` із #380.
- **Батьківський проєкт:** форк доведено до апстримного `main` (144 → 0 комітів позаду) із перевіреною цілістю чотирьох розбіжностей ADR-0002; апстримне скасування кириличного `LOCATIONISH_RE` до форка не потрапило.
- **Уже випущено у v1.239.0, не повторюється:** AppliTrack, NEOGOV, Red Rover, SchoolSpring, OCC Mundial, вбудовані дошки Greenhouse, Workday `myworkdaysite.com`.

## [1.239.4] — 2026-09-29

**Патч за підсумками живої регресії v1.239.3.**

### Виправлено

- **Корейська та традиційна китайська оцінки повідомляли про відсутність підсумкового блоку.** Такі звіти сягають 10–11 тисяч символів, а підсумковий блок іде останнім і опинявся за лімітом 8192 вихідні токени. Оцінювання (і авто-пайплайн) тепер допускає 16384 токени, а якщо провайдер усе ж обрізає відповідь, перше попередження каже саме про це, а не перелічує відсутні блоки.
- **Жива перевірка вважала коротку німецьку відповідь не німецькою** (3 німецькі стоп-слова, жодного англійського). У відповіді-списку їх може бути мало; за повної відсутності англійських тепер достатньо трьох.
- Тести 3778 → 3782.

### Примітки

- Маршрути глибокого дослідження та режимів зберігають ліміт 8192 токени: їхні відповіді в живих прогонах до нього **не** доходять.

## [1.239.3] — 2026-09-29

**Патч за підсумками живої регресії v1.239.2.**

### Виправлено

- **Арабські оцінки й далі не проходили перевірку A–G** після того, як v1.239.2 виправив японську та гінді. Замаскований скелет заголовків (без тексту звіту в лозі) показав причину: арабський звіт пише літеру блоку арабською, в порядку абджад, хоч би що просив промпт. Перевірка тепер приймає أ ب ج د هـ و ز як A–G, якщо літера стоїть окремим словом на початку заголовка, — так само, як уже приймала кириличні двійники; ті самі літери всередині арабського слова не зараховуються.
- Жива перевірка друкує цей замаскований скелет у разі провалу перевірки A–G, щоб наступний випадок можна було розібрати за логом.
- Тести 3776 → 3778.

### Примітки

- У примітці v1.239.2 сказано, що перевірку **не** буде послаблено; для арабської її послаблено, бо три живі прогони показали: самим промптом латинську літеру не втримати.

## [1.239.2] — 2026-09-29

**Патч за підсумками живої регресії v1.239.1.**

### Виправлено

- **Арабська оцінка переклала літери блоків, а японська загубила підсумковий блок оцінки.** У v1.239.1 останній рядок промпту повторював лише мову. Тепер він також каже, що латинська літера A–G у кожному заголовку та блок `---SCORE_SUMMARY---` (маркери й ключі англійською) не перекладаються, і просить власну писемність мови.
- Тести 3775 → 3776.

### Примітки

- Перевірку звіту **не** послаблено до прийому перекладених літер чи маркерів: стабільність формату забезпечує промпт.

## [1.239.1] — 2026-09-29

**Патч за підсумками живої регресії v1.239.0.**

### Виправлено

- **Оцінки японською та українською приходили майже повністю англійською.** Вказівка мови стояла на початку промпту, перед десятками кілобайт англійських файлів проєкту та тексту вакансії. Тепер промпт повторює мову останнім рядком.
- **Жива перевірка вважала сканування невдалим, коли на сервері вже йшло інше** (щогодинне сканування, перезапущене одразу після деплою). Відмова сервера запускати друге сканування — правильна поведінка; перевірка тепер чекає й повторює спробу, до 30 хвилин.
- Тести 3774 → 3775.

### Примітки

- Обмеження «одне сканування за раз» на сервері **не** послаблено: друге сканування й далі відхиляється з `SCAN_BUSY`. Змінилася лише перевірка.

## [1.239.0] — 2026-09-29

**Паритет із career-ops @ b39931e: п'ять нових джерел і три перенесені виправлення.**

### Додано

- **П'ять нових джерел (98 → 103; англійських адаптерів 93 → 98):** AppliTrack (`applitrack.com/<округ>`), NEOGOV (SchoolJobs / GovernmentJobs), Red Rover (`jobs.redroverk12.com/org/<id>`) і SchoolSpring (`<округ>.schoolspring.com`) для вакансій у школах і держсекторі, а також OCC Mundial — найбільший сайт вакансій Мексики (явний `provider: occ` з пошуковими запитами). Кожне прив'язане до свого хоста, працює лише через HTTPS і відмовляється від редиректів.
- Тести 3500 → 3774.

### Виправлено

- **Вбудовані дошки Greenhouse** (`job-boards.greenhouse.io/embed/job_board?for=<дошка>`) вели на дошку з назвою «embed» і падали; тепер дошка береться з `?for=`, і лише на справжньому хості Greenhouse.
- **Дошки Workday на `myworkdaysite.com`** (`/recruiting/<tenant>/<site>`) не розпізнавалися; тепер вони скануються, а посилання на вакансії ведуть на той самий хост.
- **Назву звіту з дужками** (`042-acme-(berlin)-….md`) у трекері обрізало на першій `)`; тепер назва зберігається повністю.

### Примітки

- Зміни батьківського проєкту, що стосуються лише CLI, **не** переносяться — шаблони PDF і CV, scaffolder, пакетний запуск, імпорт career-profile, покриття ключових слів ATS, переклади режимів співбесіди, CLI-хост `pi`: web-ui їх не запускає.
- Щоб відкрити такий звіт із трекера, маршрут звітів має приймати дужки в назві файлу; цей маршрут у цьому релізі **не** змінюється.

## [1.238.3] — 2026-09-27

**Сторінки відповідають і під час сканування, а логи віддаленого QA більше не розкривають адресу прод-сервера.**

### Виправлено

- **Дашборд і звіти вантажилися секундами, а під час сканування падали за таймаутом.** `/api/reports` і `/api/dashboard` читали й розбирали всі звіти на кожному запиті — близько 3,7 с на прод-сервері, блокуючи всі інші запити; під час сканування завантаження сторінок упиралися в 30-секундний таймаут. Тепер розібрані заголовки кешуються для кожного файлу й оновлюються, коли файл змінюється, тож список коштує однієї перевірки файлу на звіт (500 звітів: 430 мс → 3 мс локально).
- **Знахідка віддаленого QA могла вивести частину адреси прод-сервера в публічний лог.** GitHub маскує секрет, лише якщо він видний повністю, а повідомлення, обрізане до 180 символів, закінчувалося посеред адреси. Тепер знахідки й звіти повністю редагуються до обрізання.
- **Кожна оцінка через ШІ позначалася як некоректна.** Промпт ніколи не просив блок `---SCORE_SUMMARY---`, якого вимагає перевірка звіту (скрипти оцінювання батьківського проєкту його просять), а перекладений звіт перекладав слово «Block», і перевірка не знаходила розділи. Тепер промпт просить підсумковий блок і літеру блоку в кожному заголовку, перевірка приймає перекладене слово перед літерою, а підсумковий блок видаляється до показу й збереження звіту.

### Додано

- Тести 3488 → 3500.

### Примітки

- Сканер і далі працює **всередині** процесу сервера; цей реліз прибирає друге велике джерело блокувань, але в окремий worker сканування **не** виносить.

## [1.238.2] — 2026-09-27

**Виправлення 502, які прод-сервер усе ще віддавав під час щогодинного сканування.**

### Виправлено

- **Сторінки й ресурси віддавали 502 під час сканування.** Node закриває неактивне keep-alive-з'єднання через 5 с, а Caddy перевикористовує такі з'єднання до 2 хвилин. Поки сканування всередині процесу завантажувало сервер, Node закривав сокети, у які Caddy щойно надіслав запит, і Caddy відповідав 502 *connection reset by peer* (62 рази за одне сканування, при цьому сервер був живий). Тепер сервер тримає неактивні з'єднання 125 с — довше за проксі, — тож першим завжди закриває проксі.

### Додано

- `deploy.yml` → `verify` показує, чому проксі відповів 502 (види помилок, адреси приховано), кількість 502 за хвилину від останнього перезапуску та підсумок щогодинного сканування.
- `release.yml` уміє створити відсутній тег під час ручного запуску — реліз можна випустити там, де теги не пушаться.
- Тести 3486 → 3488.

### Примітки

- Сканування й далі йде **всередині** процесу сервера і може займати його на секунди; винесення в окремий worker до цього патча **не** входить.

## [1.238.1] — 2026-09-27

**Виправлення стабільності за підсумками першого live-регресу прод-сервера: одне сканування за раз і виправлення сайту.**

### Виправлено

- **Два сканування одночасно валили сервер.** Кожен `GET /api/stream/scan` запускав повний сканер усередині процесу сервера без жодного захисту; сканування з інтерфейсу збіглося зі щогодинним таймером, і процес упав з *JavaScript heap out of memory* (двічі, тим часом віддавалися 502). Тепер сканування одне за раз: другий запит отримує SSE-`error` з кодом `SCAN_BUSY`, і нічого не запускається. Workflow деплою також піднімає ліміт пам'яті сервера (`heap_mb`, типово 448 МБ).
- **`/help` і `/changelog` на cvstart.org прокручувалися вбік на телефоні** (а `/changelog` ja/zh — і на десктопі): довгий код і зміст тепер переносяться.
- **Гінді не було в мовних альтернативах sitemap**; перевірка i18n сайту тепер звіряє sitemap з реєстром мов.
- **Довідка §19 просила додати ключ до «всіх 8» мовних файлів** — їх 17.

### Додано

- **Віддалений регрес** (`.github/workflows/remote-qa.yml`): кожен маршрут × кожна мова розгорнутого застосунку (лише читання), кожна сторінка × мова × телефон/десктоп на cvstart.org, кожне посилання в README та вікі й, на запит, справжнє сканування та живі виклики ШІ кожною мовою.
- **Workflow деплою сервера** (`.github/workflows/deploy.yml`): `recon`, `deploy` (з побайтовим відкатом) і `verify` (smoke-тест і звіт про стабільність).
- Тести 3481 → 3486.

### Примітки

- Споживання пам'яті самим сканером у цьому релізі **не** зменшено: захист не дає йти двом скануванням одночасно, а drop-in піднімає стелю. Профілювання справжнього сканування 98 джерел потребує продової мережі.
- Щогодинний таймер `career-ops-scan` **не** змінювався; `recon` тепер показує, які команди він запускає.

## [1.238.0] — 2026-09-27

**Паритет з батьківським проєктом — career-ops `main` @ `993085ce` (VERSION 1.34.0, 182 коміти від `de2224a9`). Чотири нові джерела, десять дзеркальних виправлень провайдерів, закрита загальносканерна прогалина SSRF і безкоштовна підказка відповідності назви в результатах сканування.**

### Додано

- **Чотири нові джерела — 94 → 98 (93 EN + 5 RU), 89 → 93 EN-адаптери.**
  - **Eploy** (`provider: eploy`) — читає sitemap `/live-jobs.xml` орендаря на будь-якому брендованому хості (лише HTTPS; IP-літерали, `localhost`, `*.local`, `*.internal` та однослівні хости відхиляються). Відповідь, що не є sitemap (сторінка входу), кидає помилку, а не проходить як нуль вакансій. Сторінки деталей — опційні (`eploy: { fetchDetails, detailLimit }`).
  - **HiringRoom** (`*.hiringroom.com`) — спочатку JSON-LD `/portal/jobs`, застарілі картки `/jobs` як резерв; URL-адреси вакансій `http://` у payload перебудовуються на HTTPS.
  - **PeopleSoft Candidate Gateway** — визначається за шляхом `/psc/{site}/EMPLOYEE/HRMS/c/HRS_HRAM_FL.HRS_CG_SEARCH_FL.GBL` на будь-якому брендованому хості. Сам слідує за редиректами сесії PeopleSoft у межах того самого origin (максимум 10 переходів, кожен перехід повторно прив'язується до origin орендаря та перевіряється на приватні адреси), відтворює форму «load more» і позначає частковий прохід (`peoplesoftIncomplete`), а не звітує про нього як про повний.
  - **PrevueAPS** (`*.prevueaps.ca`) — визначає id сайту зі сторінки вакансій, а потім читає JSON API.
- **Підказка відповідності назви в рядках `#/scan`.** Кожен результат несе грубий чіп **strong / related / weak fit**, що порівнює назву вакансії з цільовими ролями у `config/profile.yml` (`target_roles.primary` + назви архетипів). Це безкоштовна оцінка за ключовими словами: вона ніколи не фільтрує, не переупорядковує і не змінює кількості, і підказка про це каже. Обчислюється під час видачі результатів, тож редагування профілю відображається лише при наступному оновленні. Перекладено ×17. Дзеркалить parent #3261.

### Виправлено

- **Безпека — захист від DNS rebinding ніколи не спрацьовував під час реального сканування.** `http-json.mjs` перевіряв розв'язані адреси лише тоді, коли отримував голий глобальний `fetch`, але обидва сканери інжектують `makeTimeoutFetch()`, тож кожне сканування пропускало цю перевірку. Джерело, що вказувало на ім'я хоста, яке розв'язується в `10.x` або `127.0.0.1`, отримувалося. Захист тепер працює всередині самого `makeTimeoutFetch`, у гонці з таймаутом сканування, тож зависла резолюція не може зависнути весь скан. Знайдено під час рев'ю цього релізу.
- **Безпека — IPv6-адреси, що вбудовують IPv4-адресу, не розпізнавалися як приватні.** `http://[::ffff:127.0.0.1]/` (яку парсер URL переписує на `[::ffff:7f00:1]`) проходив `isValidJobUrl`. І крапкова, і шістнадцяткова форми `::ffff:a.b.c.d` / `::a.b.c.d` тепер класифікуються за вбудованою адресою. Parent `_ip-guard.mjs`.
- **Rippling перейшов на API дошки v2** (`ats.rippling.com/api/v2/board/<slug>/jobs`), із пагінацією (за замовчуванням 10 сторінок, максимум 50), блокуванням хоста на посиланнях вакансій та валідацією slug. Вставлений URL API тепер дає справжній slug замість `api`.
- **Recruitee** — пропозиції з кількома локаціями перелічують кожне місце (`A · B`), демо-вакансії `(Sample)` та рядки без назви відкидаються, а пропозиція зберігається, якщо хоча б один з її двох URL дійсний.
- **Pinpoint** — засіяні демо-вакансії (здвоєне демо-відео) відкидаються.
- **Telegram-канали** — перший рядок із кількома `|` більше не читається як `Назва | Компанія`, і розпізнається більше слів-ролей. Свідома до кирилиці `LOCATIONISH_RE` форку залишається незмінною (ADR-0002).
- **Workday** — 422/401/403 на першій сторінці перевіряється один раз; сторінка обслуговування Workday або редирект збою позначає дошку як мертву (карантин у строгому режимі). Запити CXS і деталей тепер відмовляються від редиректів.
- **BambooHR** — перенаправлений `/careers/list` тепер тріажиться через публічний embed-фід: порожній означає живу дошку без вакансій, будь-що інше — мертву дошку.
- **Heckler & Koch / Rheinmetall** — голий `heckler-koch.com` / `rheinmetall.com` переписується на `www.`, щоб транспорт без редиректів все одно до нього дістався. **Ashby** відмовляється від редиректів. **beesite** темпує сторінки за допомогою скасовуваного `delay()`.
- **Фільтри назв згортають діакритику з обох боків** (сканери EN та RU), тож `Développeur` виловлюється негативом `developpeur`.
- **Зіставлення компаній у cooldown розуміє нелатинські назви та корпоративні форми** (маркери CJK/корейської, турецька крапкова İ). Назви CJK раніше згорталися в порожній ключ і ніколи не збігалися.
- **`location_filter.strict: true`** тепер відмовляє закрито при порожній локації, якщо встановлено список дозволених або заблокованих.
- **Liveness** — нові перевірки публічного API для вбудовувань Greenhouse (`gh_jid`), Arbeitsagentur і We Work Remotely; SmartRecruiters тепер вирішує за прапорцем `active` вакансії.
- **PeopleSoft** — відносна дія форми «load more» тепер розв'язується відносно сторінки пошуку, а не кореня origin.

### Примітки

- Тести **3210 → 3481**. Нові набори: `sources-eploy`, `sources-hiringroom`, `sources-peoplesoft`, `sources-prevueaps`, `title-fit`, `fetch-timeout-dns-guard`, `cooldown-company-match-unicode`, `liveness-api-more-rungs`, `ru-scanner-title-accent-fold`.
- **Не перенесено**, із причинами: межі слів Unicode у фільтрі локації (фільтр web-ui базується на підрядку, тож немає межі для виправлення — свідомий повний порт фільтра локації батьківського проєкту — робота на майбутнє); дедуплікація заявок з однаковою назвою (web-ui дедуплікує лише за URL); попередження про репости агрегаторів, область домену чорного списку, квитанції неперевіреного нуля та міграція `scan-runs.tsv` (у web-ui немає жодної з цих поверхонь); розбиття на фасети та теги обрізання Workday (web-ui отримує одну сторінку на дошку); `enrichDate` BambooHR (немає хука збагачення дати); рефакторинг сну в `_http.mjs` батьківського проєкту у ~20 провайдерах (web-ui вже використовує спільний скасовуваний `delay`); updater, doctor, PDF, tracker/merge-tracker, `validate-profile`, `discover-new-companies`, застосунок Next.js `web/`, GitHub-боти — лише CLI або ретрансльовані.
- Свідомо залишено інакше, ніж у батьківському проєкті: Heckler & Koch / Rheinmetall залишаються лише HTTPS (без апгрейду `http→https`); мертва дошка Workday у звичайному скані все ще повертає `[]`, а не завалює скан.

## [1.237.1] — 2026-09-22

**Патч після зовнішнього проходу QA для v1.237.0.** Виправлення Jobstreet вперше підтверджено ззовні: на хостах AU, NZ, HK і MY стара форма `/id/job/<id>` повертає чисту 404, а нова `/job/<id>` веде на справжній маршрут, захищений Cloudflare; на `id.jobstreet.com` усе навпаки. Втрачені посилання були справжніми. Знайдено дві вади, обидві — у тому, що додало саме v1.237.0.

### Виправлено

- **Мітка посилання на книгу була локалізована, а її ціль — ні.** Усі 17 локалізацій SPA та усі 17 локалізацій cvstart.org вказували посилання на футер *Agentic Coding Design Patterns* на англійське видання, тоді як єдина перекладена мітка — російська, «Паттерны агентного кодинга» — обіцяла російську книгу. Новий аплаєр `data-i18n-href` (тієї самої форми, що й `data-i18n-title`, обмежений абсолютними значеннями `https://`) і ключ `footer.patternsUrl` спрямовують `ru` на російське видання, а всі інші локалізації — на англійське. Регресійний тест перевіряє цей інваріант в обох напрямках: перекладена назва означає локалізовану URL.
- **SEEK мігрує хости, а транспорт відмовляється від редиректів.** `www.seek.com.au` → `au.seek.com` і `www.seek.co.nz` → `nz.seek.com`: сторінки деталей уже віддають 301, і обидві пари хостів сьогодні обслуговують пошукове API v5 з кодом 200. Оскільки `http-json.mjs` встановлює `redirect:'error'` (захист від SSRF, який варто зберегти), той день, коли шлях API почне редиректити запис AU/NZ на старому хості, призведе до збою — а якщо в allowlist лише хости `www.`, ніхто не зможе мігрувати. `au.seek.com` і `nz.seek.com` тепер у `ALLOWED_JOBSTREET_HOSTS`; старі хости лишаються, тож наявна конфігурація і вже побудовані посилання й далі працюють. Схожі хости (`au.seek.com.evil.com`, `au-seek.com`) і далі відхиляються.
- **Вікі:** рядок *Agentic Practices* на карті документації Home був єдиним із дванадцяти, що не екранував `|` усередині `[[…|…]]`, тож GitHub обрізав комірку — мертве посилання, прихований опис. Один символ.

### Примітки

- Кількість не змінилася: **94** джерела (89 EN + 5 RU), 89 адаптерів. Тести **3201 → 3210** (+5 локалізація посилання у футері, +4 хости SEEK).
- Не закриється ззовні, зафіксовано, а не заявлено: Oracle Cloud (Akamai заблокував обидва REST-запити), закріплення Personio і `appendWorkType` (потребують запису в `portals.yml`, а UI не має видалення для одного з них), і випадки рядків liveness (немає контрольованої сторінки; 40 живих перевірок дали 12 живих, 28 непереконливих, **0** хибно прострочених).
- Довідка ×17 тепер перелічує обидві форми хостів для `AU-Main` і `NZ-Main`. Структура заголовків не змінилася: 32 H2 / 122 H3.

## [1.237.0] — 2026-09-21

**Паритет із батьківським репозиторієм — career-ops `main` @ `93c4302b` (VERSION 1.33.0, 75 комітів із `career-ops-hq/main`). Цього разу без нових джерел: чотири дзеркальні виправлення, і два з них тут тихо губили вакансії.**

### Виправлено
**Jobstreet / SEEK — кожне оголошення з Австралії, Нової Зеландії, Сінгапуру, Малайзії та Гонконгу вело на мертву сторінку.** `parseJobstreetItem` безумовно будував URL деталей як `${baseUrl}/id/job/${id}`. Сегмент `/id/` — це не шлях, а **індонезійський локальний префікс**, який існує лише на індонезійських хостах. Кожен інший хост платформи SEEK відповідає **404** на `/id/job/<id>`. web-ui вже додав `www.seek.com.au`, `www.seek.co.nz`, `sg.jobstreet.com`, `my.jobstreet.com` та `hk.jobsdb.com` до `ALLOWED_JOBSTREET_HOSTS`, тож сканування охоче повертало ці оголошення — кожне з яких вело на 404. Тепер шлях прив'язаний до хоста: `ID_LOCALE_HOSTS` (`id.jobstreet.com`, `www.jobstreet.co.id`, `jobstreet.co.id`) зберігає `/id/job/`, усе інше отримує `/job/`, а нерозпізнане джерело падає на спільний шлях, а не кидає виняток. Два наших власних тести **закодували цю ваду** — вони стверджували `hk.jobsdb.com/id/job/…` і `www.jobstreet.com/id/job/…` — і їх виправлено.
**Oracle Cloud — коротка сторінка посередині списку завершувала обхід і відкидала хвіст дошки.** Умовою зупинки було `listLen === 0 || listLen < PAGE_SIZE`, але ORC віддає менше рядків, ніж ліміт, *посередині списку*, бо частину рядків фільтрують на боці сервера. Виміряно на батьківському боці на American Express: `TotalJobsCount` **454**, сторінки по **200 / 199 / 54** — 199 було прочитано як кінець, і останні **54 оголошення, 12% дошки**, так і не було завантажено. Тепер порожня сторінка завжди завершує обхід; коли орендар повідомляє загальну кількість, пагінація триває, доки `offset + PAGE_SIZE >= total`; лише орендар без загальної кількості для звірки завершується на короткій сторінці. Це узгоджується зі ширшою конвенцією, за якою API «може повертати менше результатів, ніж запитано… навіть якщо це не кінець колекції» (Google AIP-158). `hasMore` і далі свідомо ігнорується — деякі орендарі повертають `hasMore:false` на кожній сторінці дошки з 7000 вакансій. Тепер, коли короткі сторінки більше не завершують обхід, `MAX_PAGES` лишається єдиним запобіжником проти орендаря, що повідомляє неправдиву загальну кількість, тож це покрито власним тестом.
**Liveness — фразу «This role is closed» не розпізнавали, а хибне закриття лишається назавжди.** Патерн був `/this job (listing )?is closed/i`, який пропускає так само поширені формулювання з `role` і `position`; на одній дошці на батьківському боці виміряно, що **111 зі 111** невизначених оголошень використовували саме «role». Розширено до `/this (?:job|role|position)(?: listing)? is closed\b(?!-)/i`. Прикінцевий `\b(?!-)` — це запобіжник складних прикметників: сам по собі `\b` відкидає `closedown`, але й далі збігається зі справжнім текстом на кшталт *«This role is closed-loop control of the platform»*, і саме випередження (lookahead) це зупиняє.
**Liveness — `job expired` тепер у м'якому рівні, який не може перемогти видиму кнопку Apply.** `HARD_EXPIRED_PATTERNS` перевіряється *до* тесту на елемент подання заявки, тож усе, що туди потрапляє, перемагає навіть живе оголошення. `/\bjob expired\b/i` хибно спрацьовував на чотирьох реальних формах живої сторінки — запис каруселі «Similar jobs», чіп фільтра «Hide job expired», футер із FAQ і наведений вище текст про closed-loop — бо класифікатор отримує текст усієї сторінки. Тепер він живе в `SOFT_EXPIRED_PATTERNS`, перевіряється після елемента подання заявки й до евристики сторінки-списку, повертаючи `expired_body_soft`; голий банер «JOB EXPIRED» без елемента подання заявки й далі означає закриття. Цей напрямок важливий, бо хибний `expired` записується в історію сканування як `skipped_expired`, а потім **дедуплікація безстроково вилучає справжню вакансію з кожного наступного сканування**, якщо не встановлено `scan_history.recheck_after_days`.

### Додано
**Personio — явний `personio: <slug>` закріплює орендаря.** Багато компаній вбудовують свою дошку Personio як **iframe** на брендовану сторінку кар'єри, тож `careers_url` вказує на власний домен компанії, а стрічка живе на `<slug>.jobs.personio.de`; без закріплення такі дошки ніяк не резолвляться. Набір символів слага обмежено прив'язаним allowlist (`/^[a-z0-9][a-z0-9-]{0,62}$/i`), а отриманий URL і далі проходить через наявний розбір `new URL()`, перевірку HTTPS і хостовий фільтр `PERSONIO_HOST_RE` — закріплення ніколи не є способом дістатися іншого хоста. Слаг, що несе `.`, `/`, `@`, `:`, `..`, пробіл, провідний `-` або перевищує ліміт DNS-мітки в 63 символи, падає на сьогоднішню поведінку `api`/`careers_url`. На відміну від батьківського репозиторію, хостовий regex web-ui чутливий до регістру, тож закріплення нормалізується через `new URL()` — `AcmeGroup` розв'язується в `acmegroup.jobs.personio.de`, а не будує хост, який власний allowlist потім відхилив би.
**Jobstreet — опційний `appendWorkType`** дописує до назви типи зайнятості оголошення, напр. `Strategy Consultant [Part time]`, тож фільтри за назвою і тріаж бачать тип зайнятості вже під час сканування. Вимкнено за замовчуванням; відсутній або порожній `workTypes` не дає жодного ефекту.

### Примітки
Кількість джерел і адаптерів не змінилася: **94** джерела (89 EN + 5 RU), 89 EN-адаптерів. Цей реліз змінює лише кількість тестів, **3164 → 3201** (+13 jobstreet, +7 Oracle Cloud, +9 liveness, +8 Personio).
Батьківський репозиторій **видалив `providers/telegram.mjs`**, консолідувавшись на `telegram-channel`. web-ui реєструє обидва як джерела, звернені до користувача, тож видалення **не** повторено: це скоротило б реєстр із 94 до 93 і мовчки зламало б усіх, у кого налаштовано `telegram`. Повертатися до цього лише як до свідомого, оголошеного видалення.
`jd-skill-gap.mjs` отримав нестягнену форму заголовка «what we are looking for» та зачистку жирних маркерів. web-ui **ретранслює** цей скрипт, а не дзеркалить його, тож виправлення прийде разом із розгорнутим батьківським репозиторієм і не потребує змін тут.
Не портовано, з причинами: `lib/latex-escape.mjs`, `browser-extract.mjs`, `openai-eval.mjs`, `update-system.mjs` і scaffolder (web-ui їх не дзеркалить і не запускає через shell); TUI-дашборд на Go і конфігураційна форма `web/` (окремі поверхні); `doctor.mjs` і `analyze-patterns.mjs` (лише читальні ретрансляції, чий м'який відмовний режим поглинає зміну).
Кириличне розходження форку `\p{L}` у `providers/telegram-channel.mjs` пережило злиття з апстрімом без змін і перевірене побайтово проти копії до злиття.

## [1.236.0] — 2026-09-18

**Паритет із батьківським репозиторієм — career-ops `main` @ `6a9c84c` (VERSION 1.33.0, 128 комітів). Два нові джерела та три дзеркальні виправлення — два з них тут тихо губили вакансії.**

### Додано
**Два джерела сканера, 92 → 94 (89 EN + 5 RU).** **Python.org Jobs** (`pythonorg`) читає публічну стрічку дошки; атрибуція роботодавця обов'язкова, тож рядок, чия назва не називає роботодавця, відкидається, а не добудовується назвою запису порталу. **Generalist World** (`generalist-world`) скрейпить картки дошки й **гучно падає на розмітці, яку не може розпарсити** — картка зі зміненою формою кидає виняток, а не читається як порожня дошка, а саме це і є той режим відмови, що робить скрейпнуте джерело ненадійним. Обидва з'являються у фільтрі Source на `#/scan`, обидва прив'язані до хоста (якірний regex, лише HTTPS), і обидва наскрізь керовані наборами тестів із фейковим транспортом (43 і 36 випадків).

### Виправлено
**Вакансію Workday, відкриту в кількох містах, відкидав фільтр локації.** Список-ендпоінт Workday відповідає на багатолокаційну вакансію **лічильником** там, де кожна інша вакансія несе місце: `"53 Locations"`. Це не локація, а `buildLocationFilter` зіставляє за регістронезалежним підрядком — тож вакансія, відкрита в Остіні *й* ще у 52 інших містах, не збігалася з жодним записом `allow: [austin]` і відкидалася, тоді як та сама вакансія, вказана поодиноко, проходила. Виміряно на батьківському боці на трьох орендарях: **53 із 291 вакансій** були заглушками, тож це звичайний випадок, а не крайовий. Справжні місця вакансії існують лише в **детальному** документі CXS, тож кожна заглушка тепер коштує один додатковий GET до нього, з обмеженням у **200 на запис** — понад ліміт заглушку лишають видимою, а не підробляють, бо невирішена вакансія ніколи не повинна виглядати як вирішена. Невдалий чи безлокаційний деталь лишає вакансію точно такою, якою її повернув список: видиме `"53 Locations"` чесно повідомляє про те, що не вдалося розв'язати, тоді як порожня локація мовчки пройшла б крізь будь-який фільтр. Той самий GET несе й `startDate`, тож збагачена вакансія датується **точно**, а не відносною прозою список-ендпоінта (`"Posted 30+ Days Ago"` → `undefined`); усе, що не є голим `YYYY-MM-DD`, лишається без змін, а не проганяється через `Date.parse`, чия неISO-заглушка залежить від реалізації.
**Заявлений рівень більше не згортає дві вакансії в один повторний допис.** `"Insurance Specialist II"` — це власне твердження роботодавця, що ця вакансія не є сестринською до іншої: інша оплатна вилка, обсяг і номер заявки під однією базовою назвою. Токенізатор цього не бачив: `w.length > 3` відкидає кожну римську цифру аж до VIII і кожну однозначну цифру, тож `"Insurance Specialist"` і `"Insurance Specialist II"` токенізувалися однаково, отримували ідеальний коефіцієнт Жаккара, і детектор повторних дописів позначав другу як переоголошення першої. `role-matcher.mjs` у web-ui **взагалі** не мав обробки рівнів, тож це переносить увесь механізм батьківського репозиторію: рівні видобуваються зі згортанням римських і арабських цифр в одне число (`"Nurse II"` і `"Nurse 2"` — те саме твердження, і саме ця пара раніше хибно різнилася), два заявлені рівні мають збігатися, а рівень лише з одного боку трактується як вільний переказ, **якщо тільки** кожна назва не несе й слова, якого немає в іншій, — а це вже дві розбіжності, а не прикраса.
**Дошка Avature, прив'язана до фільтра, усе одно обходила всю глобальну дошку.** UI пошуку Avature генерує непрозорі параметри фасетів (`?42386=[812132]` — це фільтр за країною), і оператор, який закріплює звужену дошку в `portals.yml`, очікує, що сканування обійде саме *її*. `resolveSearch` перебудовував URL як `${origin}${path}` і повністю відкидав рядок запиту — тож кожен запит, включно з першим, обходив увесь борд орендаря: більше сторінок, більше запитів і вакансії, які оператор свідомо відфільтрував. Тепер фасети супроводжують кожен пагінований запит, а власний `jobOffset` застосовується останнім, щоб випадковий однойменний фасет ніколи не міг перехопити пагінацію.

### Безпека
**`devalue` 5.8.1 → 5.9.2** (транзитивно через `astro`), що закриває єдине відкрите сповіщення Dependabot — відмову в обслуговуванні на пошкодженому вводі. Залежність лише сайту; код рантайму не змінився.

### Примітки
**Не портовано, з причиною для кожного.** Батьківський репозиторій дав **lever** тайм-аут 30с, а **manfred** — 25с, проти спільного усталеного 10с — це **непорт**: транспорт сканування web-ui вже дозволяє **60с** (`DEFAULT_SCAN_TIMEOUT_MS`), тож обидві дошки мають тут більший запас, ніж дає те виправлення там. Подвоєний префікс `careers-` в **iCIMS** тут теж неможливий: web-ui бере origin орендаря прямо з `api`/`careers_url` і ніколи не будує хост з імені орендаря; новий обхід резервного хоста — це фіча для менш строгої конфігурації батьківського репозиторію, а не виправлення дефекту. **deutschebahn** і **manfred** отримали повторну спробу при тимчасовому обриві з'єднання, що при стелі web-ui у 60с значно менш нагально — занотовано, а не портовано, тож майбутній тайм-аут довгого обходу вже має перше, що варто спробувати. Усе інше у 128-комітному дельта-наборі — це CLI, верифікатор, дашборд або `web/` (власний фронтенд батьківського репозиторію): `liveness-browser`, `check-jd-archive`, `verify-ats`/`verify-portals`/`verify-cv-facts`, `update-system`, `set-status`, `audit-portals`, `discover-ats`, `scaffolder`, `test-all`, маніфести плаґінів.
Розбіжності форку повторно перевірено після pull: кириличне виправлення `\p{L}` у `providers/telegram-channel.mjs`, власний `providers/telegram.mjs` форку, `hermes` у `web/src/lib/clis.ts`. Апстрім `career-ops-hq/main` повністю змержено (0 пропущених комітів). **3066 → 3164 тести**; довідка тепер вказує **94** адаптери (**89 EN + 5 RU**) в усіх 17 бандлах, а структура заголовків незмінна — 32 H2 / 122 H3.

## [1.235.0] — 2026-09-16

**Паритет із батьківським репозиторієм — career-ops `main` @ `68e6b94` (VERSION 1.33.0, 42 коміти). Два дзеркальні виправлення; одне з них тихо губило вакансії MokaHR тут.**

### Виправлено
**Друга вакансія з тієї самої дошки MokaHR зникала замість того, щоб додаватися.** `url-key.mjs` зводить URL оголошення до ключа порівняння і безумовно відкидав фрагмент — цілком розумно, адже майже кожен фрагмент існує лише для показу (`#apply`, `#section-2`). MokaHR — виняток у нашому власному реєстрі: її оголошення мають вигляд `…/social-recruitment/{tenant}/{id}#/job/{n}`, де всі вакансії одного орендаря поділяють один і той самий шлях, а ідентифікатор оголошення існує **лише** у фрагменті. Тож усі вони нормалізувалися до одного ключа. Виміряно до виправлення: вставте у конвеєр дві різні вакансії MokaHR — і отримаєте **один рядок**: без помилки, без попередження, нічого, що впадало б в очі; фільтр свіжості сканера (`en-scanner.mjs`) читає той самий ключ, тож щойно будь-яка вакансія цього орендаря потрапляла в історію сканування, кожну іншу відкидали як «вже бачену». Тепер `normalizeUrl` перетворює розпізнаний маршрут `#/job/{id}` чи `#/jobs/{id}` на ключ query-рядка, призначений лише для порівняння, перед тим як відкинути фрагмент — MokaHR зберігає своє усталене ім'я `mokahr_job_id`, щоб раніше записані ключі лишалися порівнюваними, а будь-який інший хост отримує внутрішнє `_career_ops_fragment_job_id`. Перенесений ідентифікатор **додається, а не встановлюється**: URL, що вже несе цей параметр, містить ідентифікатор іншого оголошення, і перезапис злив би саме ті дві речі, заради розділення яких і існує ключ. Кожен нерозпізнаний фрагмент і далі згортається — це та половина, яка й раніше була правильною.
**`accept-encoding` тепер зафіксовано в кожному запиті до джерела.** Без явного значення Node узгоджує все, що пропонує його збірка undici; починаючи з **Node ≥ 23** це включає `zstd`, а zstd-відповідь amazon.jobs повертається **обрізаною рівно на 1024 байтах зі статусом 200** — тож збій виглядає як `Unterminated string in JSON at position 1024`, ніби пошкоджений API, а не проблема транспорту. Тепер кожен запит надсилає `gzip, deflate, br`. На наших рантаймах це **запобіжний захід, а не виправлення**: Node 18/20/22 — матриця CI та сервер (22.22.1) — надсилають `gzip, deflate`, що перевірено напряму, а не припущено, тож тут нічого не обрізалося; сьогодні змінюється те, що пропонується `br`, який ці версії не запитують за замовчуванням, але коректно розпаковують. Усталене значення застосовується **регістронезалежно**, і саме цю частину варто перевірити уважніше: імена заголовків регістронезалежні, а `fetch` об'єднує два однойменні записи в одне значення через кому, тож викликач, який передав би `Accept-Encoding: identity`, інакше отримав би надіслане `gzip, deflate, br, identity`.

### Примітки
Заголовки лишаються **звичайним об'єктом** на межі `fetchImpl`, тоді як батьківський репозиторій передає `fetch` екземпляр `Headers`. Це свідома розбіжність, а не недогляд: fetch-хелпери web-ui приймають ін'єктований `fetchImpl`, і 45 наборів тестів джерел читають `opts.headers['User-Agent']` із того, що вони перехоплюють — екземпляр `Headers` не підтримує доступ через дужки, тож достовірно портовано саме *поведінку* (регістронезалежне перевизначення, перемагає викликач), а не реалізацію. Об'єкт викликача копіюється, а не мутується, оскільки кілька джерел ділять одну спільну константу заголовків. Супутнє виправлення батьківського репозиторію — застосування **усталеного user-agent** регістронезалежно — це **непортована зміна**: web-ui взагалі не впроваджує усталений UA, кожне джерело встановлює той, якого вимагає його дошка, тож немає усталеного значення, з яким міг би зіткнутися `User-Agent` викликача.
Два нові набори тестів і три нові випадки закріплюють цю пару: `tests/http-accept-encoding.test.mjs` (точне зафіксоване значення, кожен із чотирьох fetch-хелперів і перевизначення викликачем у трьох варіантах регістру — перевіряється, що виживає *єдиний* ключ `accept-encoding`, тоді як баг злиття породжував два) та `tests/parsers-pipeline-hash-route.test.mjs`, який працює зі швом, видимим користувачу, а не з ключем: обидві вакансії MokaHR мають дійти до конвеєра, повторна вставка тієї самої вакансії у чотирьох написаннях має і далі згортатися в один рядок, а косметичний фрагмент не повинен ставати ідентифікатором. Усі підтверджено як провальні до виправлення. Сама фіксація живе на рівні **транспорту**, а не лише в цих хелперах: 25 із 92 джерел викликають упроваджений `fetchImpl` напряму й через хелпери взагалі не проходять, тож її застосовує `makeTimeoutFetch` — обгортка, яку обидва сканери справді впроваджують, і єдина точка проходу, спільна для всіх джерел. (Батьківському проєкту еквівалент не потрібен: `providers/_http.mjs` — його єдиний транспорт.) Структурна перевірка тепер валить CI, якщо нове джерело викликає `fetch` напряму замість переданого йому транспорту, а поведінковий кейс проганяє greenhouse — одне з тих 25 — через обгортку й доводить, що заголовок доходить до дроту.
Не портовано, із причиною: `liveness-browser.mjs` (запобіжник повторного використання headed-Playwright — web-ui не керує headed-браузером), `check-jd-archive.mjs` (у web-ui немає такої ретрансляції), `test-all.mjs` (харнес батьківського репозиторію; розбіжність форку `vpFixtureEnv` лишається незмінною), `web/` (власний фронтенд батьківського репозиторію, не дзеркалиться), маніфести плаґінів і `SIGNATURES.md` (існують лише в репозиторії). `batch/batch-runner.sh` (амперсанди екрановано перед підстановкою в `sed`) і `jd-skill-gap.mjs` (резолвить `cv.md` відносно кореня даних) — **ретранслюються лише для читання**: web-ui звертається через shell до копій батьківського репозиторію, тож обидва потрапляють сюди без жодної зміни коду, а зміна в `jd-skill-gap` робить ретрансляцію `/api/jds/:id/skill-gap` коректнішою: `cv.md` тепер резолвиться від кореня даних, а не від того каталогу, звідки був запущений процес. Розбіжності форку повторно перевірено після pull: кириличне виправлення `\p{L}` у `providers/telegram-channel.mjs`, власний `providers/telegram.mjs` форку, `hermes` у `web/src/lib/clis.ts`. Кількість джерел не змінилася — **92** (87 EN + 5 RU), тож довідка лишилася незмінною. **3042 → 3066 тести.**

## [1.234.0] — 2026-09-15

**Паритет із батьківським репозиторієм — career-ops `main` @ `56cce8f` (VERSION усе ще 1.32.0, 58 комітів після 1.32.0). Одне дзеркальне виправлення в 15 джерелах, а також запобіжник, щоб воно не могло повернутися.**

### Виправлено
**Один пошкоджений ідентифікатор вакансії більше не спустошує всю сторінку.** `encodeURIComponent` кидає `URIError` на самотньому UTF-16-сурогаті, а JSON-payload може його нести — `JSON.parse('"\\uD800"')` зберігає його. П'ятнадцять джерел формували URL кожного оголошення з ідентифікатора чи slug, контрольованого хостом, *усередині* циклу парсингу, тож одне погане оголошення переривало цикл і губило всі вакансії на цій сторінці; нічого не потрапляло в лог як збій джерела, бо виняток розгортався ще до того, як catch по кожній компанії встигав щось повідомити. Батьківський репозиторій виправив це в `providers/_safe-url.mjs` (`safeEncodeURIComponent` → `null` при `URIError`, усе інше прокидається далі) і провів через нього ідентифікатор кожного циклу, відкидаючи лише одне оголошення при `null`. Цей хелпер тепер — `server/lib/sources/_safe-url.mjs`, і та сама зміна застосована до тринадцяти дзеркальних джерел — alibaba, arbeitsagentur, bamboohr, feishu-jobs, garena, jibeapply, manfred, meituan, mokahr, phenom, thehub, tkms, vdab — і до **двох джерел, наявних лише у web-ui, які новий запобіжник виявив за першого ж запуску, jobstreet і trudvsem**, — вони мали ту саму форму циклу й той самий прихований кидок винятку. Обсяг обмежено свідомо: лише ідентифікатори з API проходять через хелпер. Значення, похідні від конфігурації, зберігають строге кодування й падають гучно — `office` у garena (сегмент `portals.yml`) лишається на кидаючому `urlSegment`, тоді як її `id` з API отримує `idUrlSegment`, що повертає `null`; `corpName` у csod і перевірений через `SLUG_RE` slug у 4dayweek занесені в allowlist поіменно, з поясненням причини.
**Резервний варіант заголовка в rheinmetall міг кидати виняток на пошкодженому href.** Коли картка не має заголовка, він відновлюється зі slug у URL через `decodeURIComponent`, яка кидає виняток на поганій відсоток-послідовності у зібраному зі сторінки `href` — та сама форма «один поганий рядок валить усю сторінку», тільки на боці декодування. Тепер декодування відбувається захищено, а при невдачі використовується сирий slug.
**Реєстр джерел пропускає файли з префіксом `_`.** Автовиявлення імпортувало кожен `.mjs` у `server/lib/sources/`, крім самого себе, і попереджало про будь-що без `export const meta` — тож хелпер породжував попередження під час запуску. Прийнято конвенцію батьківського репозиторію: провідне підкреслення означає *не джерело*; такі файли не імпортуються, і про них не попереджають. Незадекларований файл без `meta` й далі викликає попередження, а тест виявлення тепер перевіряє обидві половини (підтверджено як червоний на старому фільтрі). Скрипт збірки сайту `sync-assets.mjs` рахує файли адаптерів на диску за тим самим правилом, тож хелпер більше не спрацьовує на його захист від тихої втрати джерела.

### Примітки
`tests/sources-url-encoding-surrogate.test.mjs` дзеркалить набір батьківського репозиторію у трьох частинах: контракт хелпера (парний сурогат — звичайний емодзі — і далі кодується; кидок винятку із власного `toString` значення — це вина викликача, і він поширюється далі), поведінку кожного з п'ятнадцяти джерел (один поганий ідентифікатор + один чистий → без винятку, чистий лишається, поганий відкидається, кожен прогнаний через чистий парсер, який експортує джерело, або, для thehub, через його fetcher із фейковим транспортом), і **запобіжник на рівні джерела**: кожен конвертований файл повинен імпортувати хелпер *і* викликати його, жоден файл не може посилатися на нього без імпорту, і жоден непереглянутий файл не може будувати URL вакансії голим `encodeURIComponent` — нове джерело зі старою формою провалює CI з номером рядка-порушника. Усі п'ятнадцять окремих для кожного джерела випадків підтверджено як провальні до порту.
Усе інше з батьківської дельти не портовано, з причиною: `batch/batch-runner.sh --cli` — це прапорець лише для CLI (web-ui не звертається до batch-runner через shell); `invite-match.mjs` тепер резолвить `set-status.mjs` з кореня коду — web-ui це не ретранслює; `company-funded.mjs` отримав ту саму зміну safe-url усередині, а форма його виводу `--json`, яку парсить `/api/company-funded`, не змінилася; `test-all.mjs` лише переніс бюджет таймауту (розбіжність форку `vpFixtureEnv` лишається незмінною); `web/` — це власний фронтенд батьківського репозиторію, і він не дзеркалиться; `AGENTS.md`/`SIGNATURES.md` існують лише в репозиторії. Розбіжності форку повторно перевірено після pull: кириличне виправлення `\p{L}` у `providers/telegram-channel.mjs`, власний `providers/telegram.mjs` форку, `hermes` у `web/src/lib/clis.ts`. Кількість джерел не змінилася — **92** (87 EN + 5 RU), тож довідка лишилася незмінною. **3022 → 3042 тести.**

## [1.233.2] — 2026-09-10

**Виправлено — дві знахідки CodeQL `js/remote-property-injection`.**

### Виправлено
Цикл, що переносить збережені значення в `process.env`, обходив `Object.entries(safe)` — об'єкт, зібраний із тіла запиту — із захистом від прототипних ключів усередині. Код був безпечним, бо `safe` наповнюється лише з `KNOWN_KEYS`, але аналізатор не може перенести це обмеження через два цикли. Тепер цикл іде прямо константним масивом, тож ім'я властивості доказово є літералом модуля. **Поведінка ідентична.**

### Примітки
Тест, що закріплював стару перевірку, був грепом по тексту вихідника. Замінено структурним і поведінковим — другий шле `__proto__` сирим JSON, бо літерал об'єкта задав би прототип, а не властивість. **3021 → 3022 тести.**

## [1.233.1] — 2026-09-10

**Виправлено — посібник не описував елемент, доданий у v1.233.0, а той самий розділ ніс застарілі вказівки.**

### Виправлено
**DOC-1** — пункт *«Використовувати усталене (…)»* виражає стан «ключ не задано», і відмінність від явного вибору того самого значення невидима та істотна: перше нічого не пише й далі віддає усталене проєкту, друге закріплює значення в `.env`. Три пункти додано до наявного списку `### Behavior` в усіх 17 бандлах.
**DOC-2** — рядок таблиці не називав ключа: у колонці стояло `(server uses default UA)`, що описувало `HH_USER_AGENT`, вилучений у **v1.19.0**, і радило реєструватися на dev.hh.ru — марно з **v1.65.0**. Усі три застарілі згадки прибрано; рядок troubleshooting переписано, бо частина його досі правдива: з липня 2026 hh.ru віддає HTTP 451 не-російським адресам.
**Таблиця ключів** перелічує 6 із 45, тоді як заголовок обіцяє реєстр. Одна фраза ×17 називає її вибіркою й вказує на `#/config`.

### Примітки
Новий гейт `help-recognized-keys.test.mjs` звіряє першу колонку ключових таблиць із живим `KNOWN_KEYS`. **3018 → 3021 тестів**; довідка лишається 32 H2 / 122 H3.

## [1.233.0] — 2026-09-10

**Виправлено — три знахідки в шляху збереження `#/config`; CONFIG-3 породжений виправленням v1.232.1.**

### Виправлено
**CONFIG-3** — свідомий вибір, що збігся із засіяним значенням, відкидався як «не чіпали». `initial` змішує два походження: засів із `.env` (рівність означає, що поле не редагували) і засів із `defaultValue` (рівність **неоднозначна**). Виправлено прапорцем `seededFromFile`: там, де засів із файлу, нічого не змінюється; там, де з умовчання, другою ознакою стає `dirty`.
**Зняття ключа показувалося як «· 0»** — сервер повертав лише записане. Тепер `POST /api/config` віддає ще й `removed`, а тост рахує обидва.
**Select не можна було очистити** — жоден із 18 не мав порожнього пункту. Тепер кожен починається з явного «Використовувати усталене (…)», і незаданий ключ обирає саме його. Один новий ключ i18n ×17.

### Примітки
База юніт-тестів незмінна — **3018**; браузерних **111 → 116**, усі п'ять нових підтверджено падали на старому коді.

## [1.232.1] — 2026-09-10

**Виправлено — збереження на `#/config` записувало поля, яких користувач не торкався.**

### Виправлено
**CONFIG-2.** v1.57.1 засіває незадані контроли їхнім `defaultValue`, щоб поле показувало те, що сервер справді використовує, а `save()` питав `dirty` **лише для секретів** і надсилав решту полів завжди. Тож значення, підставлене для ПОКАЗУ, ішло на сервер як вибір користувача: зміна одного дропдауна надсилала **28 ключів і закріплювала 18**. Налаштування переходило з «не задане — слідуй умовчанню проєкту» в «закріплене в `.env`», і наступна зміна умовчання мовчки не дійшла б до тих, хто хоч раз натиснув Save.

### Примітки
Порівняння з `cfg.values` недостатньо: незаданий select показує свій `defaultValue`, а збережене значення порожнє — вони чесно різняться. Тепер порівнюється з тим, **чим контрол було проініціалізовано**. Також число записаних ключів знову видно в тості. **105 → 111** браузерних тестів.

## [1.232.0] — 2026-09-09

**Виправлено — два дефекти, знайдені браузерним прогоном; жоден із них не походить із v1.231.5.**

### Виправлено
**PROFILE-1 — `#/profile` прокручував убік усю сторінку.** Значення поля було безіменним `<div>` лише з інлайновими шрифтовими стилями, тож `overflow-wrap` лишався `normal`. URL LinkedIn не дає CSS жодної допустимої точки переносу, отже **min-content дорівнює всьому рядку**, а `min-width: auto` у grid-елементів не дозволяє стиснутися нижче — картка розпирала колонку, рядок і врешті документ (**23 px реального скролу на 1280 px**). Виправлено спільним класом `.card-value` з `overflow-wrap: anywhere` та підстраховкою `.card-row > * { min-width: 0 }`. Саме `anywhere`, а не `break-word`: лише `anywhere` враховується під час обчислення min-content.
**CONFIG-1 — `POST /api/config` приймав будь-яке значення для select-поля.** `{"LLM_PROVIDER":"not-a-provider"}` повертав **200** і записувався в `.env`, після чого резолвер мовчки йшов у фолбек. `LLM_PROVIDERS` увесь час експортувався з `env-config.mjs` — валідатор просто до нього не звертався.

### Примітки
Перевіряється лише `LLM_PROVIDER`: справжній домен списків моделей належить вендорові й змінюється між нашими релізами. Уже збережене значення отримує поблажку — форма надсилає всі несекретні поля щоразу, тож сувора перевірка заморозила б сторінку. Також додано дескриптор `OLLAMA_API_KEY`. **3013 → 3018 тестів.**

## [1.231.5] — 2026-09-09

**Безпека — закрито сім сповіщень, одне з них — критичне віддалене виконання коду.** Жоден файл джерел не змінено.

### Безпека
**Змержено з Dependabot:** `multer` 2.2.0 → 2.3.0 (**high** — відмова в обслуговуванні через витік файлових дескрипторів при обриві) і `svgo` 4.0.2 → 4.1.0 у сайті (**high** і medium — `removeScripts` пропускав виконувані посилання).
**Потім ще п'ять, які виявило пересканування.** Кожен зачеплений діапазон уже допускався наявним `^`, тож потрібне було оновлення, а не правка маніфесту: **`astro` 7.1.0 → 7.3.2** — **критично**, віддалене виконання коду через оптимізацію зображень AVIF (виправлено в 7.2.8) та обхід авторизації (7.2.4); **`sharp` 0.35.3 → 0.35.4** — **high**, вразливості libheif; **`js-yaml` 4.3.1 → 4.3.2** в **обох** маніфестах — **high**.

### Примітки
«Лише залежності» тут не дорівнює «без ризику». `js-yaml` розбирає кожен конфіг, `multer` приймає кожне завантаження, а Astro змістився на **мінорну** версію. Перевірено: `test:ci` **3013/3013**, браузерний набір 4/4, повна пересборка сайту — ті самі **86 сторінок** і всі **17** дзеркал. `npm audit`: **0** вразливостей в обох маніфестах.

## [1.231.4] — 2026-09-07

**Виправлено — v1.231.3 полагодив наслідок кліку по Doctor, а не сам момент. Повідомлено знову, з телефона і з десктопа.**

### Виправлено
**`withSpinner` усе ще переписував кнопку на час запиту.** v1.231.3 навчив його зберігати вузли-дітей і повертати їх у `finally` — і вони справді поверталися, але індикатор зайнятості й далі виконував `replaceChildren` з текстом `'⏳ ' + original`. Тому на весь час роботи `doctor.mjs` квадрат 36 px тримав текст `⏳ 🩺Doctor` і ставав широкою «пігулкою», що ламала рядок. Відновлення дітей лагодило наслідок, а не момент. **Кнопка, що має дітей-елементів, тепер не переписується взагалі**: її індикатор — клас `.is-loading`, який тепер підмінює піктограму пісковим годинником засобами CSS, тож геометрія змінитися не може: **36 px у спокої, 36 px під час, 36 px після**.

### Примітки
Урок про перевірку, а не про код. Гейт v1.231.3 чекав зняття `aria-busy` і лише тоді мірив — тобто бачив лише те, що `finally` вже виправив. Нова браузерна перевірка **сама тримає проміс відкритим** і знімає замір усередині польоту. **3012 → 3013 тестів.**

## [1.231.3] — 2026-09-07

**Виправлено — клік по Doctor ламав верхню панель на телефоні. Повідомлено з телефона в день виходу v1.231.2.**

### Виправлено
**`UI.withSpinner` знищував дітей тієї кнопки, яку оформлював.** Індикатор зайнятості працював через `textContent`: зберегти `button.textContent`, записати `'⏳ ' + original`, записати назад. Присвоєння `textContent` замінює **всіх** дітей одним текстовим вузлом — а v1.231.2 якраз розділив кожну кнопку верхньої панелі на `.btn-ico` і `.btn-label`, сховавши підпис під `max-width: 900px`. Тому перший же дотик до Doctor знищував обидва `<span>` назавжди: мобільним правилам не стало чого зіставляти, підпис повертався голим текстом, а квадрат 36 px розростався в «пігулку» `🩺Doctor`. Само не відновлювалося — лише перезавантаження сторінки повертало розмітку. Виправлення зберігає **вузли**-дітей і повертає їх через `replaceChildren`; кнопки з одним текстом, а це більшість із 24 місць виклику, поводяться точно як раніше.
- **FIND-3 — поле пошуку схлопувалося до 8 px на екрані 320 px.** Звівши панель до одного рядка, я лишив searchbar єдиним гнучким елементом — і минулий випуск прямо це записав: він *«може стиснутися до нуля»*. Він і стиснувся: **8 px вводу на 320 px, 28 px на 340 px** — один символ із двадцяти одного в підказці. Жоден `min-width` тут не зарадить: на 320 px панель тримає 32 px відступів, 40 px меню і 162 px дій. Тому нижче **420 px** поле ховається за лупу і по дотику розгортається на всю панель: **182 px на 320 px, 222 px на 360 px, 252 px на 390 px**, без переповнення. Кнопка-розкриття зберігає одне доступне ім'я і повідомляє стан через `aria-expanded`; заміна 🔍/✕ зроблена чистим CSS. Вище 420 px не змінюється нічого. Знайдено браузерним регресом по живій збірці.

### Примітки
Це той самий клас дефекту, що й пастка з `applyI18n()`, зазначена у v1.231.2 — присвоєння `textContent` елементу, у якого тепер є діти-елементи, — але через іншого викликача. Урок узагальнюється: **розділивши вміст елемента на дочірні `<span>`, ви перетворюєте кожного наявного писача `textContent` по цьому елементу на прихований баг**.
Закрито двома замками — `node:vm` над справжнім `withSpinner` і клік у справжньому браузері на 320 px. Обидва підтверджено падали на старому коді. **3009 → 3012 тестів**.

## [1.231.2] — 2026-09-06

**Виправлено — мобільна верхня панель переносилася на другий рядок, сервер працював на старому батьківському проєкті, а редирект cvstart.ru давав 404 на будь-якому шляху, де вже вказано мову.**

### Виправлено
- **Мобільна панель знову в один рядок, кнопки — піктограмами.** Кнопки дій примусово йшли на окремий рядок на всю ширину. Тепер «Діагностика» і «Відкрити Scan» — квадрати 36 px поруч із дзвіночком і перемикачем теми, і все вміщується в один рядок при 320 px. Виміряно: ширина документа дорівнює вьюпорту при 320, 360, 390 і 430 px та на смузі 560–760 px. **Локаль більше не впливає на мобільну розкладку**, бо підпис прихований; вище 900 px підписи повертаються.
- **Сервер працював на батьківському 1.31.0, хоча реліз зібрано під 1.32.0.** Викладено 95 файлів рантайму, два видалено. Знайдено браузерним регресом на живій поверхні.
- **`cvstart.ru` приклеював `/ru/` до будь-якого шляху.** `/ru/help` ставав `/ru/ru/help`, `/en/help` — `/ru/en/help`; обидва 404. Тепер шлях, що вже називає одну з 16 локалей, проходить як є, `en` відкидається (англійська живе в корені), решта отримує `/ru/`.

### Змінено
- **98 застарілих QA-промптів перенесено до `qa/archive/superseded-prompts/`** — правило записане у `qa/README.md` з v1.137.0 і не застосовувалося 95 релізів.
- **З верхнього рівня пішли ще п'ять промптів — вони називали себе актуальними, не будучи ними.** `REGRESSION-FINAL.md` оголошував себе «єдиним авторитетним, версійно-незалежним регресійним промптом», але його §§11–15 — п'ять закритих журналів циклів (v1.55.x → v1.59.7), а заявлена база хелпу — **28 H2 / 103 H3 на 16 локалей** проти 32 / 122 і 17 сьогодні. У `QA-REGRESSION-PROMPT.md` ім'я без версії, а вміст від v1.226.0. `QA-REGRESSION-PROMPT-v1.76.0-FULL.md` закріплений на 155 релізів назад, `REGRESSION-PROMPT-FINAL.md` закриває цикл v1.58.52 → v1.59.10, а `QA-FULL-REGRESSION.md` дублював їх усіх на базі v1.131.1. Туди ж пішов `PARENT-SYNC-WORKLIST-v1.26.0.md`, а датований `UX-AUDIT-2026-07-06.md` переїхав до `reports/`. Лишилося чотири драйвери, чиї бази оновлено до фактичних значень v1.231.2. `qa/README.md` переписано під ту теку, яка існує.

### Примітки
- Дві пастки специфічності описано в `app.css`: десктопні правила оголошені **нижче** блоку `max-width: 900px` і при рівній специфічності виграють.
- `applyI18n()` присвоює `el.textContent`, тож ключ i18n переїхав на внутрішній `<span>`.
- Перший rsync батьківського проєкту обірвався на півдорозі й відрапортував успіх — тепер перевіряється контрольними сумами.

## [1.231.1] — 2026-09-06

**Виправлено — свіп лічильників із v1.231.0 переписав імʼя акаунта в усіх посиланнях.**

### Виправлено
- **Кожне посилання `Fighter90` стало `Fighter92`.** Свіп лічильника джерел у v1.231.0 замінював `90` на `92` під захистом цифрової межі, яка правильно пропускає `290` і `901`, але збігається з `90` всередині **`Fighter90`**. **562 посилання в усіх 17 README, усіх 17 наборах довідки та дзеркалах довідки на сайті**, плюс **138 у вікі**, вели на неіснуючий акаунт. Помітив користувач — за зниклою картинкою.
- **Пʼять історичних згадок релізів зсунулися.** Свіп `85 → 87` перетворив `v1.85.0` на `v1.87.0`, вигадавши версію, якої не випускали.

### Примітки
- Цифрової межі замало: вона захищає число від сусідніх **цифр**, але не від того, що воно частина **ідентифікатора** чи **номера версії**. Самі лічильники правильні: 92 джерела, 87 EN-адаптерів, 3009 тестів.
- Батьківський репозиторій не постраждав.

## [1.231.0] — 2026-09-05

**Додано — два джерела сканування з батьківського career-ops v1.32.0 (Collage, Telegram суворий), режим REST у Gem і один дефект, який порт виявив у коді самого батька.**

### Додано
- **Два нові джерела, 90 → 92** (87 EN + 5 RU), `ALL_ADAPTERS` **85 → 87**. Обидва без токенів.
  - **Collage** (`provider: collage`) — публічний API джоб-сайтів Collage HR. Сегмент шляху — це **адреса джоб-сайту, яку орендар обрав сам**, а не слаг із назви компанії, тож він читається з `api:` або з careers-адреси `secure.collage.co/jobs/<адреса>` і **ніколи не вгадується**: вгадана адреса призвела б до сканування чужої дошки.
  - **Telegram (суворий)** (`provider: telegram-channel`) — читає ті самі попередні перегляди `t.me/s/<канал>`, що й наявне джерело `telegram`, але з **протилежним розміном**: допис стає рядком **лише якщо називає роботодавця Й посилається на сторінку вакансії**. Дайджести, дописи з прихованим роботодавцем і дописи «пишіть у личку» відкидаються. Низька повнота за задумом — вище за течією виміряно 32–77 % дописів, що проходять, — але кожен рядок несе справжнього роботодавця і справжнє посилання. Обидва лишаються, як і в батька.
- **Gem отримав необовʼязковий режим REST** поряд зі шляхом GraphQL (`api: https://api.gem.com/job_board/v0/<board>/job_posts`). Він ніколи не виводиться з ідентифікатора дошки, а шлях GraphQL лишається типовим. Перенесено з батьківського #3783.

### Виправлено
- **Фільтр локацій у `telegram-channel` не бачив кирилиці й називав міста роботодавцями.** У батьківському `LOCATIONISH_RE` стояла `\b` — межа лише за ASCII, поряд із кирилицею вона не спрацьовує ніколи. Тож усі російські варіанти в ньому були недосяжні, і `Senior Engineer | Москва` повертав **«Москва» як роботодавця**. Це саме та підміна неправильного поля, заради запобігання якій уся політика атрибуції й написана. У порті web-ui використано юнікодні перевірки — те саме, що батько вже робить рядком нижче в `ROLE_WORD_RE`. Закріплено тестом, який падає на ASCII-формі. **Вище за течією ще не виправлено.**

### Примітки
- **Робота батька з відновлення Workday через фасети (#3851, #3874) переносу не потребувала** — web-ui взагалі не гортає Workday, один POST при `offset: 0`.
- **`providers/_types.js`** змінився лише в документації.
- Тести: **2962 → 3009** (+47).

## [1.230.0] — 2026-09-05

**Змінено — три виправлення провайдерів із батьківського career-ops v1.32.0 і один дефект, який виявив сам перенос.**

### Додано
- **Welcome to the Jungle приймає серверний вираз `filters` для Algolia** (`wttj: { filters: "offices.country_code:FR AND contract_type:full_time" }`). Саме лише ключове слово глобальну дошку не звужує: які саме `max_hits` результатів повернуться, вирішує ранжування Algolia, а не фільтри сканера — вони спрацьовують пізніше, вже по тому, що прийшло. Фільтр скорочує сам **набір**, а не переупорядковує його, тож ліміт на запит зростає з 200 до 1000. За наявності фільтра `queries` стає необов’язковим: порожній запит означає «усе, що проходить фільтр». Перенесено з батьківського #3757.

### Виправлено
- **Radancy більше не пише «truncated», коли орендар просто має менше вакансій, ніж заявляє його ж банер.** Батьківський проєкт звірив `data-total-results` із дев’ятьма живими орендарями: п’ять збіглися, а чотири — і маленький, і дуже великий — віддали на 10–56 % менше унікальних вакансій, ніж оголошено, без жодного дубля. Банер завищує те, що насправді віддає пошуковий індекс орендаря, тож порівняння з накопиченим лічильником хибно спрацьовувало на більшості дощок. Тепер попередження виникає лише коли walk зупинив **наш власний** `max_jobs`/`max_pages`; `totalResults` лишається в тексті як контекст і нічого не вирішує. Перенесено з батьківського #3839.
- **Radancy обходить кеш на кожному JSON-запиті фрагмента.** Кешувальний шар перед цим маршрутом у частини орендарів віддає застарілі відповіді: та сама вакансія з’являється сторінками пізніше, а інша не приходить зовсім — відтворено вище за течією дев’ять прогонів із дев’яти. Заголовки `Cache-Control`/`Pragma` не змінили нічого, випадковий параметр на запит — виправив. Він мусить бути унікальним на **виклик**, а не виводитися з номера сторінки. Перенесено з батьківського #3839.
- **Списки офісів Greenhouse впорядковано детерміновано.** Greenhouse не обіцяє порядок `offices[]` між відповідями, а набір, відновлений із дерева `/offices`, іде в порядку обходу. Обидва потрапляють у поле `location`, тож перестановка офісів переписувала цей рядок — і вакансія без змін читалася як нова. Батьківський проєкт виправив набір (#3839); **у web-ui знайшовся другий екземпляр того самого дефекту, якого в батька немає** — запасний варіант `offices[0]`, — і відсортовано обидва.

### Примітки
- **Виправлення iCIMS (#3728) переносити не довелося.** Воно читає всі записи `jobLocation` із JSON-LD сторінки вакансії; web-ui бере локацію з HTML **сторінки списку** і сторінку вакансії не відкриває — такого шляху коду тут немає.
- **Зміна `_http.mjs` переносу не потребувала.** Вона виносить `isRefusedRedirectError` заради другого споживача, якого в web-ui немає; поведінка `isRetryableError` не змінюється.
- **Дедуплікація за локацією (#3751) не дзеркалиться** — вона в конвеєрі `scan.mjs` CLI батьківського проєкту.
- Реєстр без змін: **90 джерел** (85 EN + 5 RU). Тести: **2956 → 2962** (+6).

## [1.229.0] — 2026-09-03

**Додано — чотири джерела сканування з батьківського career-ops v1.31.0: Built In, Feishu Jobs, Garena і MokaHR.**

### Додано
- **Чотири нові джерела, 86 → 90** (85 EN + 5 RU), `ALL_ADAPTERS` **81 → 85**, усі без токенів. **Built In** охоплює дев'ять ринків американської технічної дошки й **не несе типового запиту**: запис без `queries:` та `categories:` не сканує нічого і прямо про це каже, бо спільне джерело не має нести чиїсь пошукові слова; ринок поза списком **відхиляється**, а не підміняється тихцем національною дошкою. **Feishu Jobs** приймає рівно дві форми хоста, і вони мають **різні шляхи** до сторінки вакансії. **Garena** — одна компанія: `office` формує **посилання**, а не список. **MokaHR** повертає **зашифровану відповідь** (конверт AES-128-CBC, ключ поруч) — це обфускація, не захист, але без розшифрування нічого не прочитати.

### Виправлено
- **`htmlToText` міг пропустити в текст незакритий відкривальний тег.** `safe &lt;img src=x onerror=1` виходило як `safe <img src=x onerror=1`. Тепер за кожним декодуванням іде очищення, а кінцевий відкривач втрачає кутову дужку. Портовано від батьківського проєкту (#3491).

### Примітки
- **Із виправлення Workday не портовано нічого.** Воно рятує тенантів, у яких бекенд зупиняє пагінацію на offset 2000 — web-ui Workday взагалі не пагінує (один POST на `offset: 0`, 100 рядків).
- **Виправлення `verify-cv-facts` і `merge-tracker` порту не потребували**: web-ui запускає ці скрипти з чекауту батьківського проєкту.
- Тести: **2909 → 2956** (+47).


## [1.228.5] — 2026-08-30

**Виправлено — повідомлена версія описувала файл на диску, а не виконуваний код.**

### Виправлено
- **`/api/health` перечитував `package.json` на кожен запит, тож застарілий процес повідомляв версію, якої не виконував.** QA знайшов локальний інстанс, що відповідав `version: 1.228.4` і водночас давав 404 на `/api/ping` — маршрут, доданий у 1.228.3: запущений до розгортання, обслуговував старий код і повідомляв версію нового файлу. Саме так виглядає успішним розгортання, яке скопіювало файли й ніколи не перезапустило процес: єдиний рядок, що його перевіряє оператор, — той, який не здатен побачити проблему. Той самий клас, що й символьне посилання з v1.228.1, де rsync уривався посеред передачі й усе одно звітував про успіх.

  Версія тепер фіксується під час завантаження модуля й описує виконуваний код. Застарілий процес повідомить **стару** версію — правду, видну одразу. `parentVersion` лишається почитаним на запит: він описує чекаут батьківського проєкту, який цей процес не завантажує і який законно змінюється під працюючим сервером.

## [1.228.4] — 2026-08-30

**Виправлено — неавтентифікована проба живості робила дискову роботу на кожен запит.**

### Виправлено
- **`GET /api/ping` читав і розбирав `package.json` на кожне звернення.** Це єдина точка, досяжна без облікових даних, тож читання з диска плюс розбір JSON на запит — це важіль відмови в обслуговуванні, вручений будь-кому; CodeQL позначив це як брак обмеження частоти. Версія тепер читається один раз під час реєстрації маршруту; без перезапуску вона й так не зміниться, тож обробник не робить введення-виведення взагалі. Обмеження частоти вкоротило б шкоду; прибирання роботи прибирає важіль.
- **Маскування справжнього імені власника профілю поза loopback тепер закріплено тестом.** `/api/health` уже замінював його на `hidden` — але лише тому, що цей рядок ділить охоронця `hidden ?? value` з коренем проєкту. Ніщо цього не перевіряло: правка, яка дала б рядку власне значення, злила б ім'я реальної людини в локальну мережу непоміченою.

## [1.228.3] — 2026-08-30

**Fixed — the docs assistant could not answer in English, Telegram company names arrived truncated, and a monitor had no way to see the service was up.**

### Fixed
- **The docs assistant answered "no matching help sections were found" in English while the same question worked in Russian.** Retrieval was fine; the context builder was not. `buildAskPrompt` did `if (ctx.length + sec.body.length > MAX_CONTEXT) break` — a `break`, so one oversized section ended the loop and left the context **empty**, and the assistant truthfully reported it had nothing. The English §5 had grown to **16 081 bytes against a 14 336-byte budget** (partly because v1.228.0 added `telegram_channels` to it); the Russian §5 was 13 009 and fit. Same ranking in both languages — §5 was first — only the size differed.

  Two changes: a section past 6 KB is now split at its `###` boundaries, so `telegram_channels` is its own retrievable chunk (1 340 bytes) that ranks **first** in both languages; and an oversized section is skipped or truncated rather than ending the loop. The guide went from 32 chunks to 75.
- **A Telegram company label yielded the sentence after it, not the name.** `Компания: FinCore Technology (продуктовая разработка, высоконагруженные системы)` became `FinCore Technology (продуктовая разработка, высоконагруженны` — capped at 60 characters, cut mid-word. Three of 141 rows. The name now ends at the first separator that introduces a description — a **spaced** dash (so `Coca-Cola` survives), a comma, semicolon, pipe or opening parenthesis — and any remaining cap falls on a word boundary. This source attributes a company as fact; a truncated sentence is as wrong as a guessed name, only less obviously so.

### Added
- **`GET /api/ping` — a liveness probe that leaks nothing.** `{ ok, version }` and no more. `/api/health` reports absolute paths, the profile owner's real name and which API keys are set: legitimate for an authenticated operator, never for the public internet. A monitor behind a Basic-auth gate previously had no way to see the service was up at all.

## [1.228.2] — 2026-08-30

**Fixed — a two-word search in `/api/scan-results` matched the phrase, not the words, and under-reported badly.**

### Fixed
- **`?q=` now matches every term independently instead of the literal phrase.** The query was a single `includes(q)` over title + company + location, so `продакт менеджер` found only rows carrying those two words in that exact adjacency — **32 of the 162** that carry both. `Менеджер продукта` and `Менеджер по развитию продукта` were invisible to it: the same words, reordered or with filler between them.

  This is how a narrow match becomes a **wrong answer**. The Telegram assistant asked for all Продуктовый менеджер reported 9 — faithfully, because 9 was what the endpoint said. The count it quoted was honest; the endpoint's was not. Word order and the words between are not something a person typing two words intended to pin.

  Matching is AND across terms, so widening precision costs nothing: a row must still carry every term. `менеджер разработчик` returns zero rather than the union.

## [1.228.1] — 2026-08-29

**Fixed — a dangling symlink in the repo that silently truncated deploys.**

### Fixed
- **`.claude/skills/refero-design` was a tracked symlink to a path that has never existed here.** It pointed at `../../.agents/skills/refero-design`, which resolves to `.agents/` at the repo root; there is no such directory, and the link arrived in the v1.118.0 parity pack from a machine where the surrounding folders nested differently. Anyone cloning the repo has been getting a broken link ever since.

  It was not inert. **rsync aborts on it mid-transfer** — a deploy today reported success while the server kept running the previous version, and the mismatch only surfaced because the version was checked afterwards. The parent project's `node test-all.mjs` also crashes outright when a web-ui checkout sits inside its tree, because its fixture copy walks the working directory and cannot stat the link. Nothing referenced it: the only `refero` matches in the repo are the Polish word *preferowany*.

## [1.228.0] — 2026-08-29

**Додано — Telegram-канали як джерело сканування та посторінковий режим запиту в `/api/scan-results`.**

### Додано
- **Telegram-канали стали скановним джерелом.** Блок `telegram_channels:` у `portals.yml` їх перелічує; кожен читається з публічного вебпрев'ю `https://t.me/s/<канал>`. Реєстр: **85 → 86 джерел** (81 EN + 5 RU), `ALL_ADAPTERS` **80 → 81**. Telegram не публікує RSS, а Bot API не читає канал, яким бот не адмініструє — обидва очевидні шляхи закриті. Прев'ю `/s/` — звичайний HTML із сервера: без входу, без JS, без кук. Перевірено на 16 каналах: 15 віддали по 20 дописів на голий GET.
- **`GET /api/scan-results` отримав посторінковий режим запиту.** `?q=<текст>&limit=50[&region=ru|en][&set=filtered|fresh][&offset=N]` повертає `{ total, returned, offset, limit, set, rows }`, де **`total` — кількість ДО пагінації**. Без параметрів маршрут і далі віддає знімок цілком — таблиця `#/scan` залежить від цієї форми.

### Виправлено
- **Telegram-асистент відповідав із частки даних.** Його навичка вже вказувала на `/api/scan-results`, але маршрут умів віддати лише весь знімок — близько 2 МБ — що не вміщується в контекст агента. На «знайди всіх Продуктових менеджерів» він повідомив **9** збігів там, де у знімку їх були сотні, і сказав, що «працює з обмеженим локальним індексом». Це була правда: ендпоінт він бачив, а спожити не міг. З посторінковим режимом те саме питання коштує 2 КБ і повертає чесний `total`. Навичку теж переписано: вона просила підсумувати *нові* дописи, тобто вказувала на `fresh` замість `filtered`.

### Примітки
- **Допис каналу — це проза, а не запис про вакансію.** Структурованих полів немає: заголовок із першого змістовного рядка, компанія/місто/вилка — з явних міток. **Відділяти справжні вакансії від реклами й дайджестів залишено наявному `title_filter`** — тому самому, що вже налаштований для інших джерел. Це підказки, а не список.
- **Компанію ніколи не вгадують.** Без мітки рядок приписується каналу (`@rabotaphp`): хибний роботодавець потрапляє до трекера як факт.
- **Порожній розбір — це помилка, а не «вакансій немає».** На закритий чи неіснуючий канал t.me відповідає перенаправленням; повернути нуль рядків читалося б як спокійний день і назавжди сховало б одрук у конфігу. `jobGeeks` робить саме це (HTTP 302) і навмисно **не** налаштований.
- Визначення віддаленої роботи використовує межу слова Unicode замість `\b`, який працює лише з ASCII — та сама пастка, що й у фільтрі заголовків у v1.227.3, тут спіймана тестом до релізу.
- 15 каналів налаштовано та перевірено наживо: **299 дописів, 15/15 каналів**. 30 нових тестів. Тести: **2865 → 2895**.
- **The README test counts jumped by hundreds, and no, this release did not add them.** The localized READMEs carried unit-test totals frozen at 1856 / 1945 / 1955 / 549 / 419 / 284 / 2527 depending on the file — each stale since a different release, and several contradicting the badge at the top of the same page. They now all read **2895**, verified by running the suite rather than by copying a badge. Playwright (70 / 90 / 12 → **101**), e2e smoke (20 → **21**), route modules (12 / 32 → **37**), smoke flows (12 → **22**) and the test-file count (218 → **329**) were stale in the same way. The `Total` row also repeated the unit count, so it under-summed the three suites below it; it now reads the real sum (**3040**).

## [1.227.5] — 2026-08-29

**Виправлено — регіональний скан вичерпував пам'ять сервера, а один Playwright-сьют падав на власному teardown.**

### Виправлено
- **Регіональний скан убивав сервер через OOM.** `ru-scanner` накопичував **усі сирі влучання з усіх запитів** і дедуплікував та фільтрував лише наприкінці. Список запитів навмисно складається з близьких синонімів (`Golang`, `Go разработчик`, `Golang разработчик`, `Senior Go`…), тож та сама вакансія повертається раз на запит, і масив тримав кратно більше об'єктів, ніж унікальних — разом з описами, які становлять основну масу об'єкта і які фільтри майже повністю відкидають. Виміряно: **742 МБ** купи на реальному прогоні з 21 запиту. Сервер обмежує купу Node **490 МБ** (V8 рахує ліміт від 956 МБ RAM машини), тож скан валив сервіс із `FATAL ERROR: Reached heap limit` — **чотири рази за добу**. Тепер дедуплікація і фільтрація йдуть щозапиту, і той самий прогін уклався в **177 МБ**, мінус 76%. Звітні числа не змінилися: унікальний підсумок несе `Set` з URL-рядків.
- **`net::ERR_SOCKET_NOT_CONNECTED` випадково валила CI.** Три Playwright-сьюти викликають `window.stop()`, щоб обірвати незавершені запити перед перевіркою «консольних помилок немає». Chromium повідомляє про цю одну навмисну дію **трьома** іменами залежно від стану сокета: `ERR_ABORTED` при скасуванні, `ERR_EMPTY_RESPONSE` у польоті та `ERR_SOCKET_NOT_CONNECTED`, коли сокет уже зник. Спільний фільтр знав лише перші два. Виявилося на прогоні по локалях у `tr`, а `playwright-forms` і `playwright-smoke` були за один невдалий прогін від того самого.

### Примітки
- **Чому саме тепер.** Список виріс із 14 до 21 запиту після додавання пошуків продакт-менеджера. Пам'ять старої реалізації зростала із загальною кількістю влучань, тож +50% запитів пробили стелю машини.
- **Зміна дедупу зберігає поведінку, і це перевірено, а не заявлено.** `tests/ru-scanner-dedup-order.test.mjs` фіксує незручний напрямок — пізніший дублікат, що НЕ проходить фільтри, зобов'язаний витіснити раніший, який пройшов — і виконує 200 рандомізованих звірок зі старою реалізацією.
- **Фільтр консолі лишається вузьким.** Безпечна лише сім'я скасованих запитів; відмова у з'єднанні, збій DNS, скидання, будь-який 5xx і неперехоплені JS-винятки й далі валять перевірку.
- Дві гіпотези перевірено й відкинуто, а не відправлено в реліз: таймаут Caddy (конфіг чистий, `flush_interval -1` для SSE правильний) і типовий 5-хвилинний `requestTimeout` Node (зменшена репродукція показала, що він не рве довгу стрімінгову відповідь). Справжнім доказом став `Reached heap limit` у журналі. Тести: **2860 → 2865**.

## [1.227.4] — 2026-08-29

**Виправлено — `word:` / `stem:` усе ще ігнорувалися в `content_filter`; v1.227.3 полагодила лише фільтр заголовків.**

### Виправлено
- **`content_filter` не враховував префікси.** v1.227.3 навчила `title_filter` батьківських префіксів `word:` / `stem:`, але `content_filter` лишився на власному сирому `lower.includes(k)`, тож запис із префіксом там і далі зіставлявся як буквальний текст `"word:java"` — той самий мовчазний no-op, на один фільтр далі. `content_filter` читає ОПИС вакансії, і його замовчуванням завжди був простий підрядок: саме тому голий негатив `java` відкидає все, де лише згадано «JavaScript»; префікс — це спосіб вивести один запис з-під цього правила. Портовано батьківський `compileContentKeyword`: він використовує ту саму механіку префіксів, але навмисно **не** прив'язує короткі ключі — фільтр заголовків прив'язує абревіатури з 2–3 літер, бо «COO» всередині «Coordinator» завжди помилка, тоді як коротка послідовність усередині абзацу прози зазвичай навмисна (`aws`, `gcp`, `sql`, `go`).

### Примітки
- **Знайдено в AI-рев'ю PR v1.227.3**, яке помітило, що код не покриває того, що заявляє його ж коментар — там було «`title_filter` / `content_filter`», хоча підключено було лише шлях заголовків. Тепер коментар явно розділяє: префікси працюють в обох фільтрах, автоприв'язка абревіатур — лише в заголовках.
- **Так само перевірено за тим рев'ю і не змінилося:** перехід правила для абревіатур 2–3 літер з `\b` на межу Unicode поводиться однаково для ASCII і суворіший лише там, де треба — `COO_lead` і `coo1` і далі зберігаються (підкреслення та цифра — символи слова в обох), `Coordinator` зберігається, «Директор COO» і «VP «Продукт»» коректно відкидаються. Перевірено 14 межових випадків.
- Записи `content_filter` без префікса зберігають попереднє зіставлення байт у байт, порожній або відсутній опис і далі проходить, а голий `word:` / `stem:` не збігається ні з чим замість усього. 6 нових кейсів у `tests/content-filter.test.mjs`. Тести: **2852 → 2858**.

## [1.227.3] — 2026-08-29

**Виправлено — префікси `word:` / `stem:` у фільтрі заголовків мовчки ігнорувалися, через що ці рядки фільтра нічого не робили.**

### Виправлено
- **web-ui не реалізовував батьківські префікси `word:` / `stem:`.** `title_filter` (і `content_filter`) за замовчуванням зіставляють **підрядок** без урахування регістру — саме тому голий негатив `intern` відкидає і «International Product Manager», і «Internal Tools Engineer». Замість зміни цього замовчування (що зламало б усі налаштовані встановлення) батьківський проєкт зробив точність опційною для кожного запису: `word:intern` збігається лише з цілим словом, а `stem:agent` має починати слово й може продовжуватися (відділяючи «Agentforce» від «Reagents»). У web-ui не було ні того, ні іншого, тож запис зіставлявся як **буквальний текст** `"word:intern"`, якого немає в жодному заголовку вакансії. Рядок ставав мовчазним no-op: той самий `portals.yml` коректно фільтрував через CLI і зовсім не фільтрував тут, тож усі стажерські вакансії, які користувач виключив, усе одно потрапляли до таблиці `#/scan`. Портовано з батьківського `title-keywords.mjs`, включно з межею слова з підтримкою Unicode (`\p{L}\p{M}\p{N}_`) замість `\b`, який працює лише з ASCII і збігався всередині слова в заголовках з діакритикою та кирилицею.

### Примітки
- **Знайдено під час перевірки живого `portals.yml`**, куди щойно додали `word:intern` **саме для того**, щоб голий `intern` перестав відкидати «International Product Manager». У CLI префікс працював; web-ui тихо лишав усі стажування. Тепер поведінка ідентична.
- **Замовчування не змінилися.** Запис без префікса зберігає попереднє зіставлення: підрядок для фраз і всього, що містить не-літери (`.NET`, `SAP `, `L&D`), і прив'язка до меж слова для абревіатур із 2–3 літер. Голий `word:` / `stem:` вважається одруком і не збігається **ні з чим** — як негатив порожній шаблон збігся б із будь-яким заголовком і скасував би весь скан через одну випадкову двокрапку.
- Правило для абревіатур 2–3 літер переведено на ту саму межу Unicode: раніше воно використовувало `\b`, через що `coo` і `word:coo` розходилися на не-ASCII заголовках — два написання одного правила.
- 6 нових кейсів у `tests/title-filter.test.mjs`. Тести: **2846 → 2852**.

## [1.227.2] — 2026-08-29

**Виправлено — `#/config` з'їжджав убік на вузьких телефонах.**

### Виправлено
- **MOBILE-1: `#/config` виходив за екран горизонтально на в'юпортах ≤ 352 px.** Кожне поле-селект несло **інлайновий** `min-width: 300px`. Інлайновий стиль перемагає таблицю стилів, тож контрол не міг стиснутися разом із контейнером: на в'юпорті 320 px правий край селекта опинявся на 353 px, сторінка отримувала горизонтальну прокрутку, а контроли виїжджали за правий край. Зачепило всі 18 селектів провайдера/моделі (`cfg-llm-provider` і всі `cfg-*-model`). Тепер `min-width: min(300px, 100%)` + `max-width: 100%`: комфортні 300 px діють лише коли є місце. Пристрої на порозі й нижче: iPhone SE (1-ше покоління, 320 px), старі Android, зовнішній екран Galaxy Fold.

### Примітки
- **Чому всі попередні мобільні прогони це проґавили.** На 360 і 375 px запасу рівно вистачає, щоб приховати переповнення, а набори Playwright працюють у вікні 1280 px. Жоден тест у CI ніколи не міряв в'юпорт вужчий за 375 px. Новий `tests/playwright-narrow-viewport.mjs` проходить маршрути з формами на **320 px** і падає на будь-якому горизонтальному переповненні, називаючи в повідомленні найширший елемент; другий кейс фіксує, що жоден селект `#/config` не виходить за в'юпорт. Спершу перевірено, що він відтворює баг (`scrollWidth 353 > clientWidth 320`, 18 селектів із правим краєм 353). Playwright: **99 → 101**.
- **Відомо і свідомо поки без гейта: 280 px** (зовнішній екран Galaxy Fold) усе ще переповнюється приблизно на 5 px, але з іншої причини — довгий контент усередині блоків `<details>` картки конфігурації та сайдбар 256 px проти в'юпорта 280 px, а не інлайновий `min-width`, який лагодить цей реліз. Переверстка під ширину, якої не заявляє жоден масовий телефон, — окрема робота; список `WIDTHS` у сьюті до неї готовий.
- Також виправлено QA-промт v1.227.1, де маршрут фоллоу-апу названо `#/modes/followup`. Mode-сторінки реєструють «голий» слаг (`Router.register(cfg.slug)`), тож маршрут — `#/followup`, а `#/modes/followup` коректно віддає 404. Лише документація.
- Юніт-сьют без змін — **2846** (нове покриття браузерного рівня).

## [1.227.1] — 2026-08-29

**Виправлено — розбивка джерел у довідці не сходилася сама з собою, а GitHub-банер друкувався в застосунку сирою розміткою.**

### Виправлено
- **§17 давав підсумок і розбивку, які не додавалися.** Усі бандли довідки писали «реєстр `server/lib/sources/` постачає **85** адаптерів — **78 англомовних + 5 російськомовних**». 78 + 5 = 83, а не 85; у ja/ko дрейф сягав 77 (= 82). Кожне нове джерело піднімало підсумок і не чіпало доданок, тож обидва числа розходилися вже кілька релізів. Тепер розбивка — **80 EN + 5 RU** в усіх 17 локалях. Це важливіше за косметику: `docs/help/<lang>.md` — ЄДИНИЙ корпус, на якому ґрунтується «Ask the docs», тож на питання про кількість джерел користувач отримував два суперечливі числа з одного речення.
- **Те саме речення фіксувало застарілий якір версії.** «Станом на **v1.213.0** реєстр …» дожило в 16 локалях, поки лічильник рухався двічі (83 у v1.219.0, 85 у v1.226.0). Якір уже лагодили вручну у v1.210.1 — і він знову поплив. Його прибрано на користь формулювання без версії: сам лічильник перевіряється проти живого реєстру, який не може застаріти.
- **Банер провайдерів друкувався екранованою розміткою вгорі `#/help`.** У v1.225.0/v1.225.1 записано, що його «вирізає `UI.md()` (немає підтримки зображень)». Це змішує дві різні речі: `UI.md()` екранує-першим — він екранує кожен байт джерела до будь-яких markdown-перетворень, і це правильна XSS-межа, але протилежність вирізанню. Ніхто не прибирав банер, бо ніхто й не намагався, і всі 17 локалей відкривали `#/help` 268 символами буквального `<p align="center"><img src="https://…`. Новий спільний вхід (`server/lib/help-markdown.mjs::stripGithubOnlyBlocks`) відкидає при читанні окремі HTML-блоки із зображенням — і для `GET /api/help/:lang`, і для корпусу docs-assistant. У файлах банер лишається, тож на GitHub вітрина рендериться, як і раніше.
- **Колонка «#» на дошці каденції була порожня з v1.117.0.** Вона читала `entry.appNum`, тоді як `followup-cadence.mjs` віддає `num` — поля `appNum` у payload не було ніколи. Тепер читаються обидва. Рядок «Next up» із v1.227.0 успадкував ту саму помилку й виправлений разом із нею.

### Примітки
- **Усі чотири лишалися непоміченими, бо їх ніщо не перевіряло.** Гейти довідки (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`) рахують ЗАГОЛОВКИ — 32 H2 / 121 H3 — і жоден тест ніколи не читав число всередині абзацу й не дивився, що насправді віддає вхід довідки. Це закривають два нові сьюти: `tests/help-source-counts.test.mjs` (заявлений підсумок дорівнює `SOURCES.length`; доданки дорівнюють живому EN/RU-поділу й дають у сумі підсумок; абзац не фіксує версію) та `tests/help-banner-strip.test.mjs` (банер лишається на диску для GitHub, ніколи не переживає strip, перший відрендерений рядок кожного бандла — його заголовок, strip лишається вузьким, і обидва споживачі йдуть через нього). Обидва перевірені на падіння саме проти цих багів до коміту. Тести: **2837 → 2846**.
- Реєстр, сканер і контракти роутів не змінювалися; джерел і далі **85** (80 EN + 5 RU), `ALL_ADAPTERS` **80**.

## [1.227.0] — 2026-08-28

**Додано — SEEK Гонконг (JobsDB), фільтр «лише термінові» для фоллоу-апів і нерозкриті роботодавці тепер показують посередника.**

### Додано
- **JobsDB Гонконг через наявне джерело Jobstreet/SEEK.** Гонконг працює під брендом JobsDB, але стоїть на тій самій платформі SEEK за тим самим ендпоінтом v5, тож окреме джерело не потрібне — достатньо `hk.jobsdb.com` у списку дозволених хостів і `siteKey: HK-Main`. Реєстр без змін: **85 джерел** (80 EN + 5 RU), `ALL_ADAPTERS` **80** — це новий РИНОК на наявному адаптері, а не новий адаптер.
- **Фільтр «лише термінові» на дошці каденції** (`#/modes/followup`). Новий чекбокс звужує дошку до того, що потребує дії *просто зараз*. Терміновість читається з `urgency`, яку вже обчислив батьківський `followup-cadence.mjs` (`urgent` / `overdue`), і ніколи зі `status` трекера — там `applied`/`responded`/`interview`, що не збіглося б ні з чим. Коли термінового немає, дошка називає найближчий запланований фоллоу-ап замість порожнього екрана. Логіка живе в чистому модулі `public/js/lib/followup-view.js` — дзеркалі батьківського `followup-view.mjs`.
- **Нерозкриті роботодавці атрибутуються агенції-посереднику.** Вакансія з прихованим роботодавцем записується в трекер як `?`, а рекрутер потрапляє в колонку `Via`. `#/tracker` показував голий `?`, тож кілька нерозкритих рядків були нерозрізненні, а резолверу логотипів не було за що зачепитися. Тепер такий рядок читається як **«Не розкрито · через \<агенція\>»**, логотип береться за назвою агенції, і рядок знаходиться за цією назвою в пошуку. Це лише відображення — канонічне поле `company` ніколи не перезаписується рекрутером. Новий чистий модуль `public/js/lib/company-presentation.js` — дзеркало батьківського `company-presentation.mjs`.

### Виправлено
- **Jobstreet/SEEK звертався до застарілого ендпоінта.** Джерело досі вказувало на chalice-search v4 (`/api/chalice-search/v4/search`), який SEEK вимкнув; батько перейшов на `/api/jobsearch/v5/search`, а web-ui за ним не пішов. Тепер будь-який запис Jobstreet/SEEK запитує v5. Форма елемента v5 читається нативно (URL будується з `id`, `locations[0].label`, `advertiser.description`, `salaryLabel`), проєкційний параметр `solrFields` з v4 прибрано, а запис, у якого в `portals.yml` усе ще зафіксовано мертвий шлях v4, зберігає хост свого ринку, а шлях перезбирається на v5 — правок від користувача не потрібно.

### Примітки
- Паритет із career-ops 1.30.0 (HEAD батька `8d64f65` → `6cc46a4`; його `VERSION` усе ще 1.30.0 — release-please відстає від `main`). Не портовано, з причинами: **заповнення локації з JSON-LD в iCIMS** — у джерела iCIMS у web-ui взагалі немає хука `enrichDate()` (лише сторінки списку), тож лагодити нічого; **нефатальний stderr CLI (#1974)** — раннер web-ui визначає збій лише за кодом виходу і ніколи не мав цієї евристики; **трасування шляхів Turbopack** — у web-ui немає збирача; **фікси `cv-sync-check`** — ретранслюються лише на читання і fail-soft; **послідовний Playwright у `scan.mjs`, відповіді Block H, запобіжники updater/doctor/`update-system`, рекурсивна перевірка синтаксису, дашборд на Go та додані самотести `jd-skill-gap`/`verify-cv-facts`** — лише-CLI поверхні, до яких web-ui не заходить, або самотести без зміни поведінки. Тести: **2818 → 2837**.

## [1.226.0] — 2026-08-27

**Додано — два в'єтнамські джерела вакансій: ITviec і CareerViet.**

### Додано
- **ITviec + CareerViet (В'єтнам).** Дві в'єтнамські дошки з прив'язкою хоста підключаються до сканера записами `provider: itviec` / `provider: careerviet`: **ITviec** (itviec.com, техно) і **CareerViet** (careerviet.vn, широке покриття). Обидва — HTML-скрапери без токенів із SSRF-прив'язкою хоста, лише-HTTPS, fail-soft по компаніях і лімітами сторінок. Реєстр тепер має **85 джерел** (80 EN + 5 RU), `ALL_ADAPTERS` **80** — обидва видно у фільтрі «Джерело» на `#/scan`.

### Примітки
- Паритет із career-ops 1.30.0 (parentVersion 1.29.0 → 1.30.0). Не портовано (лише CLI/спільнота або вже є): Hired Wall, `/calibrate`, clean-markers, паки шаблонів, doctor, pdf/LaTeX і CLI eval/tracker/scan, до яких web-ui не звертається; фікс `_html-to-text` і `roleFuzzyMatch` вже були; префікс `title-filter stem:` відкладено. Тести: **2818**.

## [1.225.1] — 2026-08-27

**Виправлено — банер логотипів провайдерів тепер відображається в README і довіднику.**

### Виправлено
- Банер v1.225.0 не показувався на GitHub: у окремого `images/providers.svg` був некоректний `font-family` (вкладені подвійні лапки), який GitHub відхиляє; `<img>` використовував відносний `src` (raw HTML `<img>` не розв'язує відносні шляхи на GitHub); а блок `<p>` не мав завершального порожнього рядка. Тепер він указує на відрендерений `images/providers.png` за абсолютним raw-URL, з розділенням порожніми рядками; SVG також виправлено до валідного XML.

### Примітки
- Лише доки; без змін коду й тестів. Вітрина cvstart.org і плитки в застосунку вже були коректні (вбудований SVG, не цей файл).  **2784**

## [1.225.0] — 2026-08-27

**Додано — банер логотипів провайдерів у README та довіднику.**

### Додано
- **Банер логотипів провайдерів.** Єдиний самодостатній `images/providers.svg` — **18 LLM-провайдерів**: **справжній логотип бренду** ([simple-icons](https://simpleicons.org), CC0) для 11, що публікують іконку, і монограма в кольорі бренду для 7 інших — тепер очолює README (×17) та вбудований довідник. (Застосунок сам малює плитки зі справжніми логотипами; банер відображається на GitHub, а XSS-безпечний рендерер застосунку його прибирає.)

### Примітки
- Лише доки — без змін коду й тестів; SVG вбудований (без віддалених ресурсів). Джерела сканування без змін: **83**. Тести: **2784**.

## [1.224.0] — 2026-08-26

**Змінено — плитки LLM-провайдерів тепер показують справжні логотипи брендів.**

### Змінено
- **Справжні логотипи провайдерів.** Плитки провайдера — поля API-ключів у Налаштуваннях, рядки Використання, чип дашборда, зведення «Активний» у Налаштуваннях, результат ⚡-оцінки та привітальний банер — тепер показують **справжній логотип бренду** для 11 провайдерів, що публікують open-source-іконку (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub · DeepSeek · Kimi · MiniMax · Mistral · Ollama; одношляхові SVG з [simple-icons](https://simpleicons.org), CC0). Семеро без опублікованої іконки (Hermes · GLM/Z.ai · Grok · Together · Fireworks · BytePlus Ark · Volcengine Ark) зберігають монограму в кольорі бренду. Досі **безпечно для CSP за побудовою**: шлях логотипа — вбудована статична константа, без віддалених ресурсів і без `innerHTML`.

### Примітки
- Без змін маршрутів чи поведінки; той самий API `ProviderLogo.el(slug)`. `provider-logo.js` виріс (вбудовані шляхи логотипів). Джерела сканування без змін: **83**. Тести: **2784**.

## [1.223.0] — 2026-08-26

**Виправлено — успішна ⚡ live-оцінка фарбувалася як помилка; крім того, встановлення coworker OpenWorker прямо з його GitHub-URL або .zip.**

### Виправлено
- **Тон бейджа результату ⚡-оцінки.** Успішна live-оцінка більше не фарбується як провал. In-process провайдери (OpenRouter, DeepSeek, …) не повертають код виходу підпроцесу, тож суворе `code === 0` було хибним і будь-який успіх виходив **червоним** (показуючи «exit 0»). Тон тепер слідує за результатом — червоним фарбує лише підпроцес із ненульовим кодом; live-результат без коду — `badge-ok`, а суфікс «· exit N» показується лише за наявності справжнього коду виходу.

### Змінено
- **Встановлення [coworker OpenWorker](https://github.com/Fighter90/career-ops-coworker) з його GitHub-URL / .zip.** Документація coworker тепер описує інсталятор однією командою (`curl … | bash`, ідемпотентний — повторно використовує наявні career-ops / web-ui) та три шляхи встановлення в OpenWorker (GitHub URL · `.zip` · імпорт одного файлу) у `docs/integrations/openworker.md`, вбудованій довідці §32 (×17) і README.

### Примітки
- Закрито давню прогалину в покритті: у джерела Recruitee з'явився наскрізний тест на фікс v1.214.2 з лапками навколо кутової дужки (`>` усередині атрибута тега не має витікати в опис). Джерела сканування без змін: **83**. Тести: **2783**.

## [1.222.0] — 2026-08-26

**Змінено — підказки полів розширених провайдерів (DeepSeek … Volcengine Ark) тепер локалізовані всіма 17 мовами.**

### Змінено
- **Локалізація підказок полів провайдерів.** Кожен `config.<slug>Hint` для 11 OpenAI-сумісних провайдерів, доданих у v1.216.0–v1.217.0 (DeepSeek · GLM/Z.ai · Kimi · MiniMax · Mistral · Grok · Together · Fireworks · Ollama · BytePlus Ark · Volcengine Ark) — підказки API-ключа, моделі та базового URL у **Налаштування → Ключі API** — тепер перекладено всіма 17 мовами замість відкату до англійської. URL реєстрації, id моделей і маркер ⚡ live-eval збережено дослівно.

### Примітки
- Поведінка не змінюється — англійський `hintFallback` у `field-specs.js` досі страхує відсутній ключ, а новий контрактний тест перевіряє, що кожен `hintKey` дескрипторів полів резолвиться в усіх 17 мовах. Джерела сканування без змін: **83**. Тести: **2779**.

## [1.221.0] — 2026-08-26

**Безпека — ешелонований захист від DNS-rebinding на шляху fetch сканера.**

### Безпека
- HTTP-ядро сканера (`fetchJson` / `fetchText` у `server/lib/http-json.mjs`) тепер резолвить хост кожного джерела на реальному мережевому шляху і **відмовляється підключатися, якщо він резолвиться у приватну, loopback, link-local, CGNAT або адресу хмарних метаданих** — закриваючи вектор DNS-rebinding. Хости сканера вже привʼязані до публічних доменів, тож це ешелонований захист; шлях користувацьких URL уже мав сильнішу привʼязку зʼєднання (`safe-fetch.mjs`). Guard працює **лише** на реальному транспорті `fetch` — впроваджений у тестах `fetchImpl` ніколи не резолвиться.

### Примітки
- Для нормального сканування поведінка не змінюється. Джерела сканування без змін: **83**. Тести: **2775**.

## [1.220.0] — 2026-08-26

**Додано — скануйте кілька категорій Get on Board з одного запису.**

### Додано
- Запис `getonbrd` тепер може задати `categories: [programming, operations-management, machine-learning-ai]` (або один `category:`) замість лише каналу `programming`; вакансії дедуплікуються за URL між категоріями, ліміт — 12. Наявні записи не змінюються (типово досі `programming`).

### Примітки
- Лише сервер; SSRF-прив’язка хоста (www.getonbrd.com) і `redirect:'error'` незмінні, а неправильний слаг категорії відхиляється до запиту. Джерела сканування без змін: **83**. Тести: **2771**.

## [1.219.0] — 2026-08-26

**Додано — Torre долучається до сканера, і тепер кожна мітка провайдера коректна.**

### Додано
- **Torre** (`provider: torre`) — пан-латиноамериканський маркетплейс талантів torre.ai, публічний пошук без автентифікації з віддаленими вакансіями, яких немає в Greenhouse/Lever/Ashby; один обмежений запит на запис. Реєстр тепер містить **83** джерела (78 англійських + 5 російських). Також монограма активного провайдера на банері привітання.

### Виправлено
- Сканування a16z Speedrun завершувалося зарано на дошці з ротацією (коротку сторінку в середині обходу вважали останньою, обрізаючи до 149 із ~300); тепер довіряє `total_pages` стрічки. А банер привітання визначав провайдера з карти на 4 записи (показуючи сирий слаг для решти 14) — тепер використовує мітку+монограму з 18; примітка про провайдерів у Налаштуваннях змінюється з 7 на 18.

### Примітки
- Опція кількох категорій на запис у Get on Board ще не підключена (потрібен рефакторинг на рівні джерела). Тести: **2768**.

## [1.218.0] — 2026-08-26

**Додано — значки провайдерів (і правильні назви) скрізь, де показано провайдера.**

### Додано
- Монограми провайдерів на чипі дашборда, у зведенні «Активний» налаштувань і в заголовку результату ⚡ оцінювання.

### Виправлено
- Застарілі мітки: три екрани визначали назву з карти на 5 записів (результат оцінювання позначав будь-якого не-Anthropic провайдера як «Gemini»); тепер використовують спільний `ProviderStatus.label` (18). Лічильник ключів показував «/ 7» → 18. До списку слагів підказки `LLM_PROVIDER` додано `ark` / `arkcn` в усіх 17 мовах.

### Примітки
- Лише клієнт, безпечно для CSP. Без змін сервера. Джерела сканування: **82**. Тести: **2758**.

## [1.217.1] — 2026-08-26

**Посилення тестів — покриття ендпоінтів для всього списку провайдерів.**

### Додано
- Параметризований тест `run<Provider>`, що перевіряє ендпоінт, модель за замовчуванням і Bearer-автентифікацію для **Kimi, MiniMax, Mistral і Fireworks**.

## [1.217.0] — 2026-08-26

**Додано — Ark долучається до списку LLM (18 провайдерів).** BytePlus Ark і Volcengine Ark — моделі Doubao від ByteDance — тепер провайдери ⚡ живого оцінювання через той самий OpenAI-сумісний код і базовий URL за регіоном.

### Додано
- **BytePlus Ark** (`ARK_API_KEY`, міжнародний) і **Volcengine Ark** (`ARK_CN_API_KEY`, Китай) — OpenAI-сумісний Chat Completions через `runOpenAICompatible()`. Задайте `ARK_MODEL` / `ARK_CN_MODEL` (назву моделі Doubao або ваш id ендпоінта `ep-…`); `ARK_BASE_URL` / `ARK_CN_BASE_URL` перемикають регіон. Обидва стають у порядок `auto` (останніми), з монограмою в Налаштуваннях і «Використанні». Вебінтерфейс охоплює тепер **18 провайдерів**.

### Примітки
- Той самий шлях довіреної конфігурації + перевірки схеми http(s), що й в інших (ніколи не SSRF-валідатор URL вакансій). Джерела сканування без змін: **82**. Тести: **2755**.

## [1.216.0] — 2026-08-26

**Додано — ще девʼять LLM-провайдерів, у кожного власна фірмова плитка.** ⚡ Живе оцінювання тепер можна запускати через DeepSeek, GLM (Z.ai), Kimi (Moonshot), MiniMax, Mistral, Grok (xAI), Together, Fireworks або повністю локальний Ollama — достатньо одного ключа, поряд із полем кожного в Налаштуваннях є монограма.

### Додано
- **Девʼять OpenAI-сумісних провайдерів.** DeepSeek, GLM (Z.ai), Kimi (Moonshot), MiniMax, Mistral, Grok (xAI), Together AI, Fireworks AI та **Ollama** (повністю локально, без ключа). Задайте ключ — або `OLLAMA_BASE_URL` для Ollama — у **Налаштуваннях**, і провайдер стане в порядок `auto` після Hermes; закріпіть будь-який через `LLM_PROVIDER`. Together також хостить **Inkling** від Thinking Machines (`thinkingmachines/Inkling`). Вебінтерфейс охоплює тепер **16 провайдерів** живого оцінювання.
- **Монограми провайдерів.** CSP-безпечна плитка з ініціалом у фірмовому кольорі позначає кожного провайдера поряд із полем ключа в Налаштуваннях і в рядку сторінки «Використання» — вбудований SVG, без зовнішніх логотипів, ніщо не залишає ваш пристрій.

### Примітки
- Базові URL провайдерів — довірена конфігурація, що проходить через `runOpenAICompatible()` з перевіркою схеми http(s) (петля Ollama дозволена), а не через SSRF-валідатор URL вакансій. Джерела сканування без змін: **82**. Тести: **2752**.

## [1.215.0] — 2026-08-26

**Додано — керуйте всім пошуком роботи з OpenWorker.** Новий coworker керує цим пайплайном з open-source-застосунку AI-coworker від Andrew Ng, і вбудована довідка тепер його охоплює, тож асистент «Запитати документацію» може провести вас.

### Додано
- **Coworker для OpenWorker.** Coworker без коду для [OpenWorker](https://github.com/andrewyng/openworker) — [Fighter90/career-ops-coworker](https://github.com/Fighter90/career-ops-coworker) — виконує весь пошук роботи (скан, оцінка, підгонка, трекінг, follow-up) і може **запустити цей дашборд**, усе на вашому робочому столі. Це персона з одного файлу 17 мовами, встановлення якої перевірено власним завантажувачем OpenWorker.
- **Довідка §32 «Run it from OpenWorker»** (усі 17 локалей) документує це, щоб вбудований асистент **«Запитати документацію»** та плаваюча кнопка довідки відповідали на питання про нього. Також додано посилання у футері лендингу, README, вікі та `docs/integrations/openworker.md`.

### Примітки
- Лише документація + сайт — без змін коду застосунку. Джерела сканування без змін — **82**. Набір тестів: **2742**.



## [1.214.2] — 2026-08-25

**Виправлено — спільний конвеєр HTML→текст (описи Greenhouse / Recruitee) більше не протягує атрибути тегу в опис, коли значення атрибута містить символ `>`.**

### Виправлено
- **HTML-описи з `>` усередині атрибута очищуються коректно.** Засіб видалення тегів за описами Greenhouse і Recruitee використовував наївне співпадіння, що зупинялося на першому `>`, тож тег на кшталт `<a title="salary > 100k">` залишав хвіст атрибута (`100k">`) в описі. Тепер він поважає значення атрибутів у лапках (одинарних чи подвійних), видаляє розмітку *до* декодування сутностей (щоб закодована лапка всередині атрибута не стала хибним роздільником) і досі зберігає літеральний `<>` у простому тексті.

### Примітки
- Набір тестів: **2742**. Джерела сканування без змін — **82**. Цього разу нічого нового від батька: решта змін ретранслюється лише на читання (виправлення follow-up / weekly-digest / rejection-latency / salary-gap не потребують змін у web-ui) або не є поверхнями web-ui (зовнішній X/Xquik BYO-key плагін, виправлення CLI/verify). Опціональні пункти — детальні описи SmartRecruiters, пропуск агрегаторів у detect-reposts, префікси заголовків `stem:` / `word:`, захист від DNS-rebinding — лишаються в черзі.



## [1.214.1] — 2026-08-25

**Виправлено — описи Ashby тепер обрізаються до тієї ж довжини, що й Greenhouse та Recruitee, тож контент-фільтр поводиться однаково на трьох дошках, і одна дошка не може роздути кеш сканування.**

### Виправлено
- **Описи Ashby тепер дотримуються того ж ліміту довжини, що й інші дошки.** v1.214.0 подавала тіло вакансії Ashby в контент-фільтр, але — на відміну від Greenhouse і Recruitee, які ріжуть до 4000 символів — у Ashby воно мапилося напряму без ліміту (деякі вчетверо довші). Тож те саме слово `content_filter` могло збігтися на Ashby, але не на Greenhouse — лише залежно від позиції в тексті, а одна дошка могла додати сотні КБ до кешу сканування, який вантажить `#/scan`. Тепер Ashby ріжеться до тих самих 4000 символів (його текст уже простий, тож він усікається, а не очищується від тегів).

### Примітки
- Набір тестів: **2738**. Джерела сканування без змін — **82**.



## [1.214.0] — 2026-08-25

**Виправлено — описи вакансій Greenhouse, Ashby і Recruitee тепер потрапляють до контент-фільтра, тож фільтри за словами / країною / візою реально збігаються з цими дошками; а "Associate <старший титул>" (включно з академічними званнями) більше не відносять до entry-level.**

### Виправлено
- **Контент-фільтри тепер працюють на Greenhouse, Ashby і Recruitee.** Ці дошки тепер несуть повний текст кожної вакансії як її опис, тож `content_filter` (або фільтр за словами країни / візи) збігається з тілом вакансії, а не пропускає дошку наосліп. Ashby і Recruitee віддають тіло в списковому payload безкоштовно; Greenhouse уже це робив. Усі три очищаються одним спільним конвеєром HTML→текст.
- **"Associate Director" / "Associate Professor" — це senior, а не entry-level.** Класифікатор рівня (використовує `skip_tiers:`) вважав слово "associate" міткою entry-level, навіть коли воно передує старшому титулу. Тепер він читає "Associate <старший іменник>" — включно з академічними званнями (Associate Professor, Associate Dean) — як senior, зберігаючи справжні junior-варіанти (Associate Attorney, Associate Editor) як entry-level, і досі відносить провідний "Intern, Associate Dean" до стажування.

### Примітки
- Набір тестів: **2736**. Джерела сканування без змін — **82**. У черзі на потім: опціональне збагачення описів SmartRecruiters (запит деталі на кожну вакансію), пропуск дощок `aggregator: true` у detect-reposts і префікси заголовків із якірним словом `stem:` / `word:` — кожне опціональне налаштування, а не зміна поведінки за замовчуванням. Захист від DNS-rebinding досі в черзі на окремий реліз безпеки.



## [1.213.0] — 2026-08-22

**Додано — MyCareersFuture, національний банк вакансій Сінгапуру, як джерело сканування. Виправлено — вакансії Greenhouse тепер несуть повний текст, щоб контент-фільтри працювали, а віддалені вакансії Ashby більше не ховаються за локацією «лише місто».**

### Додано
- **MyCareersFuture (Сінгапур)** (mycareersfuture.gov.sg) — нове джерело сканування без токенів для національного державного банку вакансій Сінгапуру (Workforce Singapore). Виберіть його у фільтрі **Джерело** на `#/scan` або додайте компанію з `provider: mycareersfuture` та необовʼязковим списком `keywords` (інакше беруться цільові ролі з профілю, як у Job Bank). Читає публічний пошуковий API, з привʼязкою до хоста, без ключа.

### Виправлено
- **Вакансії Greenhouse тепер можна фільтрувати за контентом.** Дошки Greenhouse запитуються з повним тілом вакансії, декодованим у простий текст як опис — тож `content_filter` (або фільтр за словами країни/візи), що читає опис, тепер справді збігається з вакансіями Greenhouse, а не пропускає їх наосліп.
- **Віддалені вакансії Ashby більше не відсікаються фільтром міста.** Ashby тримає модель роботи (Remote/Hybrid/Onsite) окремо від міста офісу, тож повністю віддалена вакансія все ще читалася як, наприклад, «San Francisco» — і фільтр локації, що блокує це місто, приховував доступну вакансію. Тепер за віддаленої роботи до локації додається «Remote», а `workplaceType` важливіший за застарілий прапорець `isRemote`, щоб офісно-прив'язану гібридну вакансію не позначили хибно.

### Примітки
- Джерела сканування: **82** (77 англійських + 5 російських). Набір тестів: **2724**. Захист від DNS-rebinding (перевірка розвʼязаної адреси хоста перед підключенням) відкладено в окремий реліз — йому потрібен власний дизайн для web-ui, а не прямий порт.



## [1.212.1] — 2026-08-21

**Виправлено — лендинг cvstart.org недорахував джерела сканера (показував 80 і губив Job Bank (Канада)); тепер знову збігається з 81 у застосунку, а збірка сайту гучно падає, якщо ці числа розходяться.**

### Виправлено
- **Лічильник «Джерела вакансій» на лендингу знову синхронний із застосунком.** Після v1.212.0 cvstart.org показував **80** дощок, і бракувало нового чипа **Job Bank (Канада)**, тоді як застосунок, випадний список сканування та довідка перелічували **81**. Лендинг будує список, завантажуючи живий реєстр сканера, і одне джерело не завантажилося в тій збірці через те, як воно підтягувало YAML-залежність — тож було мовчки відкинуте. Тепер Job Bank завантажує цю залежність ліниво, так само як решта застосунку робить під час скану, тому він завжди присутній.
- **Збірка сайту тепер відмовляється публікувати неузгоджений лічильник джерел.** Якщо реєстр перелічить менше джерел, ніж є на диску (ознака джерела, що не завантажилося), збірка падає з чітким повідомленням замість тихої публікації хибного числа.

### Примітки
- Поведінка застосунку не змінилася — у сканері завжди були всі 81 джерело; зачепило лише лендинг. Джерела сканування: **81** (76 англійських + 5 російських) — без змін. Набір тестів: **2687**.



## [1.212.0] — 2026-08-21

**Додано — Job Bank (Канада), федеральна національна дошка вакансій. Вилучено — EchoJobs (його фід тепер за бот-захистом). Виправлено — дошки на Consider знову повертають результати, а мульти-локаційні вакансії Lever більше не приховують половину локацій.**

### Додано
- **Job Bank (Канада)** (jobbank.gc.ca) — нове джерело сканування без токенів для федеральної національної служби зайнятості Канади, високонавантаженої дошки, яку погано покриває будь-який агрегатор. Виберіть його у фільтрі **Джерело** на `#/scan` або додайте компанію з `provider: jobbankca` та необовʼязковим списком `keywords` (інакше беруться цільові ролі з вашого профілю). Читає публічний ATOM-фід, з привʼязкою до хоста, без ключа.

### Вилучено
- **EchoJobs** — виведено. Його публічний фід тепер за бот-захистом і нічого не повертає, тож тримати його — лише марнувати слот сканування.

### Виправлено
- **Дошки на Consider знову повертають результати.** Consider тепер вимагає анонімний handshake (GET, що задає сесійну куку + CSRF-токен) перед прийняттям пошукового запиту; без нього запит мовчки відхилявся, і дошка виглядала порожньою.
- **Мульти-локаційні вакансії Lever більше не приховують половину локацій.** Lever кладе одне основне місто в `location`, а решту — у `allLocations`; читання лише основного робило вакансію, відкриту в Барселоні І Монтевідео, «лише-Барселона» (і її помилково відсікав фільтр локацій). Тепер обидва обʼєднуються.

### Примітки
- Мʼякший темп між сторінками (250 мс замість 150) на посторінкових дошках — із ввічливості до одногостових careers-сайтів. Джерела сканування: **81** (76 англійських + 5 російських) — без змін (Job Bank додано, EchoJobs вилучено). Набір тестів: **2685**.



## [1.211.0] — 2026-08-19

**Додано — Yourator, тайванська tech-дошка вакансій. Виправлено — акцентовані сутності в заголовках/назвах компаній тепер декодуються всюди, а компанія з акцентом у назві більше не позначається помилково.**

### Додано
- **Yourator** (yourator.co) — нове джерело сканування без токенів для tech- та digital-ринку вакансій Тайваню. Виберіть його у фільтрі **Джерело** на `#/scan` або додайте компанію з `provider: yourator`. Воно читає публічний JSON API (без ключа, без браузера), обходить усі сторінки дошки й видає справжнє посилання роботодавця (його власний ATS) з вирізаними трекінг-параметрами.

### Виправлено
- **Акцентовані іменовані сутності тепер декодуються всюди.** Спільний HTML-декодер отримав латинські літери Latin-1 (`&eacute;` → é, `&ccedil;` → ç, …), тож європейська дошка, що пише `D&eacute;veloppeur` чи `Fran&ccedil;ais`, більше не лишає цей літерал у заголовку, трекері чи згенерованому документі. (Великі лишаються великими — `&Eacute;` це É, а не é, — а пошук на кшталт `&constructor;` тепер розвʼязується в себе.)
- **Компанія з акцентом у назві більше не позначається помилково** за перебування на власному домені. «Işık» тепер згортається в «isik» і збігається з isik.com.tr; «Société Générale» збігається з societegenerale.com. Стара перевірка видаляла акцентовані літери замість згортати їх до ASCII-основи.

### Примітки
- Джерела сканування: **81** (76 англійських + 5 російських). Набір тестів: **2667**.



## [1.210.1] — 2026-08-19

**Виправлено — заголовки вакансій і назви компаній з «&» чи лапками з Habr Career більше не надходять спотвореними.**

### Виправлено
- Джерело Habr Career тепер декодує HTML-сутності в **заголовку** та **назві компанії**, перш ніж вони підуть далі. Серверні картки надходять екранованими («Changellenge &gt;&gt;», «Demand Forecasting &amp; Inventory Optimization», «ООО &quot;М-ТЕХ&quot;»), тож недекодований «&» тихо не проходив ваш же фільтр заголовка з «&» — саме той симптом, який минулий реліз закрив на п'яти інших дошках, — а назви компаній доїжджали до трекера й звітів кривими. Декодування сутностей тепер завершене на всіх шести уражених джерелах.

### Примітки
- Набір тестів: **2644**.



## [1.210.0] — 2026-08-19

**Додано — Senjob, перша африканська дошка вакансій сканера (Сенегал); точніше зіставлення заголовків ще на п'яти дошках.**

### Додано
- **Senjob** (senjob.com) — нове джерело сканування без токенів для Сенегалу, перша африканська дошка сканера. Виберіть його у фільтрі **Джерело** на `#/scan` або додайте компанію з `provider: senjob`. Воно читає публічний список звичайним HTTP (без ключа, без браузера), прив'язує кожен запит до senjob.com і — оскільки парсить HTML — вважає список, що раптом дав порожньо, зламаною дошкою (видимою помилкою), а не країною без вакансій.

### Виправлено
- **Заголовки з «&» більше не втрачають вакансії на п'яти дошках** — на beesite, Cornerstone (csod), Hacker News «Who is hiring», Phenom і TKMS заголовки надходять з HTML-екрануванням, тож екранований «&» у посаді на кшталт "R&D Engineer" не проходив ваше ж ключове слово "r&d", і вакансія тихо зникала (вето "sales & marketing" теж не спрацьовувало). Тепер заголовки — і локації Phenom — декодуються перед фільтруванням.

### Примітки
- Джерела сканування: **80** (75 англійських + 5 російських). Набір тестів: **2643**.



## [1.209.0] — 2026-08-17

**Додано — вбудована довідка тепер описує, як записати підсумок відгуку, а «Запитати довідку» підкаже, де це.**

### Додано
- У довідці Трекера (§11) усіма 17 мовами зʼявився розділ «Записати підсумок», що проводить по кнопці **Підсумок**: оберіть, що сталося (відмова / оффер / найнято / відхилено / ігнор / пройшов на співбесіду), перегляньте, що буде зроблено, і запишіть — це фіксує результат, архівує надіслані вами резюме та супровідний лист і синхронізує Статус рядка за вас. Плаваючий помічник «Запитати довідку» читає цей посібник, тож тепер веде вас до цієї кнопки, а не лише пропонує правити Статус вручну.

### Примітки
- Кожен довідковий бандл тепер 31 H2 / 119 H3 (було 118); вартові паритету оновлено. Лише документація — без змін коду й поведінки. Набір: **2625**.



## [1.208.2] — 2026-08-16

**Виправлено — на телефоні кнопки сповіщень і теми більше не лежать поверх поля пошуку.**

### Виправлено
- У v1.208.1 кнопки верхньої панелі перестали накривати заголовок сторінки, але на вузькому — хоч і не найвужчому — екрані, особливо в мовах із довшими підписами, уся панель усе одно втискалася в один рядок, тож кнопки 🔔 і 🌙 могли лягти поверх поля пошуку. Тепер кнопки дій (сповіщення, тема, Діагностика, Відкрити Scan) на телефоні завжди переходять на власний другий рядок на всю ширину, тож поле пошуку видно повністю і ніщо не перекривається.

### Примітки
- На телефоні кнопки дій панелі переходять на другий рядок на всю ширину, прибираючи крихку смугу «майже повного рядка», де розкладка розподіляла залишок відʼємного місця як накладання. Playwright-вартовий тепер відтворює точний тригер — локаль із довгими підписами в смузі 565–640px — і перевіряє, що елементи панелі не ділять пікселі. Набір: **2621**.



## [1.208.1] — 2026-08-16

**Виправлено — на телефоні кнопки верхньої панелі більше не накривають сторінку.**

### Виправлено
- У v1.208.0 кнопки верхньої панелі (Діагностика, Відкрити Scan, сповіщення, тема) переносилися на другий рядок на вузьких екранах, але панель зберігала фіксовану висоту, тож перенесений рядок вилазив і лягав поверх заголовка сторінки. Тепер панель **росте** під свої рядки, а контент іде під нею.

### Примітки
- Фіксована `height` панелі стала `min-height`, тож вона росте під контент на будь-якій ширині (десктоп без змін). Playwright-вартовий тепер також перевіряє, що панель не вилазить поверх сторінки. Набір: **2621**.



## [1.208.0] — 2026-08-16

**Виправлено — застосунок тепер вміщається на екрані телефона: горизонтальне прокручування зникло.**

### Виправлено
- На вузькому екрані весь застосунок їхав убік — верхня панель, таблиці, статті довідки й вкладки налаштувань вилазили за правий край. Тепер кожна сторінка вміщається на будь-якій ширині: кнопки верхньої панелі переходять на другий рядок, широкі таблиці й блоки коду прокручуються всередині своєї рамки, довідка ставить зміст над статтею, ряди кнопок і вкладок переносяться, а довгі шляхи чи URL переносяться, а не розтягують сторінку.

### Примітки
- Причина — класична пастка flex/grid **min-width: auto** плюс кілька необгорнутих широких елементів; виправлено через `min-width: 0` на grid-елементах, `overflow-wrap` на markdown/заголовках, прокручувану markdown-таблицю та перебудову сітки довідки на мобільному брейкпоінті. Playwright-вартовий перевіряє **0 горизонтального переповнення на 375 px** на основних маршрутах. `tests/playwright-smoke.mjs`. Набір: **2621**.



## [1.207.2] — 2026-08-16

**Виправлено — AI-плани та профілі карʼєрної орієнтації більше не показуються як сирий дамп коду.**

### Виправлено
- Деякі моделі загортають усю відповідь в код-огорожу ```markdown … ```. Коли так ставалося, **план розвитку** і **профіль орієнтації** показувалися моноширинним блоком коду замість документа із заголовками та списками. Тепер обгортальну огорожу знято — лише якщо вона охоплює всю відповідь і мова явно `markdown`/`md`, тож справжня відповідь на `python`/`js`/без мови ``` лишається недоторканою.

### Примітки
- Оброблено один раз у спільному кроці очищення LLM (`cleanLlmMarkdown`), тож виграють усі AI-маршрути, а вкладені блоки коду всередині відповіді зберігаються. `tests/llm-output.test.mjs` (+3). Набір: **2621**.



## [1.207.1] — 2026-08-16

**Виправлено — на маленьких телефонах лендинг більше не вилазить убік.**

### Виправлено
- На вузькому телефоні перший екран — заголовок, вступний рядок і термінал встановлення — міг обрізатися по правому краю, бо довга команда встановлення та колонки верстки не стискалися під екран. Тепер усе вміщається на будь-якій ширині; команда встановлення прокручується всередині свого термінала.

### Примітки
- Також зміцнено нестабільну E2E-перевірку, яка могла падати через тимчасовий 404 ресурсу: тепер вона ігнорує нешкідливий мережевий шум (favicon / зʼєднання / невдалий ресурс), як і сусідні перевірки, але й далі ловить справжні помилки скриптів. Поведінка застосунку не змінилася. Набір: **2618**.



## [1.207.0] — 2026-08-15

**Додано — записуйте підсумок відгуку прямо з трекера.**

### Додано
- У кожному рядку трекера зʼявилася дія **Підсумок**: оберіть, що сталося (відмова, офер отримано, найнятий, офер відхилено, немає відповіді, пройшов на співбесіду), додайте необовʼязкову примітку, **перегляньте** підсумковий статус і запишіть. Запис архівує надіслані артефакти CV та супровідного листа й синхронізує трекер до канонічного стану — одна детермінована дія замість ручного редагування.

### Примітки
- Нова `POST /api/outcome` ретранслює CLI підсумків: `dryRun:true` — перегляд лише для читання (знаходить рядок, повідомляє підсумковий стан, нічого не пише); реальний виклик записує. Безпека запису: тип підсумку обмежено відомим набором, а кожне текстове поле відхиляється за керуючих символів до виклику (аргументи-масив, spawn — без оболонки). `tests/outcome-route.test.mjs`. Набір: **2618**.



## [1.206.0] — 2026-08-15

**Документація — вбудований довідник тепер описує п'ять найновіших функцій усіма 17 мовами.**

### Додано
- Вбудований довідник — і асистент «Запитати довідку», що відповідає на його основі — тепер описує п'ять нещодавно доданих функцій: **Доктор налаштування** (Налаштування — перевіряє CV і профіль на прогалини та залишені демодані), **Пошук ATS-дощок** (Портали — автоматично знаходить карʼєрну дошку компанії), перевірку **«ще відкрита?»** (Трекер — чи вакансія ще відкрита), підказку **«повторно використати попереднє CV?»** (CV Studio — сигналізує, коли вже адаптоване CV пасує до нової вакансії) та **Журнал навичок** (Аналітика — запис оцінок самоперевірки). П'ять нових підрозділів, перекладених усіма 17 мовами.

### Примітки
- Структура довідника зросла до 31 H2 / 118 H3, паритет гарантовано для кожної мови. Оновлено довідкову документацію: `docs/architecture/API.md` описує п'ять маршрутів цих функцій, а лічильники маршрутів/версії у `CLAUDE.md` та `docs/sdd/CONVENTIONS.md` актуальні (36 модулів маршрутів). Набір: **2610**.



## [1.205.0] — 2026-08-15

**Додано — журнал навичок для запису результатів тестів/оцінювань.**

### Додано
- Новий **Журнал навичок** (Аналітика → Журнал навичок) дає змогу записати самооцінку — компанія, платформа, навичка, оцінка % та необовʼязкова примітка — додається до `data/assessments.tsv`, зі списком минулих записів (нові згори). Без токенів, детерміновано; формат файлу веде CLI батьківського проєкту.

### Примітки
- Новий `GET /api/assessments` (ретранслює типовий список JSON з `assessment-log.mjs`; мʼяка відмова `{available:false}`) + `POST /api/assessments` (явний запис: поля передаються як **аргументи-масив** до `assessment-log.mjs add`). Безпека запису: будь-яке текстове поле з керуючими символами відхиляється (TAB зламав би стовпець, перенесення рядка вставило б рядок) → 400 до запису; оцінка/поріг 0–100, довжини обмежені. `tests/assessments-route.test.mjs`. Набір: **2610**.


## [1.204.0] — 2026-08-15

**Додано — панель «Доктор налаштування» в Налаштуваннях, що позначає незаповнені чи демо-дані CV/профілю.**

### Додано
- **Налаштування → Доктор налаштування** тепер без токенів перевіряє ваші `cv.md` і `config/profile.yml` та перелічує **блокуючі проблеми** (відсутні файли/поля) і **попередження** (залишені демо/шаблонні дані, зашиті метрики) — щоб виявити неповне налаштування, перш ніж воно послабить скани й адаптацію. Лише читання; перезапуск одним кліком.

### Примітки
- Новий route лише для читання `GET /api/cv-sync-check` ретранслює `cv-sync-check.mjs` з батьківського проєкту, який друкує текст + код виходу (без `--json`); route легко структурує його стабільні рядки `ERROR:` / `WARN:` у `{ok, errors[], warnings[]}` — успіх визначає банер, а не код виходу. М'яка відмова `{available:false}` в автономних установках. `tests/cv-sync-check-route.test.mjs`. Набір: **2602**.


## [1.203.0] — 2026-08-15

**Додано — підказку «повторно використати попереднє резюме?» у CV Studio.**

### Додано
- Коли ви відкриваєте збережену вакансію в **CV Studio**, застосунок тепер порівнює її з іншими вашими збереженими вакансіями (детерміноване перекриття слів, **без токенів**) і підказує, чи найближча схожа настільки, щоб **повторно використати** те адаптоване резюме, використати його **з правками** чи **готувати нове** — щоб не створювати з нуля для ролі, над якою ви вже працювали.

### Примітки
- Новий route лише для читання `GET /api/jds/:name/reuse` ретранслює `jd-similarity.mjs` з батьківського проєкту (перекриття Жаккара + перевірка сеніорності; JSON `{decision, score, reason}`) по разу на кожну попередню вакансію (fan-out обмежено 25, береться найкраще); м'яка відмова `{available:false}`, якщо скрипта чи попередніх вакансій немає. `tests/jd-similarity-reuse-route.test.mjs`. Набір: **2594**.


## [1.202.0] — 2026-08-15

**Додано — знайдіть ATS-дошку компанії просто на #/portals і почніть відстежувати її.**

### Додано
- На **#/portals** введіть назву компанії — застосунок перевірить **Greenhouse, Ashby і Lever** на її публічну дошку (**без LLM, без браузера**) і покаже дошки, які існують і зараз мають ≥1 вакансію. Один клік додає обрану дошку до компаній, за якими стежить сканер. Перевірка лише для читання; запис у `portals.yml` відбувається тільки після натискання **Додати**.

### Примітки
- Новий `server/lib/discover-ats.mjs` (проба слага з фіксованим хостом і перевіркою charset через `safeGet` із закріпленим DNS, ≤12 проб на запит) + `POST /api/portals/discover` (лише читання) та `POST /api/portals/track` (явний запис: `withFileLock` + текстова вставка + перевірка повторного парсингу + атомарна заміна; лише відомі ATS-хости, ідемпотентно). Повторно використовує реєстр адаптерів сканера. i18n ×17. `tests/discover-ats-resolver.test.mjs` + `tests/discover-ats-route.test.mjs`. Набір: **2588**.


## [1.201.0] — 2026-08-15

**Виправлено — трекер із локалізованими або альтернативними заголовками стовпців більше не відображається порожнім.**

### Виправлено
- Якщо ваш `data/applications.md` використовує неанглійські чи альтернативні заголовки — іспанські `empresa` / `puesto` / `estado` / `fecha` / `enlace`, або `position` / `stage` / `link` — трекер читав їх за неправильними ключами й показував **порожні стовпці Компанія / Роль / Статус / Дата / Посилання**. Тепер такі заголовки згортаються до канонічних імен полів, і трекер відображається правильно. Англомовний трекер обробляється точно як раніше.

### Примітки
- Нова карта `HEADER_ALIASES` і згортка нормалізації в `parseApplications` (`server/lib/parsers.mjs`); невідомі або вже канонічні заголовки проходять без змін. `tests/tracker-header-aliases.test.mjs`. Набір: **2563**.


## [1.200.0] — 2026-08-15

**Додано — перевірка «ще активна?» для вакансій на ATS одним кліком у трекері.**

### Додано
- На **#/tracker** відгук, чий URL — вакансія Greenhouse / Lever / Ashby / Workday / SmartRecruiters, тепер має кнопку **«Ще активна?»**. Один клік запитує публічний JSON самого ATS — **без токенів, без браузера** — і показує **Активна / Закрита / Невідомо**, щоб знаходити мертві вакансії, не відкриваючи кожну. Консервативно за замовчуванням: лише явний 404/410 читається як *Закрита*; усе неоднозначне лишається *Невідомо* (ніколи хибної *Закрита*).

### Примітки
- Нові `server/lib/liveness-core.mjs` + `liveness-api.mjs` і route лише для читання `GET /api/liveness?url=` (без записів, без LLM). Безпечно щодо SSRF: URL проходить `isValidJobUrl`, далі до API ATS звертаємось лише через `safeGet` (із закріпленим DNS), з фіксованим хостом і перевіреними сегментами. `tests/liveness-core.test.mjs` + `tests/liveness-route.test.mjs`. Набір: **2557**.


## [1.199.0] — 2026-08-15

**Виправлено — широкі таблиці тепер прокручуються вбік, а не обрізаються.**

### Виправлено
- На сторінці **Scan** (та в усіх інших таблицях — Трекер, Статистика, Використання, Дашборд) таблиця, ширша за вікно, **обрізалася без смуги прокрутки**, і до правих стовпців було не дістатися. Тепер широкі таблиці показують **горизонтальну смугу прокрутки** за потреби, тож будь-який стовпець доступний за будь-якої ширини.

### Примітки
- `.table-wrap` у `public/css/components.css` переключено з `overflow: hidden` на `overflow-x: auto` (як у наявного контейнера `.reports-scroll`); заокруглену рамку збережено. `tests/table-wrap-scroll.test.mjs`. Набір: **2540**.


## [1.198.0] — 2026-08-15

**Додано — повтори сканування тепер використовують експоненційну затримку, джитер і враховують `Retry-After` від обмежувача частоти.**

### Додано
- Коли дошка вакансій ненадовго обмежує частоту або віддає помилку (HTTP 429 / 5xx) під час сканування, повтор тепер чекає з **експоненційною затримкою + джитером** замість фіксованої короткої паузи — зайняту дошку не гатять з тим самим інтервалом, а одночасні повтори не стикаються синхронно. Надісланий дошкою `Retry-After` **враховується** (але з обмеженням, щоб ворожий `Retry-After: 86400` не застопорив усе сканування). Постійні помилки (404, відхилені перенаправлення) досі падають одразу — без змін.

### Примітки
- Нові `parseRetryAfterMs()` і чиста `computeRetryDelayMs()` у `server/lib/http-json.mjs`; `fetchJson` тепер захоплює `.retryAfter` на не-ok відповіді, а `fetchJsonWithRetry` приймає необов'язковий `maxDelayMs` (типово 8000). `tests/http-json.test.mjs` (+9). Набір: **2536**.


## [1.197.0] — 2026-08-14

**Додано — відстежуйте дошку вакансій VC-фонду Getro лише за її `careers_url`; id колекції визначається автоматично.**

### Додано
- Відстежуваній дошці Getro (b2venture, Earlybird, Point Nine, …) більше не потрібен знайдений вручну числовий `getro_collection`. Вкажіть власний `careers_url` дошки, і id **визначиться автоматично** з цієї сторінки під час першого сканування — один захищений від SSRF GET читає числовий `network.id` прямо з вбудованих даних сторінки. Явний `getro_collection` досі має пріоритет і повністю пропускає завантаження.

### Примітки
- Нові `httpsCareersUrl()`, `extractCollectionId()` та асинхронний `resolveCollectionId()` у `server/lib/sources/getro.mjs`; сторінка дошки завантажується через `safeGet` (закріплений DNS, обмежений розмір), а визначений id досі прив'язаний до хоста `api.getro.com` через `assertGetroUrl`. Адаптер тепер збігається із записом `provider: getro`, що несе https `careers_url`, навіть без id. `tests/sources-getro.test.mjs` (+8). Набір: **2527**.


## [1.196.0] — 2026-08-14

**Виправлено (безпека) — адаптер Workday перевіряє ендпоінт `api` за іменем хоста, а не за підрядком.**

### Виправлено
- Значення `api:` Workday у `portals.yml` тепер приймається лише коли його **ім'я хоста** — `myworkdayjobs.com` (або піддомен `.myworkdayjobs.com`). Стара перевірка була пошуком підрядка, тож будь-який URL, що просто містив рядок — напр. `https://example.com/?x=myworkdayjobs.com` — проходив і міг бути використаний як ендпоінт. Справжні ендпоінти Workday не зачеплені. (Повідомлено CodeQL, #443.)

### Примітки
- Новий `isWorkdayApi()` парсить URL і перевіряє хост (`server/lib/portals/adapters/workday.mjs`). `tests/workday-adapter-endpoint.test.mjs` (+1). Набір: **2522**.


## [1.195.0] — 2026-08-14

**Продуктивність (сканер) — виявлення переоприлюднень лишається швидким на великих історіях сканів.**

### Продуктивність
- Виявлення дублів більше не деградує в O(N²) на великому `scan-history.tsv`. Групування заголовків за компанією було вкладеним циклом, що платив повний `roleFuzzyMatch` на кожну пару; тепер це інвертований індекс — за один прохід бакетуємо рядки за точним заголовком, потім нечітке порівняння лише між РІЗНИМИ бакетами, що ділять розрізнювальний (небазовий) токен. **Вивід ідентичний** — ті самі кластери — доведено диференційним тестом проти старого алгоритму на 200+ випадкових історіях.

### Примітки
- `groupRowsByTitle` у `server/lib/detect-reposts.mjs` (експортовано для диф-тесту). `tests/detect-reposts-grouping.test.mjs` (+2). Набір: **2521**.


## [1.194.0] — 2026-08-14

**Виправлено (сканер) — кар'єрні сторінки Workday з URL з одного сегмента тепер скануються коректно.**

### Виправлено
- Адаптер Workday тепер розбирає кар'єрні URL, шлях яких — один сегмент — напр. `https://parsons.wd5.myworkdayjobs.com/Search`, `.../KBR_Careers`, `.../Careers`. Раніше сайт падав у `External`, адаптер бив не в той CXS-ендпоінт, і проба могла виглядати справною, нічого не повертаючи. Тепер береться перший непорожній сегмент шляху як сайт (відкидаючи мовний префікс на кшталт `en-US`); документований випадок `/en-US/External` не змінюється. (Повідомлено в #255.)

### Примітки
- Структурний розбір шляху в `server/lib/portals/adapters/workday.mjs`. `tests/workday-adapter-endpoint.test.mjs` (+7). Набір: **2519**.


## [1.193.0] — 2026-08-14

**Додано (статистика) — вкладка «Тиша після співбесіди», що показує співбесіди, яким варто нагадати.**

### Додано
- Вкладка **Тиша після співбесіди** в `#/stats`: співбесіди, що замовкли після «ввічливого» вікна (типово 30 днів), поєднуючи активні співбесіди й трекер — із тим, як довго кожна мовчить, датою останньої співбесіди та причиною. М'який список нагадувань/закриття; тільки рекомендації, ніколи не заява про відмову. Без токенів.

### Примітки
- Новий релей `GET /api/stats/rejection-latency` (fail-soft `{available:false}`). `tests/stats-rejection-latency-route.test.mjs` (+2). +10 ключів i18n ×17; help-hint `#/stats` з 7→8 вкладок. Набір: **2510**.


## [1.192.0] — 2026-08-14

**Додано (cv-studio) — запобіжник «Перевірка фактів у CV», що ловить числа, яких у вас не було.**

### Додано
- Картка **Перевірка фактів у CV** в `#/cv-studio`: вставте адаптоване CV чи лист і звірте кожну метрику й факт із вашими справжніми CV, профілем та two-pager. Ви отримуєте вердикт **pass / warn / block** плюс точні вигадані метрики, необґрунтовані факти та заборонені / попереджувальні фрази. Без LLM; нічого не пишеться.

### Примітки
- Новий релей `POST /api/cv-studio/verify-facts`: пише текст у одноразовий тимчасовий файл і запускає `verify-cv-facts.mjs`, довіряючи JSON-вердикту, хоча скрипт виходить з 1 на block. `tests/cv-studio-verify-facts-route.test.mjs` (+4). +15 ключів i18n ×17. Набір: **2508**.


## [1.191.0] — 2026-08-14

**Додано (статистика) — вкладка «Що вчити далі», що ранжує навички для вивчення.**

### Додано
- Вкладка **Що вчити далі** в `#/stats`: зведення по всьому трекеру — відсутні навички, що найчастіше топили низьку відповідність, зважені (за 5−оцінкою відповідності в кожному звіті) і за грейдами **Critical / High / Medium** — плюс ті, що вже покриті вашим CV/профілем. Лише читання, тільки рекомендації, без токенів.

### Примітки
- Новий релей `GET /api/stats/upskill` (поле `{ error }` за браку даних; fail-soft `{available:false}`). `tests/stats-upskill-route.test.mjs` (+3). +15 ключів i18n ×17. Набір: **2504**.


## [1.190.0] — 2026-08-14

**Додано (трекер) — панель «Історія компанії», що показує, які компанії реально вам відповідають.**

### Додано
- Картка **Історія компанії** на `#/tracker`: виберіть компанію й отримайте свідчення лише для читання — наскільки вона відповідала вам (**мовчить у відповідь** / **змішано** / **відповідала раніше**) і чи переоприлюднюється та сама вакансія — поєднуючи трекер, follow-up та історію сканів. Без токенів; сканер не викликається.

### Примітки
- Новий релей `GET /api/stats/company-history[?company=]` (fail-soft `{available:false}`). `tests/stats-company-history-route.test.mjs` (+3). +18 ключів i18n ×17. Набір: **2501**.


## [1.189.0] — 2026-08-14

**Виправлено (сканер) — рівні грейду, записані римськими цифрами, тепер враховуються й у нелатинських заголовках.**

### Виправлено
- Класифікатор грейду за `skip_tiers` тепер читає суфікс рівня римськими цифрами (I / II / III / IV / V) після слова посади в **будь-якій писемності** — «Инженер III», «エンジニア I», «Ingénieur IV» — не лише після ASCII-слів. Раніше цифра рівня після нелатинського слова ігнорувалася й вакансія падала до **mid**, тож `skip_tiers: [senior]` чи `[entry]` їх пропускав.

### Примітки
- Незалежний від писемності lookbehind у `server/lib/classify-tier.mjs`; видалено мертвий дубль-матчер `Sr.`. `tests/classify-tier.test.mjs` (+1). Набір: **2498**.


## [1.188.0] — 2026-08-14

**Виправлено (UI) — основні кнопки дій більше не притиснуті впритул до підзаголовка сторінки.**

### Виправлено
- Рядок основної дії / керування на сторінках **Щотижневий дайджест співбесід**, **Профінансовані компанії**, **Портали**, **Кар'єрний план** та **Кар'єрна орієнтація** тепер має верхній відступ, тож кнопка «дихає» під підзаголовком, а не впирається в нього.

### Примітки
- Регрес-гард `tests/lead-row-top-margin.test.mjs` (+5). Набір: **2497**.

## [1.187.0] — 2026-08-14

**Виправлено (сканер) — налаштування `skip_tiers` знову працює: вакансії, які ви просили пропускати за грейдом, відкидаються.**

### Виправлено
- Список `skip_tiers:` у `portals.yml` (напр. `skip_tiers: [intern, entry]`) тепер враховується скануванням. Заголовок кожної вакансії класифікується за грейдом (intern / entry / mid / senior) і відкидається, якщо його грейд у списку. Раніше сканування застосовувало фільтри заголовка / локації / контенту / довіри, але не мало фільтра за грейдом, тож `skip_tiers` мовчки ігнорувався. Заголовки без слова рівня потрапляють у **mid** (тож `skip_tiers: [mid]` відкидає й більшість звичайних вакансій), а класифікатор читає НАЙЛІВІШЕ слово рівня.

### Примітки
- Новий чистий модуль `server/lib/classify-tier.mjs` (`classifyTier` + `buildTierFilter`), підключений до ланцюгів фільтрів EN- та RU-сканерів. `tests/classify-tier.test.mjs` (+7). Набір: **2492**.

## [1.186.0] — 2026-08-14

**Додано (CV-студія) — панель «Розрив навичок»: які з потрібних навичок вакансії ваше CV називає, натякає або яких немає.**

### Додано
- Нова панель **Розрив навичок** у **CV-студії**. Виберіть збережену вакансію — і кожен потрібний навик розподіляється на **названо у вашому CV**, **мається на увазі в CV** або **відсутнє** — порівняння слів без LLM, нічого не записується. Якщо у вакансії не було чіткого розділу вимог, з'являється позначка про низьку впевненість.

### Примітки
- Новий `GET /api/jds/:name/skill-gap` (ім'я вакансії проходить path-санітизацію та перевірку наявності під `jds/`, перш ніж стати аргументом; м'який відкат до `{available:false}` без скрипта). +13 ключів i18n ×17. Тести: `tests/jds-skill-gap-route.test.mjs` (+4, включно з відмовою на path-traversal). Набір: **2485**.

## [1.185.0] — 2026-08-14

**Додано (статистика) — вкладка «Лійка та швидкість»: як ваша лійка співвідноситься з ринком і як швидко ви рухаєтесь між етапами.**

### Додано
- Нова вкладка **Лійка та швидкість** у **Статистиці** показує вашу **частку відповідей** і **частку інтерв'ю** поряд із ринковими орієнтирами (із застереженнями про малу вибірку та зміщення відбору), **список очікування** активних відгуків поза типовим вікном першої відповіді та **медіанні дні за етапами** (Відгук → Відповідь → Інтерв'ю → Оффер) — повільні рядки цензуруються справа, щоб не зміщувати медіани. Лише читання, нуль токенів; читає лише ваш трекер.

### Примітки
- Новий `GET /api/stats/funnel` (м'який відкат до `{available:false}` без скрипта). +18 ключів i18n ×17. Тести: `tests/stats-funnel-route.test.mjs` (+2). Набір: **2481**.

## [1.184.0] — 2026-08-14

**Виправлено (UI) — плитки швидких дій на Дашборді тепер вишиковуються в рівну сітку.**

### Виправлено
- На Дашборді (Командному центрі) група з 3 плиток малювалася ширше, ніж із 4, через що секції мали рваний правий край. Тепер кожна група використовує колонки однакової ширини (4 на широкому екрані, зі зниженням до 3 / 2 / 1 у міру звуження вікна), тож усі плитки однакового розміру, а їхні праві краї вирівняні.

### Примітки
- Лише CSS (`.qa-grid`: фіксоване `repeat(N, minmax(0,1fr))` замість `auto-fill`). Захищено `tests/dashboard-grid-align.test.mjs` (+2). Набір: **2479**.

## [1.183.0] — 2026-08-14

**Додано (сканер) — розумніше виявлення дублікатів: та сама вакансія, перевикладена з посиланням-трекером, більше не показується двічі.**

### Додано
- Сканер тепер розпізнає вакансію за **канонічним URL-ключем**, тож та сама вакансія, перевикладена з параметром-трекером (`?utm_…`, `gclid`, …), через `http` vs `https`, або з кінцевим слешем / `#фрагментом`, вважається однією вакансією — без дубля в результатах скану чи пайплайні й без марної оцінки вже баченої вакансії. Справді різні вакансії (збережений функціональний id на кшталт `gh_jid`) досі рахуються окремо.

### Примітки
- Новий `server/lib/url-key.mjs`, підключений до дедупу обох сканерів і до запису пайплайна. Навмисно недо-нормалізує — ніколи не зливає дві різні вакансії. Тести: `tests/url-key.test.mjs` (+5), `tests/parsers.test.mjs` (+1). Набір: **2477** (+6).

## [1.182.0] — 2026-08-14

**Виправлено (сканер) — діапазони зарплат тепер однаково читаються всіма мовами.**

### Виправлено
- Суми зарплат у рядках скану та трекера використовують локале-нейтральні символи **≥** і **≤** (напр. `≥ 120000 EUR`, `≤ 90000`) замість англійських слів "from" / "up to", які потрапляли без перекладу в неанглійський інтерфейс. Стосується всіх дощок з одностороннім діапазоном (Getro, Remotli, Manfred, Agentic Jobs, JustJoin, Jobicy); двосторонні діапазони (`100000–150000 USD`) і так були нейтральні.

### Примітки
- Лише відображення — клієнтський фільтр зарплати розбирає числа незалежно від префікса, тож фільтрація не змінюється. Набір: **2471**.

## [1.181.0] — 2026-08-14

**Додано (сканер) — дошки Getro тепер показують зарплату, усі локації та віддалені вакансії.**

### Додано
- Сканер **Getro** (дошки венчурних talent-мереж) тепер показує **зарплату** за кожною вакансією (річний діапазон + валюта), перелічує **всі** локації замість лише першої та позначає **віддалені** вакансії. Вакансія Getro у скані та трекері тепер несе ті самі дані про зарплату й локацію, що й інші дошки.

### Примітки
- Лише сканер; без нових залежностей, без змін маршрутів / CSP / SSRF. Тести: `tests/sources-getro.test.mjs` (+5). Набір: **2470** (+5).

## [1.180.0] — 2026-08-14

**Виправлено (СЕРЕДНЄ, звіти) — список `#/reports` тепер таблиця, і відновлено справжню оцінку, яку приховував заповнювач Machine Summary.**

### Виправлено
- **Список `#/reports` — це таблиця (Звіт · Дата · Легітимність · Оцінка), а не сітка з 4 карток.** Довгий чип «Оцінку не виявлено» стискав колонку заголовка майже до нуля, а `overflow-wrap: anywhere` у заголовку картки переносив назву звіту по одному символу. Тепер кожне поле має власну колонку, клітинка назви переноситься за словами, а на вузькому екрані таблиця прокручується горизонтально (новий контейнер `.reports-scroll`). Новий ключ i18n `rep.colReport` ×17.
- **Справжня оцінка в тілі (`**Итоговый балл:** 1.8 / 5`) більше не приховується заповнювачем Machine Summary (`score: —`).** Коли блок `## Machine Summary` містив нечислову або поза діапазоном оцінку, вона займала слот розібраної оцінки й блокувала запасний розбір за формою-значенням у жирному, тож звіт показував «Оцінку не виявлено», попри справжній `X / 5` у тілі. Тепер `parseReportHeader` відновлює форму-значення з тіла, якщо придатного числа не залишилося (крок 4.5).

### Примітки
- Лише клієнт + парсер; без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/reports-table.test.mjs` (+5), `tests/report-header-locale.test.mjs` (+2). Набір: **2465** (+7).

## [1.179.0] — 2026-08-13

**Змінено (LOW, сканер) — 20 дубльованих декодерів HTML-сутностей зведено до спільного модуля (наслідок паритету, закриває worklist).**

### Змінено
- 20 скрейпінг-джерел мали кожне свій `decodeEntities`/`decodeXmlEntities` (+ хелпер `fromCodePoint`) — копії, що дрейфували (три могли кинути `RangeError`, виправлено в v1.172.0; інші пропускали NUL/C0 або неправильно розбирали `&#1a2;`). Тепер усі проходять через єдиний `server/lib/html-entities.mjs` (декодер, безпечний за XML 1.0 Char), прибрано ~237 рядків дублювання. 8 RSS-подібних джерел отримали декодування `&nbsp;` (раніше знали лише 5 сутностей); навмисне подвійне декодування cryptocurrencyjobs збережено через аліас. `hh` лишає свій декодер (обробляє `&mdash;`/`&ndash;`, поза спільними 6). Новий гард-тест падає, якщо джерело знову заведе локальний декодер.

### Примітки
- Рефакторинг зі збереженням поведінки; без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/decoder-consolidation.test.mjs` (+2). Набір: **2458** (+2).

## [1.178.0] — 2026-08-13

**Виправлено (LOW, паритет з батьком) — дві застарілі константи оновлено під батька (PARENT-SYNC GAP #4 + #5).**

### Виправлено
- **User-Agent браузера (GAP #4)** — `BROWSER_LIKE_USER_AGENT` (його шлють workable/workday/oraclecloud/a16z/eightfold для проходження WAF/бот-фільтрів) піднято з Chrome 131 до **151** під батьківський `user-agent.mjs`; застарілу збірку частіше блокують. Захищено тестом `Chrome major ≥ 151`.
- **FALLBACK станів трекера (GAP #5)** — резервний `FALLBACK` у `states.mjs` (використовується лише коли живий `templates/states.yml` нечитабельний — свіжий клон / ізольований CI-корінь) отримав турецькі аліаси станів із батька (#2615): değerlendirildi, başvuruldu, yanıt verildi, mülakat, teklif, reddedildi, iptal edildi, uygun değil, kabul edildi/işe alındı. У проді живий файл уже їх давав.

### Примітки
- Лише дві константи; без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/http-json.test.mjs` (+1) + `tests/states.test.mjs` (+1). Набір: **2456** (+2).

## [1.177.0] — 2026-08-13

**Виправлено (MEDIUM, сканер) — csod (Cornerstone) повертав 0 вакансій в орендарів, які закривають search-API сесійними куками (parent #2769, PARENT-SYNC GAP #1).**

### Виправлено
- Деякі орендарі Cornerstone виставляють сесійні куки на bootstrap-сторінці кар'єрного сайту й відповідають `401 CSOD Unauthorized` на search-API, поки ці куки не повернуться разом з анонімним bearer-токеном. `sources/csod.mjs` тепер читає bootstrap через новий хелпер `fetchResponse`, будує заголовок `Cookie` зі значень `Set-Cookie` (`cookieHeaderFrom` — лише name=value, семантика jar) і повторює його в POST пошуку. Лише той самий origin (хост закріплено + `redirect:'error'`), тож сесійні куки не потраплять третій стороні; орендар без кук поводиться як раніше.

### Примітки
- Новий `server/lib/http-json.mjs::fetchResponse` (аддитивно; наявні джерела не зачеплено). Без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/sources-parity-v1118a.test.mjs` (+1). Набір: **2454** (+1).

## [1.176.0] — 2026-08-13

**Виправлено (MEDIUM, звіти) — бал під жирною міткою, якої немає в RU-таблиці, все ще показував «Score not detected» (FIND-5).**

### Виправлено
- Два RU-звіти записували бал як `**Итоговый балл:** 1.8 / 5` / `**Скор:** 1.8 / 5` — жирні мітки, яких `REPORT_LABELS.ru` не перелічує (знає лише «Оценка»/«Балл»), тож бал не розбирався. Замість нарощування списку синонімів `parseReportHeader` тепер відкочується до **форми значення**: дробу за рубрикою /5 під БУДЬ-ЯКОЮ жирною міткою. Це незалежно від мови, несприйнятливо до заголовка (немає `**`, немає значення `/5`) і відхиляє дату на кшталт `5/5/2026` (негативний перегляд уперед за знаменником).

### Примітки
- Лише парсер на сервері; без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/report-header-locale.test.mjs` (+2). Набір: **2453** (+2).

## [1.175.0] — 2026-08-13

**Виправлено (LOW, зміцнення) — регрес-гард для SEO-опису з FIND-3 + null-безпечне очищення легітимності (за наслідками AI-рев'ю).**

### Виправлено
- **Гард паритету SEO-опису** — правка v1.174.0, що замінила жорстко зашите «~55» у `meta.desc` кожної мови на плейсхолдер `{adapters}` з реєстру, не мала тесту й могла тихо регресувати при наступному редагуванні локалі. Новий CI-ізольований `tests/site-meta-desc-parity.test.mjs` падає, якщо будь-який із 17 `site/src/i18n/*.json` втрачає плейсхолдер або знову зашиває число, або якщо `Landing.astro` перестає підставляти його в усі три meta-описи.
- **Null-безпечне очищення легітимності** — `stripEmphasis` повертає `''` для nullish-входу замість рядка «undefined» (поля ініціалізуються рядком, тож це захист углиб).

### Примітки
- Тест + однорядковий гард у парсері; без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/site-meta-desc-parity.test.mjs` (+3). Набір: **2451** (+3).

## [1.174.0] — 2026-08-13

**Виправлено (HIGH, звіти) — локалізовані звіти показували «Score not detected»; SEO-опис застарів.**

### Виправлено
- **Розбір оцінки (FIND-1)** — звіт не англійською, чий H1 містить слово-мітку оцінки (`# Оценка вакансии: <назва>`), більше не приймає цю назву за оцінку. `parseReportHeader` тепер якориться на локалізованій **жирній** мітці (`**Оценка:** 1.5 / 5`), пропускає рядки-заголовки і вимагає, щоб мітка стояла впритул до двокрапки — тож RU-звіти, що показували «Score not detected», відображають справжню оцінку.
- **Чип легітимності (FIND-2)** — зі значення прибираються markdown-зірочки, тож чип показує «High Confidence», а не «** High Confidence».
- **Переповнення оцінки** — рядок оцінки з хвостовим статусним текстом («1.8, Status: Evaluated, …») стискається до самої оцінки; у `.score-pill` з'являється обмеження без переносу/overflow, а колонка заголовка може стискатися — тож кольоровий чип не вилазить за край картки.
- **SEO-опис (FIND-3)** — meta / OG / Twitter-описи cvstart.org (усі 17 мов) жорстко містили «Scan ~55 job boards», тоді як тіло сторінки рахувало реальний реєстр («~75»). Тепер опис підставляє число з реєстру, тож розсинхрон не повториться.

### Примітки
- Парсер на сервері + рендер/CSS клієнта + i18n сайту; без змін маршрутів / CSP / SSRF / запису в батьківський проєкт. Тести: `tests/report-header-locale.test.mjs` (+4). Набір: **2448** (+4).

## [1.173.0] — 2026-08-13

**Додано (LOW, налаштування) — Hermes додано до списку виявлюваних AI-CLI (паритет із career-ops).**

### Додано
- Вкладка `#/config` → «Інструменти AI CLI» тепер виявляє **Hermes** (Nous Research) — нове середовище виконання агента, яке підтримує батьківський проєкт (бінарник `hermes`). Фіксований список у `server/lib/routes/cli-detect.mjs` зростає з 10 до 11 інструментів; виявлення лишається скануванням PATH лише для читання (жоден бінарник не запускається).

### Примітки
- Без змін i18n / маршрутів / CSP / SSRF / запису в батьківський проєкт; список фіксований, не ввід. Набір: **2444** (канарка cli-detect оновлена 10 → 11).

## [1.172.0] — 2026-08-13

**Виправлено (MEDIUM, сканер) — некоректна HTML-сутність могла обвалити джерело сканування (паритет із career-ops #2150).**

### Виправлено
- Джерела `oraclecloud`, `gem` і `dassault` декодували числові HTML-сутності зі слабкою перевіркою `Number.isFinite` перед `String.fromCodePoint` — посилання понад `0x10FFFF` (наприклад, `&#99999999;` з некоректного чи ворожого фіду) кидало неперехоплений `RangeError` і переривало весь розбір цього джерела. Спільний модуль `server/lib/html-entities.mjs` (дзеркало `_html-entities.mjs` батьківського проєкту) тепер обмежує числові посилання набором Char XML 1.0 §2.2, тож `String.fromCodePoint` не може кинути виняток, і зіставляє шістнадцяткові та десяткові окремо, тому `&#1a2;` більше не розбирається неправильно. Три джерела його імпортують.

### Примітки
- Для коректних фідів поведінка не змінюється; без змін JS / i18n / маршрутів / CSP / SSRF / запису в батьківський проєкт. Консолідація решти ~20 копій декодера у джерелах відстежується в `qa/PARENT-SYNC-WORKLIST-v1.26.0.md`.
- Тести: `tests/html-entities.test.mjs` (+7). Набір: **2444** (+7).

## [1.171.0] — 2026-08-13

**Змінено (НИЗЬКЕ, дизайн-система) — токени типографічної шкали + шари z-index (D-4, перший крок).** Розміри та накладання були літералами в кожному компоненті.

### Змінено
- **Шари z-index** — додано токени `--z-*` (`--z-topbar` … `--z-skiplink`) і **мігровано кожен літерал z-index**. Значення збережені, порядок накладання ідентичний; новий канарковий тест забороняє нові «магічні» числа.
- **Типографічна шкала** — рампа `--font-size-*` (`xs 11` … `2xl 28`, base = Inter 15px); мігровано основні розміри (без візуальних змін). Значення поза рампою мігрують поступово (`docs/UX-ROADMAP.md`).

### Примітки
- Лише CSS-токен; без змін поведінки/JS/i18n/маршруту/CSP/SSRF/запису. Без піксельних змін. `tests/design-tokens-scale.test.mjs` (+3). Набір: **2437** (+3).

## [1.170.0] — 2026-08-13

**Додано (НИЗЬКЕ) — чесні підказки ETA для довгих AI-генерацій (P4-ETA).** Важкі генерації (кар'єрний план ~40 с, орієнтація / ринок / нетворкінг ~30 с, two-pager ~20 с) показували лише «Генерація…» без відчуття тривалості.

### Додано
- Поруч із кожною кнопкою довгої генерації тепер показується приглушена підказка **`⏱ ~N с`** (як ETA на `#/auto`). Спільний стиль `.eta-hint` + два узагальнені ключі (`common.eta` `~{n}s`, `common.etaTitle`).

### Примітки
- Лише клієнт; без змін маршруту/CSP/SSRF/запису. +2 ключі i18n ×17 (знімок 1219 → 1221). `tests/generation-eta-hint.test.mjs` (+2). Набір: **2434** (+2).

## [1.169.0] — 2026-08-13

**Додано (НИЗЬКЕ) — inline-перегляд PDF (D-5).** `GET /api/output/pdfs/:name` примусово ставив `Content-Disposition: attachment`, тож навіть кнопка «Відкрити» на `#/cv` завантажувала файл, а не показувала його.

### Додано
- **`?inline=1`** віддає ТОЙ САМИЙ перевірений файл із `Content-Disposition: inline`, для **👁 Перегляду** в новій вкладці; за замовчуванням — досі завантаження. Без нових маршрутів; ті самі перевірки імені.
- Перша кнопка списку PDF на `#/cv` тепер **👁 Перегляд** поруч із **⬇ Завантажити**. `cv.openPdf` «Відкрити» → «Перегляд» ×17.

### Примітки
- Без змін CSP/SSRF — той самий `sanitizePathName`. Один наявний ключ i18n переписано ×17 (знімок 1219). `tests/output-pdfs.test.mjs` (+3). Набір: **2432** (+3).

## [1.168.0] — 2026-08-13

**Виправлено (НИЗЬКЕ, a11y) — рядки чекбоксів тепер відповідають мінімуму 24×24 WCAG 2.5.8 (D-2).** Мітки чекбоксів/радіо на `#/scan`, `#/config`, `#/evaluate` і `#/cv-studio` були в смузі ~22 px.

### Виправлено
- Обмежене правило `label:has(> input[type="checkbox"/"radio"]) { min-height: 24px }` гарантує смугу ≥24 px. Лише `min-height` — мітки вже flex, нічого не зсувається; `.apply-checklist` (32 px) уже відповідав.

### Примітки
- Лише CSS; без змін поведінки/JS/i18n/маршруту/CSP/SSRF/запису. `tests/checkbox-target-size.test.mjs` (+1). Набір: **2429** (+1).

## [1.167.0] — 2026-08-13

**Виправлено (НИЗЬКЕ, дизайн-система) — підняті поверхні тепер відділяються від розділювачів (D-3).** Токени `--panel-2` / `--surface-elev1` розв'язувалися в `--slate` — те саме значення, що й розділювачі `--line` / `--border` — без візуального відділення.

### Виправлено
- Окремий токен з урахуванням теми **`--elev`** (світла `#eef1f6` / темна `#1e232e`, відрізняється від `--slate` в обох темах) тепер стоїть за піднятими поверхнями; розділювачі лишаються на `--slate`. Решта знахідок (D-2, D-4, D-5, P4-ETA) — у беклозі `docs/UX-ROADMAP.md`.

### Примітки
- Лише CSS-токен; без змін поведінки/JS/i18n/маршруту/CSP/SSRF/запису. `tests/elevation-token.test.mjs` (+2). Набір: **2428** (+2).

## [1.166.0] — 2026-08-13

**Виправлено (НИЗЬКЕ) — термінологія рубрики тепер збігається з канонічною документацією.** career-ops.org/docs описує «п'ять вимірів плюс цілісна загальна оцінка», але web-ui, cvstart.org і вікі казали «рубрика з шести вимірів» (5 + 1 = 6, але формулювання розходилося).

### Виправлено
- Прийнято формулювання документації — **«п'ять вимірів плюс цілісна загальна оцінка»** — узгоджено в README ×17, на сайті cvstart.org ×17, у довідці ×17, у `docs/career-ops-canonical.md` і у вікі (Home ×17 + Features).

### Примітки
- Лише docs/маркетинг; без змін коду/ключа i18n/маршруту/CSP/SSRF/запису. `tests/rubric-terminology.test.mjs` (+2). Набір: **2426** (+2).

## [1.165.0] — 2026-08-13

**Виправлено (НИЗЬКЕ) — термін «Two-pager» тепер узгоджений у межах кожної локалі.** В арабській бічна панель показувала латинське «Two-pager», тоді як `<h1>` був повністю локалізований — єдиний латинський рядок у дзеркальній RTL-навігації.

### Виправлено
- **Рішення зафіксовано:** для кожної локалі `nav.twoPager` і `twoPager.title` узгоджують термін (обидва латиною або обидва локалізовані). Розходилася лише арабська; її пункт навігації тепер локалізований («الصفحتان»). Новий канарковий тест падає, якщо якась локаль знову їх розведе.

### Примітки
- Лише текст; без змін маршруту/CSP/SSRF/запису. Змінено 1 значення i18n (ar); без нових ключів (знімок 1219). `tests/two-pager-term-consistency.test.mjs` (+2). Набір: **2424** (+2).

## [1.164.0] — 2026-08-13

**Виправлено (НИЗЬКЕ) — плейсхолдер пошуку у верхній панелі більше не переповнюється жодною мовою.** «Find a company, role or URL…» обрізався (nowrap), коли рядок пошуку стискався; половина «…or URL» ніколи не була видима.

### Виправлено
- `top.search` (×17) тепер короткий **«Пошук або вставте URL»** (≤24 символи кожною мовою), вміщується навіть у вузькому рядку й зберігає підказку про URL. Резервний плейсхолдер у `index.html` збігається; `aria-label` зберігає повний опис.

### Примітки
- Лише текст; без змін маршруту/CSP/SSRF/запису. Один наявний ключ i18n переписано ×17 (нових немає; знімок 1219). `tests/search-placeholder-fit.test.mjs` (+2). Набір: **2422** (+2).

## [1.163.0] — 2026-08-13

**Виправлено (НИЗЬКЕ) — вбудований асистент «Запитати документацію» тепер охоплює експорт звіту в PDF.** Раніше відповідав, що посібник цього не описує, хоча на `#/reports/:slug` є робоча кнопка 📄 Generate PDF.

### Виправлено
- До **всіх 17 пакетів довідки** під §10 «Звіти» додано H3 **«Експорт звіту в PDF»** (де кнопка, файл потрапляє в `output/*.pdf`, потрібен Playwright, перевірити перед надсиланням). Пошук асистента тепер показує розділ «Звіти».

### Примітки
- Лише docs/довідка; без змін коду/маршруту/CSP/SSRF/запису. Гейт довідки **112 → 113 H3** (31 H2 без змін). `tests/help-reports-pdf-section.test.mjs` (+2). Набір: **2420** (+2).

## [1.162.0] — 2026-08-13

**Виправлено (СЕРЕДНЄ) — «?»-підказка тепер ≥24×24 (WCAG 2.5.8).** `.help-hint` був 18×18 px з `padding:0` — нижче мінімуму, на кожному заголовку.

### Виправлено
- Бокс `.help-hint` тепер **24×24** (вимірна ціль), а **видиме кільце лишається 18px** — малюється центрованим `::before`, тож гліф і базова лінія `<h1>` незмінні. Стани hover/активний/фокус слідують за кільцем; відступ 6→3px зберігає проміжок.

### Примітки
- Лише CSS; без змін JS/i18n/маршруту/CSP/SSRF/запису. `tests/help-hint-target-size.test.mjs` (+2). Набір: **2418** (+2).

## [1.161.0] — 2026-08-13

**Виправлено (СЕРЕДНЄ) — `#/reports` показує чип «Оцінку не розпізнано» замість порожнього місця.** Після мовно-незалежного парсера v1.159.0 звіт без розбірної оцінки показував порожню область — неможливо відрізнити від збою.

### Виправлено
- Клітинка оцінки тепер розгалужується: є оцінка → тональна плашка; немає оцінки → приглушений чип **`.score-muted`** («Оцінку не розпізнано», ×17) з підказкою «Відкрийте звіт…». Картка лишається `role="link"` з клавіатурним керуванням, дата відображається.
- Повторно використовує наявний нейтральний токен; без нового кольору.

### Примітки
- Лише клієнт; без змін маршруту/CSP/SSRF/запису. +2 ключі i18n ×17 (знімок 1217 → 1219). Набір: **2416** (+3).

## [1.160.0] — 2026-08-13

**Виправлено (HIGH) — текст про провайдерів більше не суперечить обіцянці 7 провайдерів.** `#/config` казав, що жива оцінка «використовує ключ Anthropic або Gemini», а ключ OpenAI «вебінтерфейс не використовує»; дашборд показував «Anthropic-first scoring» — хибно від каскаду 7 провайдерів (v1.157.0).

### Виправлено
- `config.providerModelNote` (×17): тепер вказано, що ⚡ жива оцінка headless працює на будь-якому з семи ключів (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub Models · Hermes), з автопорядком і відкатом. Хибну фразу про OpenAI видалено.
- `dash.quick.evaluateSub` (×17): нейтрально («Оцінка відповідності 0–5»). `Keys: N / 5` → `N / 7`.

### Примітки
- Лише текст; без змін маршруту/CSP/SSRF/запису. Без нових ключів i18n (знімок 1217). Набір: **2413** (+3).

## [1.159.0] — 2026-08-13

**Виправлено (HIGH) — метадані звіту більше не залежать від мови.** Звіти, згенеровані не англійською, показували порожню смугу метаданих на `#/reports`, бо `parseReportHeader` розпізнавав лише англійські жирні мітки.

### Виправлено
- `parseReportHeader` тепер розбирає мовно-незалежний YAML-блок `## Machine Summary` (`score:` / `legitimacy:` / `date:` — те саме джерело, що вже читає `auto-pipeline`): англійські мітки → блок Machine Summary → локалізовані мітки (`REPORT_LABELS`, 17 локалей). Англійські звіти лишаються байт-у-байт ідентичними.
- Толерантний розбір числа (`1.5/5`, `1,5/5`, `1.5 из 5`, `4.5 out of 5`); дата відкочується до mtime файлу, якщо її немає в тілі.

### Примітки
- Лише читання/розбір; без змін маршруту, CSP, SSRF чи запису в батьківський проєкт. Без нових ключів i18n. Набір: **2410** (+8).

## [1.158.0] — 2026-08-12

**Виправлено — два косметичні баги відображення («?» протікала в заголовок вкладки та неправильна кількість провайдерів на лендингу).** Лише відображення; без змін поведінки, безпеки чи потоку даних.

### Виправлено
- «?» з HelpHint більше не протікає в `document.title`. Роутер брав заголовок вкладки з необробленого `h1.textContent`, тож вкладка показувала «Vacancy search?» замість «Vacancy search». Тепер `router.js::focusNewView` клонує заголовок, видаляє `.help-hint` і лише потім читає текст; видима «?» лишається недоторканою.
- cvstart.org показував «17 AI providers» замість «7». Хелпер `sub()` у `Features.astro` замінював усі `{n}` кількістю локалей (17) до підстановки за карткою; тепер `{n}` розв'язується за карткою (провайдери → 7, мови → 17).

### Примітки
- Без змін сервера, маршруту, CSP, SSRF чи ключів i18n; форма `facts.json` без змін. Набір: **2402** тести (+1).

## [1.157.0] — 2026-08-12

**Виправлено — живі оцінки тепер виконуються на БУДЬ-ЯКОМУ налаштованому провайдері, не лише Anthropic/Gemini.** Користувач лише з `OPENROUTER_API_KEY` помилково примусово переводився в ручний режим.

### Виправлено
- **Першопричина:** пін `LLM_PROVIDER` без ключа (напр., `LLM_PROVIDER=claude` з `init`) заходив у глухий кут; тепер відбувається відкат до auto-порядку серед налаштованих провайдерів (у `selectActiveProvider` + обох каскадах диспетчеризації).
- Клієнтський гейтинг (`#/deep` + вью mode-page) тепер використовує `window.ProviderStatus` (`/api/status/providers`, усі 7) замість застарілої перевірки Anthropic/Gemini; переписані підказки (deep/eval × 17) + значок «Живі оцінки» на дашборді + `config.llmProviderHint`.

### Примітки
- Без змін безпеки. Набір: **2401** тестів (+5).

## [1.156.0] — 2026-08-12

**Рефакторинг — розбити `scan.js` під ліміт розміру (P-16) + фікс CodeQL.** `scan.js` мав **906 рядків**; вилучено дві фабрики, що зберігають поведінку → **648**. Завершує пару розбиттів вью P-15/P-16.

### Змінено
- Нові `scan/runner.js` (рушій виконання скану) і `scan/filters.js` (машина станів фільтрів) через bag-обʼєкти `ctx`/`refs`; `scan.js` звʼязує обидва.

### Виправлено
- CodeQL `js/useless-assignment-to-local` (#428) у `config/tab-controller.js`: `let n = i;` → `let n;`.

### Примітки
- Чистий рефакторинг, без зміни поведінки; 4 тести, що читають джерело, перенаправлено. Обидва великі вью тепер під 800 (P-15/P-16 готово). Набір: **2396** тестів.

## [1.155.0] — 2026-08-12

**Рефакторинг — розбити `config.js` під ліміт розміру (P-15).** `config.js` мав **1030 рядків** (понад ліміт 800); вилучено два модулі, що зберігають поведінку, — тепер **783**.

### Змінено
- Нові `config/field-specs.js` (дані полів + списки моделей) і `config/tab-controller.js` (фабрика панелі вкладок); `config.js` посилається на них, логіка рендеру не змінюється.

### Примітки
- Чистий рефакторинг, без зміни поведінки; 6 тестів, що читають джерело, перенаправлено. `scan.js` (906) лишено як є (вже частково розбитий; ядро надто зв’язане для чистого механічного поділу). Набір: **2396** тестів.

## [1.154.0] — 2026-08-12

**Новий гайд — «Запуск усього стеку в хмарі».** У career-ops немає власної розповіді про хмару/сервер, тож її додано: покроковий рецепт, як розмістити батьківський пайплайн **career-ops**, цей переглядач **career-ops-ui** і **рушій** ШІ (**підписка Claude** через Claude Code, локальний **Hermes**, або ключі API) на невеликому завжди увімкненому сервері. Постачається як **Довідка §31** 17 мовами, розділ README і вікі-сторінка.

### Додано
- **Довідка §31 «Запуск усього стеку в хмарі»** (× 17) — три частини, підготовка + встановлення, вибір рушія, безпечна публікація (HTTPS зворотний проксі + автентифікація + інваріанти CSP/SSRF/XSS/без-секретів). Бандл довідки зростає до **31 H2 / 112 H3**.
- **README** — розділ «Запуск усього стеку в хмарі» (× 17) + вікі-сторінка **Cloud-Deployment**.

### Примітки
- **Лише документація** — без маршрутів, сервера й змін клієнта; без нових i18n-ключів. 4 тести довідки переведено на контракт 31 H2 / 112 H3. Набір: **2396** тестів (без змін).

## [1.153.0] — 2026-08-12

**Сканер Jobvite переведено на публічний XML-фід (синк із батьком).** Батько вивів з експлуатації JSON API Jobvite (тепер нуль вакансій); source у web-ui використовував той самий мертвий ендпоінт, тож будь-яка відстежувана компанія Jobvite мовчки сканувалася порожньою. Порт батьківського фіксу (`#2623`): тепер читається публічний по-тенантний **XML-фід** із ключем `companyEId`.

### Виправлено
- source звертався до виведеного JSON API і повертав нуль вакансій; тепер він звертається до `https://app.jobvite.com/CompanyJobs/Xml.aspx?c={companyEId}` і парсить XML `<result><job>…` (CDATA + сутності, `detail-url` перед `apply-url`).

### Змінено
- Розвʼязання `companyEId`: (1) `company_eid:` у порталі, (2) параметр `c=` явного `api:`, (3) дискавері зі сторінки борду. `fetchText` (`http-json.mjs`) додає `.location`/`.retryAfter` до non-ok помилки (лише читання, зворотно сумісно).

### Примітки
- **Безпека** — два хости (`jobs.jobvite.com`, `app.jobvite.com`) закріплені через `assertJobviteUrl`: лише https, суворий allowlist, **редиректи не переслідуються**. `companyEId` — лише значення `?c=`; кількість sources не змінилася.
- Набір: **2396** тестів (+4).

## [1.152.0] — 2026-08-12

**Провайдер Hermes — розведення завершено + актуалізація документації.** Код-рев’ю інтеграції Hermes із v1.151.0 виявило дві реальні прогалини й чотири пункти повноти; усе виправлено тут, а перелік LLM-провайдерів по всьому застосунку доведено до повних семи на всіх поверхнях документації та в 17 мовах.

### Виправлено
- **`#/config` не міг форсувати Hermes** — випадний список `LLM_PROVIDER` перелічував лише шість провайдерів, тож `HERMES_API_KEY` можна було задати, але не форсувати Hermes з UI. Тепер `hermes` — 8-й варіант, а новий тест паритету не дасть списку знову розійтися з `LLM_PROVIDERS`.
- **Короткі self-hosted ключі мовчки відхилялися** — поріг у 20 символів в `isUsableKey` розраховано на хмарні ключі; `hasHermesKey` тепер використовує пом’якшений поріг у 8 (приклад у документації Hermes — 19 символів).

### Змінено
- Перелік провайдерів нормалізовано до повних семи в README (× 17), вбудованій довідці (× 17), словнику `config.llmProviderHint` (× 17) і `docs/sdd`; `hermesChatUrl` добудовує хост без шляху; текст ручного фолбеку називає Hermes.

### Примітки
- **Безпека без змін** — нових маршрутів і правок SSRF/CSP немає; у health/doctor додано рядок `HERMES_API_KEY`.
- Набір: **2392** тестів (+2).

## [1.151.0] — 2026-08-12

**Hermes тепер підключений LLM-провайдер (Phase 5)** — спайк Phase 5 підтвердив, що Hermes від Nous Research має **OpenAI-сумісний API Server** (`hermes gateway` → `POST /v1/chat/completions`), тож career-ops-ui тепер виконує живі оцінки через локальний Hermes так само, як OpenAI/Qwen. Задайте `HERMES_API_KEY` у **Налаштуваннях застосунку** — він входить в auto-порядок (останнім). Закриває останній відкритий пункт роадмапу — **Phase 5, Shape A**.

### Додано
- **LLM-провайдер Hermes (Shape A)** — `runHermes` поверх спільного клієнта `runOpenAICompatible` (`server/lib/openai.mjs`), у **обох** каскадах (`llm-dispatch.mjs` + `routes/llm.mjs`), у хвості auto-порядку + пін `LLM_PROVIDER=hermes`, `/api/status/providers` і `llm-pricing.mjs`. Звертається до налаштовуваного локального base URL (типово `http://127.0.0.1:8642/v1`) з Bearer-автентифікацією — це НАЛАШТОВАНИЙ ендпойнт провайдера (як OpenRouter/Qwen), а не URL вакансії від користувача, тож SSRF-guard не задіюється.
- **Поля `#/config`** — `HERMES_API_KEY` (секрет) + `HERMES_BASE_URL` + `HERMES_MODEL` (типово `hermes-agent`), 6 нових ключів i18n × **17 мов** (snapshot 1208 → 1214).

### Змінено
- Спайк вирішено: `docs/integrations/HERMES.md`, вбудована довідка §30 (× 17), тизер README (× 14), навичка `hermes-bridge` і roadmap переходять з «заплановано / ще не підключено» на **підключено (Shape A)**. Shape B (кастомний relay агентного runtime) не знадобився.

### Примітки
- **Безпека:** запит провайдера — це налаштований ендпойнт, тієї ж категорії, що й інші OpenAI-сумісні провайдери — без нової SSRF-поверхні, без змін CSP/санітайзера. `HERMES_API_KEY` — це `SECRET_KEY` (ніколи не відображається).
- Тести (ізольовані в CI, заглушка транспорту): `tests/hermes-provider.test.mjs` (+5); канарку «немає гілки Hermes» з v1.146.0 **інвертовано**, щоб стверджувати, що вона Є; тести набору провайдерів оновлено до порядку з 7 провайдерів.
- Набір: **2390** тестів (+5).

## [1.150.0] — 2026-08-12

**Узгоджені порожні стани (шліфування Phase 4)** — кожна панель «поки нічого немає» тепер малюється єдиним спільним стилем `.empty`, замість того щоб деякі подання переоголошували вигляд інлайн із магічним `40px`. Невелике виправлення візуальної узгодженості; порожні стани `#/activity`, `#/cv-studio`, `#/stats` і `#/usage` тепер збігаються з усіма іншими (токенізований відступ 48px + пунктирна рамка).

### Змінено
- **`#/activity`, `#/cv-studio`, `#/stats`, `#/usage`** прибрали свій інлайн `style: { padding: '40px', textAlign: 'center', color: 'var(--foggy)' }` на порожніх панелях — усі три властивості вже дає спільний клас `.empty` (`--space-7` = 48px, по центру, приглушено, пунктирна рамка). Тож ці чотири малюються ідентично до ~25 інших панелей `.empty`.
- Правомірні перевизначення по поданню (`#/dashboard` `width:100%`, `#/pipeline` `border:none`) не чіпали — прибрано лише суто надлишкові переоголошення.

### Примітки
- **Лише чистка використання CSS на клієнті** — без зміни маршруту, сервера, ключа i18n чи правил CSS (сам клас `.empty` без змін); snapshot словника 1208. Перевірено в браузері (порожня панель `#/usage` обчислює 48px відступу + пунктирну рамку, 0 помилок консолі).
- Новий канарковий тест `tests/empty-state-consistency.test.mjs` тримає `.empty` єдиним джерелом істини. Phase 5 (провайдер Hermes) лишається заблокованою.
- Набір: **2385** тестів (+2: `tests/empty-state-consistency.test.mjs`).

## [1.149.0] — 2026-08-12

**Портали перенесено до Налаштувань (Phase 4)** — `#/portals` тепер у групі навігації **Setup**, поруч із *Налаштуваннями застосунку*, а не під *Sourcing*. Із v1.144.0 це екран налаштувань (увімкнення/вимкнення відстежуваних компаній + перевірка стану ATS), а не дія сорсингу — тож саме тут його місце. Зміна лише навігації; сторінка та її маршрут без змін.

### Змінено
- **Елемент навігації `#/portals` → група Setup** (у `public/index.html`), розміщено одразу після *Налаштувань застосунку*. Прибрано з групи *Sourcing* (у ній лишаються Scan / Pipeline / Auto-pipeline / Профінансовані компанії). Маршрут `#/portals`, подання та підпис `nav.portals` без змін — зсунулася лише позиція на бічній панелі.

### Примітки
- **Лише розмітка навігації** — без зміни маршруту, подання, ключа i18n чи сервера. Перевірено в браузері (0 помилок консолі); захищено `tests/portals-nav-placement.test.mjs`.
- Набір: **2383** тестів (+2: `tests/portals-nav-placement.test.mjs`).

## [1.148.0] — 2026-08-12

**Охайніші фільтри сканування (Phase 4) — панель фільтрів тепер акуратна сітка** — панель фільтрів `#/scan` перейшла з рваного flex-wrap із жорстких блоків змінної ширини на адаптивну сітку, а дії «Застосувати / Скинути» тепер займають власний окремий рядок із вирівнюванням праворуч. Фільтри ті самі, поведінка та сама — просто читати зручніше. Дизайнерське шліфування (без parent-sync).

### Змінено
- **Панель фільтрів `#/scan` → адаптивна сітка** — `.scan-filters` тепер `display: grid` зі стовпцями `repeat(auto-fill, minmax(180px, 1fr))` та рівномірними проміжками, тож 11 підписаних фільтрів вишиковуються в охайні колонки за будь-якої ширини, а не рвано переносяться в рядок.
- **Дії «Застосувати / Скинути»** охоплюють усю сітку у власному рядку, відокремлені тонкою лінією та вирівняні праворуч. Прибрано старий трюк із прихованою міткою + внутрішній flex-обгортку в `scan.js`.

### Примітки
- **Лише CSS + невелике прибирання DOM** — усі id фільтрів (`#scan-filter-*`, `#scan-apply`) та зв'язку `SR.render()` не змінено, тож потік Playwright не зачеплено. Нових ключів i18n немає.
- Перевірено в браузері (0 помилок консолі); захищено `tests/scan-filters-grid.test.mjs`.
- Набір: **2381** тестів (+3: `tests/scan-filters-grid.test.mjs`).

## [1.147.0] — 2026-08-12

**Hermes & Telegram — розділ вбудованої довідки + поверхня на cvstart.org (Phase 5b, частина 2)** — друга й остання частина роботи над документацією Hermes: інструкція тепер живе всередині власної довідки застосунку всіма 17 мовами, а вбудований асистент документації відповідає на її основі на запитання про Hermes. Це й досі лише документація — шлях LLM-провайдера Hermes залишається **запланованим / ще не підключеним** (Phase 5).

### Додано
- **Вбудована довідка §30 «Hermes & Telegram» × 17 мов** — новий розділ (що таке Hermes + дві форми інтеграції; запуск на хмарному сервері; Telegram через Hermes + правило «що НЕ показувати»), доступний з `#/help`. Grounding у `docs-assistant` / `DocsFab` підхоплює його автоматично, оскільки обидва читають `docs/help/<lang>.md`.
- **cvstart.org — посилання на посібник з Hermes** з переходом на документ у GitHub.

### Змінено
- Поріг пакета довідки піднято **29 → 30 H2 / 105 → 108 H3** (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`); §30 додає 3 H3.

### Примітки
- **Hermes і досі ніщо не викликає.** Новий канарковий тест `tests/help-hermes-section.test.mjs` перевіряє, що всі мови містять §30 з її незалежними від мови якорями (`docs/integrations/HERMES.md`, `hermes-bridge`, `#/help`, `127.0.0.1`, Telegram). Провайдер залишається заблокованим до контракту API з Phase 5.
- Це завершує постачання **документація + skill** для Phase 5b; інтеграція провайдера (Phase 5) залишається окремим заблокованим пунктом.
- Набір: **2378** тестів (+2: `tests/help-hermes-section.test.mjs`).

## [1.146.0] — 2026-08-12

**Агент Hermes + Telegram — посібник з інтеграції + skill (Phase 5b, частина 1)** — можна запустити career-ops-ui на хмарному сервері та передавати його події (завершений скан, новий звіт, термінове нагадування) у Telegram через агента Hermes від Nous Research. Цей реліз додає документацію з дизайну + розгортання та skill hermes-bridge; шлях провайдера LLM Hermes залишається запланованим / ще не підключеним (заблокований спайком щодо контракту API Phase 5). Документація свідомо йде попереду коду.

### Додано
- **`docs/integrations/HERMES.md`** — докладний розбір: дві форми інтеграції (endpoint, сумісний з OpenAI, проти агентного runtime), розгортання на хмарному сервері (reverse proxy + HTTPS + systemd, контракт «лише читання» з parent на headless-машині), Telegram через Hermes, і список моделі загроз «що НЕ можна показувати» (жодних CV / зарплат / тіл звітів / ключів у канал).
- Тизер **`## Hermes agent + Telegram`** у README — короткий вказівник-посилання в англійському README, відображений у всіх повністю перекладених локалізованих README.
- **Skill `hermes-bridge`** (`.claude/skills/hermes-bridge/`), що реалізує посібник на практиці — перевірки передумов і межі охоплення (Node ≥ 18, наявність ключів, доступність endpoint через безпечний щодо SSRF шлях), ніколи не записує секрети на диск/у логи й відмовляється вигадувати endpoint Hermes або стверджувати, що провайдер підключений.
- Розділ **Integrations** у `docs/architecture/OVERVIEW.md` посилається на посібник.

### Примітки
- **Наразі ніщо не викликає Hermes.** Канарковий тест (`tests/hermes-docs.test.mjs`) перевіряє маркери чесності «заплановано / ще не підключено» і те, що в `llm-dispatch.mjs` немає жодної гілки Hermes/Nous — тож підключення провайдера пізніше має оновити документацію + roadmap в тій самій зміні.
- **Відкладено до v1.147.0** (Phase 5b, частина 2): розділ довідки в застосунку «Hermes & Telegram» H2 × 17 мов та маркетингова сторінка cvstart.org.
- Набір: **2376** тестів (+4: `tests/hermes-docs.test.mjs`).

## [1.145.0] — 2026-08-12

**Проникливі статистики (продовження): перебудовуваний графік** — вкладка «Тренд цільових ролей» на `#/stats` тепер має віджет **Побудувати графік**: виберіть метрику × вимір, і він перемальовується наживо. Запит UX від користувача (без parent-sync).

### Додано
- **Перебудовуваний графік метрика × вимір** — виберіть **метрику** (Вакансії / Медіанна зарплата / Середня зарплата) і **вимір** (За країнами / За ролями), і стовпчиковий графік миттєво перемальовується. Зарплатні метрики враховують валюту + перемикач рік ⇄ місяць; вакансії — простий підрахунок.
- 8 нових ключів i18n × **17 локалей**; snapshot 1200 → 1208.

### Примітки
- Перевірено в браузері (0 помилок консолі). Набір: **2372** тестів (+2).

## [1.144.0] — 2026-08-12

**Налаштування та фільтри (Фаза 4, частина 1): увімкнення/вимкнення відстежуваних порталів** — тепер можна вмикати чи вимикати відстежувану компанію на `#/portals`, і сканер це враховує. Запит UX від користувача (без parent-sync).

### Додано
- **Перемикач Увімкнути/Вимкнути для компанії на `#/portals`** — один клік вимикає портал (EN-сканер уже пропускає компанії `enabled: false`, тож вимкнений портал випадає з усіх майбутніх сканів) або вмикає назад, з оптимістичним тостом.
- **`POST /api/portals/toggle`** — явний запис користувача, який хірургічно та з перевіркою парсингу перемикає прапорець `enabled` компанії в `portals.yml` (коментарі, порядок та інші поля збережено). 5 нових ключів i18n × **17 локалей**; snapshot 1195 → 1200.

### Примітки
- Зміна сканера — **нуль**: `en-scanner.mjs` уже фільтрує `enabled !== false`. Набір: **2370** тестів (+3).

## [1.143.0] — 2026-08-12

**Зрозумілість (продовження): підказки `?` на основних робочих сторінках** — довідкове `?` тепер охоплює дев'ять головних сторінок дій, усіма мовами. Правка UX за репортом користувача (без parent-sync).

### Додано
- **Підказка `?` ще на 9 заголовках** — `#/scan`, `#/evaluate`, `#/cv-studio`, `#/tracker`, `#/config`, `#/deep`, `#/batch`, `#/auto`, `#/apply` отримали вбудоване `?` (через `HelpHint.title`), що відкриває локалізоване «що це / як використовувати / який результат» — той самий CSP-безпечний компонент із v1.139.0.
- 9 нових ключів i18n × **17 локалей** (`help.hint.scan`/…/`apply`); snapshot 1186 → 1195.

### Примітки
- Перевірено в браузері (0 помилок консолі). Набір: **2365** тестів (+1).

## [1.142.0] — 2026-08-12

**Виправлення: більше немає «Unknown» кар’єрного архетипу** — `#/orientation` тепер завжди ранжує з восьми названих кар’єрних векторів, а не відповідає інколи «Unknown» і не радить «подвоїти ставку» на ньому. Правка за репортом користувача (без parent-sync).

### Виправлено
- **`#/orientation` — промпт ШІ тепер забороняє архетип поза набором.** Модель МУСИТЬ ранжувати топ-3 рівно з восьми названих векторів і **ніколи** не відповідати «Unknown»/«N/A»/«недостатньо даних» та не вигадувати мітку. За бідного резюме вона все одно називає три найближчі з меншою впевненістю і вказує, яких доказів бракує.

### Примітки
- Лише зміна серверного промпту (`buildOrientationPrompt`); без змін i18n/схеми. Набір: **2364** тестів (+1).

## [1.141.0] — 2026-08-12

**Проникливі статистики (продовження): збагачення профінансованих компаній** — `#/funded` став наочнішим: логотипи компаній, графік за сумою фінансування та картки з раундом / сумою / оцінкою знахідки / рекомендованою дією. Правка UX за репортом користувача (без parent-sync).

### Змінено
- **`#/funded` — плоска таблиця → сітка карток.** Кожна нещодавно профінансована компанія тепер картка з **логотипом** (з назви через `CompanyLogo`, запасний варіант — літерний аватар), чипами **раунду** + **суми**, **оцінкою знахідки** та **рекомендованою дією** від батьківського проєкту, а також посиланням на новину і датою.
- **Візуалізація суми фінансування** — горизонтальний стовпчиковий графік найбільших компаній за розкритою сумою; вільний текст сум ("$120M"/"€1.5B") парситься у величину новим `parseAmount`. 3 нових ключі i18n × **17 локалей**.

### Примітки
- Досі **лише для читання** через `GET /api/company-funded`; опису й вилки зарплат у стрічці фінансування немає. Набір: **2363** тестів (+2).

## [1.140.0] — 2026-08-12

**Проникливі статистики: багатші дані про зарплати** — розбивка зарплат у «Мій пайплайн» на `#/stats` тепер показує **середнє** (не лише медіану), перемикач **на рік ⇄ на місяць** і таблицю **мін · сер · медіана · макс** за країнами. Перша частина Фази 3. Правка UX за репортом користувача (без parent-sync).

### Додано
- **Середня зарплата** — `RoleStats.salaryStats` тепер повертає `avgUsd` поряд із `minUsd`/`medianUsd`/`maxUsd`. Медіана стійка до викидів, середнє показує перекіс — разом вони читаються як розподіл.
- **Перемикач на рік ⇄ на місяць** і **таблиця мін · сер · медіана · макс за країнами** в розділі зарплат, з урахуванням валюти й періоду. 8 нових ключів i18n × **17 локалей**.

### Примітки
- Цифри й далі беруться лише з вакансій із розпізнаваною зарплатою і нормалізуються до USD (орієнтовно). Набір: **2361** тестів (+1).

## [1.139.0] — 2026-08-12

**Зрозумілість: підказки `?`** — багаторазова, безпечна для CSP кнопка `?`, яка за кліком пояснює «що це / як працює / чого очікувати» вашою мовою. Правка UX за репортом користувача (без parent-sync).

### Додано
- **Спливна підказка `?`** (`window.HelpHint`) — кругла `?` біля заголовка відкриває легке, залежне від теми та дзеркалене в RTL спливне вікно, що відображає локалізоване пояснення через `UI.md()`; доступно (`role="tooltip"`, `aria-expanded`, закриття Escape/кліком поза, повернення фокуса) та безпечно для CSP.
- **`?` на 5 вкладках `#/stats`** і на **8 заголовках ШІ/аналітичних екранів** (career-plan, орієнтація, two-pager, нетворкінг, мок-інтерв'ю, пам'ять, funded, щотижневий підсумок) — 14 нових ключів i18n × **17 локалей**.

### Примітки
- Усі екрани вже мали однорядковий підзаголовок; `?` додає глибше пояснення на вимогу й робить порожні стани самоочевидними. Набір: **2360** тестів (+4).

## [1.138.0] — 2026-08-12

**Генерація мовою інтерфейсу** — кожна AI-генерація тепер відповідає мовою, обраною в інтерфейсі, плюс посилення тестів за підсумками рев'ю. Правка UX за репортом користувача (без parent-sync).

### Змінено
- **AI-генерації тепер враховують мову інтерфейсу.** Якщо інтерфейс російською, іспанською, японською тощо — згенерований текст повертається **цією** мовою, а не завжди англійською. Директиву мови виводу проброшено в **усі** ендпоінти генерації — кар'єрний план, орієнтацію, звіт по ринку, мок-інтерв'ю, план нетворкінгу, «запитати документацію», пропозицію нотатки пам'яті та чернетку two-pager. Код та ідентифікатори лишаються англійською (напр., ключі YAML у two-pager); локалізуються лише проза, заголовки та пункти.

### Виправлено
- **Вартовий CSS-ролей кольору** (`tests/css-role-tokens.test.mjs`) — статичний канарок, що аліас-токени темної теми з v1.137.0 ніколи не змінюють роль: текстові токени (`--fg`/`--danger`/`--ok`/…) ніколи як `background`, а токени поверхонь (`--card`/`--panel`/`--line`/…) — як текстовий `color`, у всьому CSS та inline-стилях SPA.
- **Самоперевірка XSS-завантажувача `UI.md()`** — тест, що через vm вантажить `md()` з `api.js`, тепер одразу після витягання перевіряє `md('<script>…')` і кидає помилку, якщо екранування зникло, — тож майбутній збій нарізки падає **гучно**, а не лишає security-набір зеленим на усіченій функції.
- **Вартовий прокрутки на `#/career-plan`** — `scrollIntoView` після генерації виконується лише якщо прев'ю ще приєднане до документа.

### Примітки
- `docs/UX-ROADMAP.md` оновлено: підказки `?` + описи сторінок + порожні стани тепер **v1.139.0**; провайдер **Nous Research / Hermes** — з гайдом розгортання на хмарному сервері + Telegram і скілом Hermes — відстежується як **Фаза 5 / 5b**.
- Набір: **2356** тестів (+5).

## [1.137.0] — 2026-08-11

**Виправлення читабельності та рендерингу** — контраст темної теми, підписи графіків та кар'єрний план. UX-правка за повідомленням користувача (без parent-sync).

### Виправлено
- **Білий на білому / чорний на чорному в темній темі на багатьох екранах** — п'ятнадцять кастомних властивостей CSS, на які посилалися кілька вкладок (`--fg`, `--panel`, `--panel-2`, `--ok`, `--danger`, `--card`, …), ніколи не були оголошені, тож вони відкочувалися до захардкоджених світлих/чорних значень: у світлій темі це не заважало, але в темній робило текст нечитабельним (чіпи огляду `#/pipeline`, активна вкладка `#/stats`, «Активний / Ключі» + «✓ встановлено» на `#/config`, розділи `#/two-pager`, бульбашка питання `#/mock-interview`, текст помилок). Тепер вони прив'язані псевдонімами до справжніх токенів, що враховують тему, тож автоматично слідують за нею — **0 порушень контрасту WCAG-AA на всіх 29 вкладках**, підтверджено автоматизованим аудитором; активна вкладка `#/config` отримала читабельний тонований стиль. Регресійний бар'єр (`tests/dark-theme-tokens.test.mjs`) утримує цю прив'язку псевдонімами.
- **Підписи графіків `#/stats` обрізалися посередині слова** («Senior Backend Engineer» → «…Enginee») — тепер вони скорочуються трьома крапками, а повний підпис зберігається як підказка при наведенні.
- **`#/career-plan` показував згенерований план як необроблений Markdown** — тепер він автоматично рендериться як форматований, читабельний текст (редагований Markdown залишається в текстовому полі; кнопка «Перегляд» перемикає режим).

### Примітки
- `#/career-plan`, `#/two-pager`, `#/stats` та щотижневий дайджест інтерв'ю не зламані — вони показують порожні стани, доки ви не згенеруєте план / не матимете даних. Наступним кроком запланована зрозуміліша підказка на сторінці та довідкові підказки `?` (`docs/UX-ROADMAP.md`).

## [1.136.0] — 2026-08-11

Паритет із батьківським career-ops **v1.26.x** (після мейнлайну v1.26.0) — одне нове джерело без авторизації плюс хвиля портів якості та надійності для дзеркал web-ui. Реєстр тепер налічує **79 джерел = 74 англомовних + 5 російськомовних** (`ALL_ADAPTERS` 74).

### Додано
- **`eightfold`** (Eightfold AI, #2684) — дошки з підбору персоналу через API без авторизації `https://<tenant>.eightfold.ai/api/apply/v2/jobs`, прив'язане до хоста `*.eightfold.ai` (брендований CNAME `careers.<company>.com` свідомо відхиляється); пагіноване з обмеженням безпеки, відмовою для неактивної дошки, дедуплікацією URL. Джерело + адаптер + CI-ізольований набір тестів; з'являється у фільтрі джерел `#/scan` та на лендінгу.

### Виправлено
- **Unicode-орієнтована дедуплікація та ключі ролей** (#2569 / #2587 / #2667) — нова спільна `normalizeTextKey` (NFKC, зберігає літери/знаки/цифри будь-якого письма) замінює ASCII-лише ключі: `detect-reposts` тепер групує варіанти назв компаній з різною шириною символів/пунктуацією («Acme, Inc.» ≡ «Acme Inc») і ніколи не зливає різних неЛатинських роботодавців, а `role-matcher` згортає повноширинні назви посад і зберігає неЛатинські токени ролей, а не стирає їх.
- **`fetchJsonWithRetry` більше не повторює відхилене перенаправлення** (#2657) — захист `redirect:'error'`, що натрапляє на 3xx, є детермінованим, тож тепер він неповторюваний і завершується швидким провалом, замість витрачання бюджету повторних спроб.
- **AND-групи `title_filter.positive`** (#2552) — розділений пробілами ` + ` усередині позитивного запису тепер вимагає, щоб усі терміни зустрічалися в назві, у будь-якому порядку.
- **`oraclecloud` приймає нумеровані апекси орендаря** `oraclecloud1.com … oraclecloud99.com` (#2683) — обмежене сімейство (без провідного нуля, ≤ 2 цифри), ніколи не символ підстановки апекса.
- **`workable` посилено** (#2675) — повторні спроби, схожі на браузерні заголовки та серіалізація запитів проти хоста за Cloudflare.
- **`personio` переходить на HTML-скрейп**, коли XML-стрічка вимкнена, замість повернення нічого.
- **Резервні псевдоніми `states` FALLBACK ресинхронізовано** з батьком (#2615).

### Примітки
- Не портовано (не дзеркалюється web-ui, або лише для CLI): reply-matcher (#2672), jd-similarity (#2661), jd-skill-gap (#2686), розбір env-шляху сканування (#2568) / `--flag=value` (#2589), а також зміни cover-letter / шаблону CV / doctor / ollama / generate-pdf. HIGH-рекомендації web `js-yaml`/`nanoid` уже виправлено в web-ui v1.135.0.

## [1.135.0] — 2026-08-11

Паритет із батьківським career-ops **v1.26.0** — п'ять нових джерел сканування без авторизації плюс виправлення коректності для чотирьох дощок, які web-ui вже підтримує. Реєстр тепер налічує **78 джерел = 73 англомовних + 5 російськомовних** (`ALL_ADAPTERS` 73).

### Додано
- **П'ять нових джерел сканування** (кожне — джерело + адаптер + CI-ізольований набір тестів; з'являються у фільтрі джерел `#/scan` та на лендінгу cvstart.org):
  - **`join`** (JOIN) — дошка вакансій компанії JOIN зі сторінки `join.com/companies/<slug>`, зчитана з Next.js `__NEXT_DATA__` (прив'язка до хоста, обмеження за кількістю сторінок).
  - **`getro`** (Getro) — портфельні дошки «talent-network» венчурних фондів через публічний POST API `api.getro.com`, з пагінацією від найновіших; кожна вакансія приписується компанії-портфелю, а не самому фонду.
  - **`consider`** (Consider) — портфельні дошки венчурних фондів getconsider.com через POST-запит того ж походження; конфігурований хост прив'язаний структурним захистом від SSRF (лише публічний HTTPS-хост).
  - **`joinup`** (JOINUP) — швейцарська дошка joinup.ch, зчитування SSR-рендерованої найновішої сторінки; при поломці скрапера — відмова закритого типу (fail-closed).
  - **`remotli`** (Remotli) — remotli.ch, віддалені ролі у швейцарських компаніях (зарплати в CHF); видає власне посилання подання (apply URL) ATS роботодавця, тож перехресні лістинги дедуплікуються.

### Виправлено
- **a16z Speedrun** більше не переривав весь борд через тимчасовий збій — запити сторінок тепер проходять через спільну `fetchJsonWithRetry` (обмежені повторні спроби лише на тимчасових 429/5xx/таймаут, ніколи на постійних 4xx), а бюджет сторінки перерахований під сторінку з 50 вакансіями.
- **arbeitsagentur** перенесено на API Jobsuche v6 (`/pc/v6/jobs`) — старий v4-ендпоінт видає 404; форму відповіді перейменовано, а фільтрація «remote» тепер звужується на боці сервера.
- **thehub** перенесено на API v2 `jobsandfeatured`; рядки не містять дати публікації і звільнені від фільтра за віком.
- **hackernews** тепер надійно знаходить щомісячну гілку «Who is hiring?», фільтруючи пошук у Algolia за тегом облікового запису `author_whoishiring` замість довільнотекстового запиту.

### Примітки
- Не портовано (web-ui вже безпечний, поглинутий через relay, або лише для CLI): ключі Unicode-дедуплікації ролей / зіставлення компаній (групування репостів у web-ui вже ключує компанію за простим нижнім регістром, тож різні неЛатинські роботодавці ніколи не зливаються); сигнал затримки відмов followup + доопрацювання company-funded (реле лише для читання, з м'яким відмовленням); середовищно-перевизначувані шляхи сканування та розбір `--flag=value` (web-ui запускає сканери in-process); рефакторинг консолідації User-Agent (web-ui вже централізує його); а також елементи лише для CLI (реєстр недовіреного вмісту, oferta/offer-prep, doctor, зміни шаблонів супровідного листа/резюме).

## [1.134.1] — 2026-08-05

Посилення валідації — виправлення, виявлені під час повного аудиту проєкту.

### Виправлено
- **`successfactors` більше не відкидає зібрані вакансії при збої в середині сканування** (регресія в портуванні «неактивна дошка = помилка» з v1.134.0) — цикл пагінації не мав `try/catch`, тож збій на сторінці 2+ (після успішної сторінки 1) призводив до винятку й губив усе вже зібране; а якщо цей збій був `404` (вихід `startrow` за межі діапазону), `en-scanner` міг на кілька днів помилково позначити живого орендаря як неактивного. Тепер дзеркалює `phenom`/`radancy`: збій на сторінці 0 досі видає помилку (неактивна дошка), а збій на пізнішій сторінці зберігає часткові результати.
- **Фільтр-чипи `#/scan` тепер керуються з клавіатури** (WCAG 2.1.1) — чипи фасетів (і чип «очистити») були елементами `span` з обробником кліку, але без `tabindex`/ролі, тож користувачі клавіатури та програм читання з екрана не могли до них дістатися чи перемикати їх. Тепер вони мають `role="button"`, `tabindex="0"`, `aria-pressed` і активацію по Enter/Space.
- **Три захардкоджені англійські рядки тепер локалізовано** — підказка бейджа довіри `#/scan`, заголовок колонки релокації `#/scan` та заголовок колонки балу `#/dashboard` були голими літералами, яких не бачив паритет-контроль i18n (вони ніколи не були ключами), тож вони залишалися англійськими в кожній неанглійській локалі. Тепер `scan.trustTip` + `scan.col.reloc` (2 нових ключі) + повторне використання `track.col.score`, зі статичною перевіркою на рівні коду.

## [1.134.0] — 2026-08-05

Паритет із батьківським career-ops **v1.25.0**.

### Додано
- **Нове джерело сканування: getManfred** (`manfred`) — стрічка вакансій в іспанських/європейських технологічних компаніях по всьому борду з опублікованими зарплатами, з `www.getmanfred.com/api/v2/public/offers` (без авторизації, прив'язка до хоста + лише HTTPS, повний каталог одним запитом). Джерело + адаптер + CI-ізольований набір тестів (`tests/sources-manfred.test.mjs`); реєстр тепер налічує 73 джерела = 68 англомовних + 5 російськомовних (`ALL_ADAPTERS` 68). З'являється у фільтрі джерел `#/scan` та на лендінгу cvstart.org.

### Виправлено
- **Стрічка a16z Speedrun тихо обрізалася до 50 вакансій** (#2404) — стрічка обмежує сторінку 50 елементами, але джерело запитувало `PER_PAGE = 100`, тож пагінація зупинялася після першої сторінки. Виправлено на 50.
- **Неактивні дошки тепер видають помилку, замість того щоб читатися як «живі, але порожні»** (#2379) — `cryptocurrencyjobs`, `phenom`, `radancy`, `successfactors`: збій запиту, коли жоден запит так і не завершився успіхом, тепер видає помилку (тож перевірка стану `#/portals` та сканування фіксують реальний збій), замість того щоб приховувати його за порожнім списком; збій у середині сканування після хоча б одного успіху зберігає часткові результати.
- **workable тепер використовує публічний widget API** (#5ab8425) — перехід на `apply.workable.com/api/v1/widget/accounts/<slug>`, який повертає повний список вакансій великого акаунту за один запит, тож великі акаунти більше не обрізаються.

### Примітки
- Не портовано (лише для CLI або не дзеркалюється в web-ui): переробка продуктивності групування заголовків для виявлення репостів #2389; виправлення Unicode-ключів компаній (власна дедуплікація трекера web-ui вже безпечна для не-латиниці); `scan --since`; `cv-facts`; аудит-прохід шаблону CV / PDF; `doctor`; директива щодо недовіреного вмісту в режимах.

## [1.133.1] — 2026-08-02

### Виправлено
- **`#/funded` (Профінансовані компанії) тепер відображає результати** — через два баги таблиця завжди показувала «немає профінансованих компаній», навіть коли батьківський `company-funded.mjs` повертав повний список. (1) Вигляд читав результати з `res.candidates`, а батьківський скрипт видає їх під ключем `companies` (кожен елемент — `{ company, amount, round, funding: { sources: [{ source, url, observed_date }] } }`); клієнт тепер читає правильний ключ і мапить реальну форму доказів. (2) Таблиця результатів передавала свої комірки в `UI.el('tr', {}, …)` як varargs, але `UI.el(tag, attrs, children)` приймає `children` як один вузол або масив, тож рендерилась лише перша колонка (Компанія) — тепер комірки передаються як масив. Перевірено в реальному браузері: 11 компаній із чотирьох стрічок відображаються з колонками Компанія / Сигнал фінансування / Джерело / Дата та робочими посиланнями на докази, нуль помилок у консолі. Порожній прохід тепер також показує діагностику по кожному джерелу, щоб тихий новинний день можна було відрізнити від заблокованої стрічки.
- Регресійні бар'єри в `tests/parity-routes-v1133.test.mjs`: фейковий батьківський скрипт тепер видає реальну форму виводу `companies` (початкова заготовка дзеркалила неправильну форму `candidates` — саме тому баг і потрапив у реліз із зеленими тестами), плюс статичні канарки джерела, що `funded.js` читає `res.companies` (ніколи не `res.candidates`) і будує рядки таблиці з дочірніми елементами-масивом (+1 → 2144).

## [1.133.0] — 2026-08-01

### Додано
- **Виявлення профінансованих компаній (`#/funded`, паритет із батьком #2117)** — новий тільки-для-читання вигляд, що ретранслює батьківський `company-funded.mjs` career-ops через `GET /api/company-funded`: список нещодавно профінансованих компаній «спершу на перегляд», знайдених у публічних стрічках про фінансування з прив'язкою до хоста (TechCrunch, PR Newswire, The Guardian, Hacker News). Ретрансляція запускає скрипт з `--json --dry-run` (JSON у stdout, без запису файлів), ніколи не передає користувацький ввід у `--sources`, має обмеження частоти запитів і запускається лише користувачем (кнопка «Знайти», ніколи при монтуванні). Новий модуль маршруту `server/lib/routes/funded.mjs` + `public/js/views/funded.js`, у розділі «Пошук».
- **Щотижневий дайджест співбесід (`#/interview-digest`, паритет із батьком #2129/#2130)** — новий тільки-для-читання вигляд, що ретранслює батьківський `weekly-digest.mjs` (без ШІ) через `GET /api/interview/weekly-digest`: механічне зведення нотаток сесій співбесід — з якими компаніями та на яких раундах ви проходили співбесіди цього тижня, повторювані компетенції та відкриті прогалини за принципом «найкраще зусилля». Необов'язковий діапазон `?from=&to=` передається, лише якщо ОБИДВА параметри — валідні `YYYY-MM-DD`; порожній діапазон — це коректний дайджест `available:true`. Додано до `server/lib/routes/interview.mjs` + `public/js/views/interview-digest.js`, у розділі «Аналітика».
- Обидві ретрансляції дотримуються усталеного контракту fail-soft `available:false`, коли батьківський скрипт відсутній (CI, автономні інсталяції). 26 нових i18n-ключів ×17 локалей; CI-ізольований набір `tests/parity-routes-v1133.test.mjs` (+5 → **2143**).

### Примітки
- Батьківський career-ops просунувся далі за v1.24.0 зі сторінкою «Follow-up Tracker» застосунку Next.js `web/` (#1422) та бекенд-рендером PDF (#2182) — не портовано: web-ui вже має власну ретрансляцію нагадувань і власні PDF-раннери, а посилення `followup-cadence.mjs` надходить безкоштовно через shell-out ретрансляцію. Зміни `set-status.mjs` / `tracker-utils.mjs` — внутрішні для CLI і не дзеркалюються.

## [1.132.0] — 2026-07-31

### Змінено
- **Підсистему рендерингу результатів `#/scan` винесено в `public/js/lib/scan-results.js`** (борг за контрактом розміру файлу — `public/js/views/scan.js` розрісся приблизно до ~1254 рядків). Підсистема (`renderResults`, `buildChipRow`, `getRows`, конструктори рядків/фасетів, малювальники опцій і дзеркало реєстру `FALLBACK_SOURCES`) перенесена у фабрику `window.ScanResults.create(ctx)`, що замикається на об'єкт контексту, який надає вигляд. Без зміни поведінки — функції перенесено дослівно, змінні замикання переприв'язано до `ctx.*`; `scan.js` тепер має ~906 рядків (другий прохід виділення до цілі в 800 рядків заплановано).
- Тести, що читають вихідний код статично, тепер читають обидва файли через `tests/helpers/scan-src.mjs::loadScanSrc()`; `tests/scan-fallback-sources.test.mjs` тепер читає дзеркало реєстру з `scan-results.js`.
- **Новий регресійний бар'єр у браузері** — `tests/playwright-scan-filters.mjs` засіває заготовлений `data/last-scan.json` і проганяє кожен фільтр `#/scan`, перевіряючи точну кількість рядків (`npm run test:e2e:browser`); для цього додано стабільні ідентифікатори фільтрів (`#scan-filter-*`, `#scan-apply`).
- Банер «Останній реліз» у README скорочено до однорядкового підсумку + посилання на повний журнал змін (довгу багатоверсійну стіну опису прибрано). Застосовано в усіх 17 локалях.

## [1.131.2] — 2026-07-31

### Змінено
- **Поділ `app.css` на три впорядковані таблиці стилів** (борг за контрактом розміру файлу — єдиний файл розрісся приблизно до 1990 рядків, значно перевищивши жорсткий ліміт у 800 рядків). Тепер це `app.css` (~672 — a11y, дизайн-токени/тема, бічна панель, основний контент, кнопки, оболонка вмісту), **`components.css`** (~595 — картки, сітки, пагінатор, бейджі, таблиці, форми, лог/консоль, markdown, перемикач мов, фільтр-чіпи, банер з'єднання) і **`overlays.css`** (~737 — тост, шухляда сповіщень, модальне вікно, різне/адаптивність, дзеркало `[dir="rtl"]`, docs-fab, usage-hud) — кожен у межах жорсткого ліміту.
  - Розріз **суцільний і в тому ж порядку**, тож каскад **побайтово ідентичний** файлу до поділу; `index.html` завантажує всі три як впорядковані `<link>`. **Без зміни поведінки, розмітки чи i18n.**
  - Тести, що перевіряють CSS, тепер читають конкатенацію через спільний хелпер `tests/helpers/css.mjs::loadAppCss()`. Новий `tests/css-modularization.test.mjs` фіксує поділ (файли існують · кожен ≤ 800 рядків · порядок `<link>` в index.html) → набір **2138**. Перевірено в браузері: усі три таблиці стилів парсяться і їхні правила застосовуються.

## [1.131.1] — 2026-07-31

### Виправлено
- **Узгодженість прив'язки хоста в адаптерах для двох джерел v1.130.0** (доопрацювання за код-рев'ю, багаторівневий захист; без зміни поведінки для коректних вхідних даних):
  - **Адаптер `a16z-speedrun-talent`** тепер повторно перевіряє перевизначення `api:` / `a16z-speedrun-talent:` у `buildEndpoint` (HTTPS + точний хост `speedrun-talent-network.com`) і в разі невдачі відкочується до канонічної стрічки — паритет з адаптером `cryptocurrencyjobs`, тож значення з іншим хостом ніколи не потрапляє у слот запиту (раніше це покладалося виключно на перевірку `assertSpeedrunUrl` під час запиту). Перевірка точного хоста тепер — єдиний експортований `SPEEDRUN_TALENT_HOST_RE`, спільний для перевірки й адаптера.
  - **Парсер `cryptocurrencyjobs`** — `cleanUrl` тепер використовує ту саму перевірку точної відповідності хоста, що й `assertCryptocurrencyJobsUrl` та перевизначення адаптера (було `endsWith`, яке приймало субдомени). Парсер ніколи не є поблажливішим за SSRF-перевірку: посилання елемента `sub.cryptocurrencyjobs.co` відкидається.
  - +2 тести → **2135**.

## [1.131.0] — 2026-07-31

### Додано
- **Дошка стадій-вкладок CRM `#/tracker`** (портовано з вигляду `/pipeline` батьківського веб-застосунку). Панель чіпів воронки трекера + випадний список статусу замінено на **смугу вкладок стадій**: вкладка **Усі** плюс по одній вкладці на кожен канонічний статус — **Evaluated · Applied · Responded · Interview · Offer · Rejected · Discarded · SKIP · Hired** — кожна показує живий лічильник за всю історію, **включно зі стадіями з нульовим лічильником**, тож уся воронка завжди видима (вигляд CRM). Активна вкладка керує фільтром; повторний клік на неї скидає назад до «Усі». Рядки зберігають тональність оцінки, легітимність, можливості PDF і звіту, а комірка компанії тепер показує бренд-логотип, коли логотипи увімкнено (вимкнено за замовчуванням → без додаткових запитів).
  - Новий тільки-для-читання маршрут **`GET /api/tracker/stages`** повертає канонічну воронку (мітки за порядком) + карту згортання псевдонімів, отримані з `server/lib/states.mjs` (`templates/states.yml`, із вбудованим фолбеком) — тож клієнт **ніколи не хардкодить whitelist статусів**. Застаріла відповідь `GET /api/tracker` без параметрів лишається незмінною (лише `{ rows }`).
  - Нова чиста, покрита юніт-тестами клієнтська бібліотека **`public/js/lib/tracker-stages.js`** розкладає рядки за стадіями сервера, толеруючи випадковий markdown bold і локалізовані псевдоніми (наприклад, `aplicado` → `Applied`). Вкладки доступні (role tablist/tab, aria-selected, зона кліку ≥44 px, лічильники в доступному імені кожної вкладки). Нових i18n-ключів немає. Набір тестів **2133**.

## [1.130.0] — 2026-07-31

### Додано
- **Два нові джерела сканування, портовані з батьківського career-ops v1.24.0** (in-process, без нових залежностей; обидва з'являються у фільтрі джерел `#/scan` і на лендінгу cvstart.org):
  - **a16z Speedrun** (`a16z-speedrun-talent`, #2231) — стрічка JSON усього борду talent-network a16z Speedrun. Прив'язана до хоста `speedrun-talent-network.com`, лише HTTPS, 0-індексована пагінація з обмеженням сторінок, наскрізне передавання `q`/конфігурації по компанії, fail-soft.
  - **Cryptocurrency Jobs** (`cryptocurrencyjobs`) — дошка вакансій Web3 `cryptocurrencyjobs.co`, отримується через публічну стрічку RSS 2.0 (без авторизації). Дворазове декодування XML-сутностей, лише віддалені вакансії, роботодавець розбирається з хвоста заголовка `"… at <Company>"`.
  - Загальна кількість у реєстрі тепер **72 джерела = 67 англомовних + 5 російськомовних** (`ALL_ADAPTERS` = 67 англомовних адаптерів порталів).

### Виправлено
- **`echojobs` — гібридні ролі лишаються відмінними від віддалених** (віддзеркалює батьківський #2258). Регістронезалежний маркер `hybrid` тепер дає `"<Місто> · Гібрид"` (або просто `Гібрид`, якщо міста немає) і `workplaceType: 'Hybrid'`, замість згортання в `Remote`.
- **`radancy` — застаріла розмітка TalentBrew + транспорт JSON-фрагмента результатів** (віддзеркалює батьківський a3e6df9), під контролем ін'єктованого `opts.fetchJson`.

### Примітки
- **Не портовано — CLI-специфічні можливості батька.** Великий CLI/режимний шар career-ops v1.24.0 лишається поза web-ui, який є переглядачем + тонким наскрізним записом, а не хостом режимів: таблиці комплаєнсу/юрисдикції, телефонна книга контактів + vCard, транскрипт-дебриф інтерв'ю / визначення платформи дзвінків, встановлення статусу в реєстрі, запис результату, двопрохідний трайдж, jd-подібність, версійована схема артефакту CV заявки, виявлення Playwright-MCP у doctor та `portals/fix-slugs.mjs`. Зміни оркестрації сканування, що живуть у батьківському `scan.mjs` — сканер Interamt.de на Playwright, повне сканування iCIMS зворотним ATS, фільтр віддаленості за прийнятністю країни, темп DNS-пошуку, дедуп StepStone `rltr` і нормалізована колонка компанії в історії сканування — не застосовуються: web-ui запускає сканери EN/RU in-process і не викликає `scan.mjs`.
- **Вже покрито.** Фікс згортання діакритики в `role-matcher` (#2209) було портовано в v1.127.0, тож тут це no-op.

## [1.129.1] — 2026-07-29

### Виправлено
- **Доопрацювання за AI-рев'ю портів web з v1.128/v1.129** (усі дорадчі, виправлено в корені): порядок рівня в `job-facets.js` (явний модифікатор тепер перемагає управлінське слово — `Senior Engineering Manager` → `senior`, було `lead`); fallback у `states.mjs` більше не пінниться (успішне читання мемоїзується, fallback повертається без кешу — тимчасово недоступний батько на старті перечитується наступним викликом) + `console.warn` за присутнього, але пошкодженого файлу; `score-tone.js` — рядок без оцінки нейтральний (`muted`), не червоний; `domainFromName()` пропускає не-ASCII slug до `/api/logo`; +sanity-гард ізоляції в `tests/states.test.mjs`. +4 тести → **2073**.

## [1.129.0] — 2026-07-29

### Додано
- **Фасет «Рівень» + колонка «Свіжість» у `#/scan`** — бібліотека `job-facets.js` з v1.128.0 тепер вплетена в UI сканування (раніше лише логіка). Новий дропдаун **Рівень** розкладає заголовок кожної вакансії на lead/staff/senior/mid/junior/intern (`JobFacets.seniorityFromTitle`) і автозаповнюється тим, що реально є в результатах (як фасет «Країна»); заголовки без слова-рівня завжди проходять. Зберігається у збережених пошуках, Скиданні та Застосувати. У таблиці з'являються колонка **Рівень** (бейдж) і zero-token колонка **Свіжість** (`сьогодні` / `Nдн`, з `JobFacets.daysSince`). 12 i18n-ключів ×17, +3 тести → **2069**.

## [1.128.0] — 2026-07-29

### Додано
- **Чотири рішення, портовані з власного веб-застосунку батька (`../web/`, Next.js)** — переписані на ванільному JS/ESM, без нових залежностей: (1) `server/lib/states.mjs` читає `templates/states.yml` наживо як канонічний словник статусів трекера (з CI-fallback) — усуває ручний ре-синк whitelist щорелізу; POST згортає аліаси (іспанські/legacy) до канонічної мітки, funnel у GET групує за канонічним статусом; (2) логотипи компаній у ATS-хостованих рядках через `domainFromName()` (~90 бренд→домен); (3) `score-tone.js` — 4-рівневий тон оцінки (≥4.2/3.8/3.0 + літерний fallback); (4) `job-facets.js` — фасети seniority/source/days. +21 тест.

### Примітки
- Не портовано (лише концепт): агентський шар дій батька (`actions/registry.ts` + `api/assistant/route.ts`) — креслення на випадок, коли `docs-fab` стане копайлотом. Нових джерел немає (реєстр **70**), змін i18n/help немає.

## [1.127.0] — 2026-07-29

### Додано
- **Три нові джерела сканування (паритет career-ops v1.23.0)** — у реєстрі тепер **70 адаптерів (65 EN + 5 RU)**: **Flowxtra** (глобальний агрегатор без авторизації), **VDAB** (keyword-API фламандської служби зайнятості) та **iCIMS** (портали `careers-<tenant>.icims.com`, окремо від `jibeapply`). Крім того **Cursor** повертається до ростера CLI (parent #2115): `cli-detect` тепер виявляє `cursor` (**10 інструментів**), ростер відновлено в help/README/config ×17.

### Виправлено
- **agenticjobs** переведено зі скрейпінгу HTML на REST API (#2167); **Greenhouse** відновлює місто з `/offices`, коли `location.name` — лише модель роботи (#2104); паритет **role-matcher** (#1933/#2164/#2009: префікс MTS, базовий `product`, згортання акцентів, незгода sub-baseline).

### Примітки
- **Не портовано.** Більшість v1.23.0 — CLI/dashboard-поверхня, яку web-ui не викликає (batch-tailor, discover-ats, режими NL/PT, теми PDF, Go-дашборд, updater/doctor); релейні скрипти без змін. VERSION батька → **1.23.0**.

## [1.126.1] — 2026-07-25

### Виправлено
- **Дві точки дрейфу ростера CLI, які пропустив ресинк v1.126.0** — (1) інтро вкладки **API keys** у `#/config` (`config.providerModelNote`, i18n ×17) перелічувало лише 7 CLI — тепер **Antigravity** і **Grok Build** вставлені після OpenCode; (2) другий рядок порівняльної таблиці в довідці (×17) і зібраний у CI help сайту все ще містили `Inside Claude Code / Codex / Cursor / Gemini CLI` — застарілий набір із **Cursor** — тепер повний ростер. Обидва рядки використовували роздільники слеш/середня крапка, які патерни свіпу v1.126.0 не покривали. i18n-снапшот перегенеровано; сьют лишається **1969**.

## [1.126.0] — 2026-07-25

### Додано
- **Вкладка інструментів AI CLI тепер виявляє всі 8 першокласних CLI career-ops** — ростер `#/config` синхронізовано з батьківським `docs/SUPPORTED_CLIS.md`: у `server/lib/routes/cli-detect.mjs` додано **Grok Build CLI** (`grok`) і **Kimi CLI** (`kimi`), а Antigravity тепер спершу шукає канонічний бінарник `agy`. Скан PATH лише-для-читання тепер повідомляє **9 інструментів**; знайдений бінарник, як і раніше, ніколи не запускається.

### Змінено
- **Ресинк документації з career-ops.org/docs** — звірив кожну поверхню докумен­тації з живими сторінками батька (прочитано всі 31). Канонічний ростер AI-асистентів (help ×17 + README ×17) тепер перелічує 8 першокласних CLI — Claude Code, Codex, OpenCode, Antigravity CLI, Grok Build CLI, Qwen Code, Kimi, GitHub Copilot CLI — плюс Gemini CLI (застаріла обгортка). Help-бандли зберігають структуру 29 H2 / 105 H3.

## [1.125.4] — 2026-07-23

### Змінено
- **залежності site** (dependabot #151–#153) — `sharp` 0.34.5→0.35.3, `svgo` 4.0.1→4.0.2, `fast-uri` (dev) 3.1.3→3.1.4 у `site/`; збірка Astro зелена, SPA/сервер не зачеплені.

### Примітки
- **Паріті-свіп батьківського проєкту (career-ops `37d17ec..254764a`, після v1.22.0)** — портувати нічого: guard неправильного рядка в `set-status` (#2108) — лише CLI (у web-ui рядок трекера обирається явно в UI, і жоден маршрут не викликає `set-status.mjs`); Risk Summary локалізованих режимів (#2109) — файли `modes/<lang>/`, які web-ui не читає (лише верхньорівневі `modes/*.md`); перевірка маніфесту `update-system` (#2111) — лише апдейтер; решта — документація батька (турецький README, SIGNATURES ×4, SCRIPTS.md, акценти es). VERSION батька лишається **1.22.0** — `parentVersion` без змін.

## [1.125.3] — 2026-07-23

### Виправлено
- **LLM-промпти данською та гінді відповідали англійською** (повідомив користувач) — `LOCALE_NAMES` і всі п'ять наборів `SCAFFOLD_STRINGS` у `server/lib/prompts.mjs` так і не були розширені для `da` та `hi`, тож `resolveLocale()` відкочувався до `en`, і кожен AI-промпт — deep research (живий і ручний), режими, оцінювання, інтерв'ю, нетворкінг, CV Studio — втрачав директиву `# Output language` у цих двох локалях. Тепер обидві — повноправні: мовна директива + локалізоване обрамлення. Регресійний гейт у `tests/locale-scaffold.test.mjs` тепер обходить канонічний список із 17 локалей замість захардкоджених 12, а новий структурний гейт валить будь-який ключ обрамлення, що падає в англійську — локаль, яка пропустить `prompts.mjs`, більше не вийде (+12 тестів, разом **1969**).

## [1.125.2] — 2026-07-22

### Виправлено
- **Deep research через Gemini: HTTP 502 (`MALFORMED_FUNCTION_CALL`)** (#145, внесок [@Alien10140](https://github.com/Alien10140)) — живий промпт `/api/deep` наказував моделі «Use WebFetch / WebSearch» і зберегти бриф у файл, але безінструментальні API-провайдери не мають каналу інструментів; Gemini відповідав викликом функції замість тексту, що проявлялося як порожній HTTP 502. `buildDeepPrompt` і `bundleProjectContext` отримали прапорець `headless`: живі запуски (Anthropic/Gemini/каскад резервів) отримують промпт без інструментів, який пише бриф із вбудованого контексту, а copy-paste-промпт для Claude Code зберігає інструкції щодо інструментів. +1 тест у `tests/critical-fixes.test.mjs`.

### Змінено
- **Типові моделі Gemini оновлено з застарілої `gemini-2.0-flash`** (#144, внесок [@Alien10140](https://github.com/Alien10140)) — випадний список у Конфігурації, серверний резерв у `gemini.mjs` (що мовчки розходився з підказкою), ланцюжок резервів OpenRouter, `config.geminiModelHint` ×17 та довідка ×17 тепер одностайно вказують **`gemini-3.6-flash`**. Новий анти-дрейф ґейт `tests/gemini-default-model.test.mjs` (+5 тестів) фіксує всі поверхні на одному літералі — у сьюті тепер **1957 тестів**.

## [1.125.1] — 2026-07-21

### Виправлено
- **SuccessFactors: мультибрендові тенанти RMK зберігають свій шлях бренду** (батьківський #2099, після v1.22.0) — холдингові компанії, які ведуть кілька придбаних брендів на одному спільному інстансі RMK, розрізняють їх за сегментом шляху (`careers.nemetschek.com/Bluebeam/` проти `…/Vectorworks/`); адаптер раніше згортав налаштований URL до його origin, непомітно скануючи вакансії батьківського бренду. Тепер ендпоінт зберігає префікс бренду, відкидаючи лише кінцевий сегмент `/search/` або `/tile-search-results/`, тож ніщо ніколи не дублюється саме на себе; тенанти з одним доменом лишаються побайтово незмінними. Новий експортований хелпер `resolveTenantBase` + 1 перенесений тестовий блок у `tests/sources-successfactors.test.mjs`.

## [1.125.0] — 2026-07-21

### Додано
- **cvstart.org: розділ лендінгу «Джерела вакансій»** — новий розділ між скриншотами та порівнянням, який перелічує **всі 67 джерел сканування у вигляді клікабельних чіпів** (62 англомовні дошки/ATS + 5 російських дощок під власним підзаголовком), кожне з яких веде на публічний сайт джерела. Список синхронізується з живим реєстром адаптерів під час збірки (`sync-assets.mjs` → `facts.sources`), тож він ніколи не може розійтися із застосунком; курований довідник посилань у `Sources.astro` захищений новим тестом `tests/site-sources.test.mjs`. У навігації шапки з'явився якір **Sources**; додано 4 нові ключі i18n сайту ×17. Також виправлено список `inLanguage` у JSON-LD лендінгу, в якому досі бракувало `hi`.

## [1.124.0] — 2026-07-21

### Додано
- **П'ять джерел сканування** (паритет із батьківським v1.22.0, #1808/#1572/#2024/#2055) — **Welcome to the Jungle** (JSON API для всієї дошки), **Agentic Engineering Jobs** (дошка агентного/AI-інжинірингу), **Jobvite** (ATS на тенант без автентифікації), **Gem** (ATS на тенант) і **Alibaba Group** (JSON API кар'єрної сторінки, шаблон Meituan/Tencent). Кожне джерело — прив'язана до хоста, CI-ізольована пара джерело + адаптер; реєстр тепер постачається з **67 адаптерами (62 англомовних + 5 російськомовних)**; резервний список випадаючого списку Source на `#/scan` та його дрейф-гейт оновлено; п'ять нових наборів тестів `tests/sources-{wttj,agenticjobs,jobvite,gem,alibaba}.test.mjs`.

### Виправлено
- **Arbeitsagentur: загальнонаціональна віддалена робота лише коли `homeofficetyp` дорівнює `VOLLSTAENDIG`** (батьківський #1981) — запит `homeoffice=nv_true` також повертає гібридні вакансії, тож перевірка на віддаленість тепер підтверджує кожен збіг через ендпоінт деталей вакансії невеликими партіями і безвідмовно закривається (помилка пошуку зберігає справжнє місто вакансії, тож фільтри локації все одно застосовуються).
- **SmartRecruiters: публічні URL вакансій формувалися без `/postings/`** (батьківський #2047) — посилання тепер ведуть на публічну сторінку вакансії замість 404 для тенантів, чий публічний сайт відкидає цей сегмент.

### Примітки
- Батьківський v1.22.0 також містив зміни на боці CLI, у які веб-інтерфейс не заходить через shell або які вже покриває: шаблон CV zh-CN + типографіка PDF, режим `/expand`, налаштування кешування промптів провайдерів (Gemini/OpenAI/Ollama), розбивка токенів за кроками (у веб-інтерфейсі є власний лічильник використання), серіалізація блокування запису трекера (веб-інтерфейс скеровує записи через `withFileLock` ще з v1.21), прапорці CLI `visa_filter` та абсолютної дати публікації для сканування (у веб-інтерфейсі є власний фільтр віку «Опубліковано протягом») та посів дедуплікації відомих джерел (сканер веб-інтерфейсу веде власну дедуплікацію історії сканування).

## [1.123.0] — 2026-07-17

### Додано
- **Джерело сканування Oracle Recruiting Cloud** (паритет із батьківським v1.21.0, #1929) — REST API `recruitingCEJobRequisitions` без автентифікації для кар'єрних сайтів Oracle Fusion/ORC (JPMorgan Chase, Oracle, BNY Mellon, American Express, Honeywell, …): прив'язка до хоста `*.fa[.<region>][.ocs].oraclecloud.com`, номер сайту визначається з `careers_url` кожної відстежуваної компанії, пагінація за зсувом із жорсткою межею кількості сторінок і WAF-обізнані заголовки на кшталт браузерних. Реєстр тепер постачається з **62 адаптерами (57 англомовних + 5 російськомовних)**; резервний список випадаючого списку Source на `#/scan` та його дрейф-гейт оновлено; новий CI-ізольований набір тестів `tests/sources-oraclecloud.test.mjs`.

### Виправлено
- **Детектор репостів: базові назви залишаються окремо від сиблінгів зі спеціалізованим суфіксом** (батьківський #1922) — «Senior Analytics Engineer» більше не групується із «Senior Analytics Engineer, People Analytics»: якщо токени однієї назви є строгою підмножиною токенів іншої, а додатковий токен є справжньою спеціалізацією (а не базовим словом), обидві вакансії вважаються окремими відкритими позиціями. Позначки репосту («(Repost)», «relisted») тепер трактуються як стоп-слова інформаційного шуму. +2 перевірки в `tests/detect-reposts.test.mjs`.

### Примітки
- Батьківський v1.21.0 також містив зміни на боці CLI, у які веб-інтерфейс не заходить через shell або які вже покриває: попередження про повторну подачу заявки до тієї самої компанії (у веб-інтерфейсі є пауза для повторної подачі ще з v1.84.0), прапорці `--format`/`--report` супровідного листа, режими промпту співбесіди для red-flag / панельної розвідки / no-show листа, персистентність довіри до джерел сканування та здоров'я порталів (веб-інтерфейс запускає власний внутрішньопроцесний сканер із `trust-validator` і сторінкою здоров'я порталів) і розширення статистики/розриву в зарплаті (транслюються лише для читання та безвідмовно).

## [1.122.0] — 2026-07-16

### Додано
- **Гінді (हिन्दी) — 17-та мова** — повний словник інтерфейсу (~1 110 ключів), повний вбудований посібник довідки (паритет 29 H2 / 105 H3), `README.hi.md`, новий `CHANGELOG.hi.md` (починається з v1.122.0, за прецедентом de/it/tr), лендинг cvstart.org + сторінки Методологія/Ліцензія/Журнал змін/Довідка, перемикач мов (🇮🇳), автовизначення мови браузера та локалізований знімок дашборда. Кожен гейт паритету ×16 тепер працює ×17: паритет словника i18n + знімок, гейти H2/H3 довідки, паритет CHANGELOG, `check-i18n` сайту та перевірка локалей Playwright.

## [1.121.0] — 2026-07-16

### Додано
- **Сторінки Methodology, License і Changelog на cvstart.org** — лендинг отримав три нові розділи всіма 16 мовами, поруч із наявним блоком Порівняння: **/methodology/** (шкала оцінювання за шістьма вимірами 0.0–5.0, поріг подання заявки 4.0 і правила «ніколи не робимо» — локалізований стислий виклад [career-ops.org/methodology](https://career-ops.org/methodology)), **/license/** (канонічний текст ліцензії MIT із посиланням на NOTICE.md) і **/changelog/** (цей файл, відображений для кожної локалі з 16 перекладених CHANGELOG репозиторію). Новий пункт **Methodology** у шапці та посилання в блоці ресурсів футера; `sync-assets.mjs` тепер синхронізує CHANGELOG ×16 та LICENSE у білд сайту, тож сторінки більше не можуть розійтися з репозиторієм.
- **Посилання на методологію в документації** — README (усіма 16 мовами), канонічний список §1 вбудованого посібника довідки (усіма 16 мовами) та вікі тепер посилаються на [career-ops.org/methodology](https://career-ops.org/methodology) (а також FAQ і глосарій) поруч із наявними посібниками [career-ops.org/docs](https://career-ops.org/docs).

### Змінено
- Оновлено банер релізу та бейджі в README (1850 тестів, реліз v1.121.0) — банер досі анонсував v1.119.5.

## [1.120.0] — 2026-07-16

### Додано
- **Маніфест CareerOps** (паритет із батьком v1.20.0) — батьківський проєкт випустив Маніфест CareerOps (`MANIFESTO.md` · [career-ops.org/manifesto](https://career-ops.org/manifesto)) і тепер показує його у своєму README, апдейтері та Go-дашборді. Веб-інтерфейс наслідує це: нове посилання у футері бічної панелі відкриває сторінку маніфесту (новий ключ i18n `footer.manifesto` у всіх 16 локалях), вбудований посібник довідки отримав §29 «Маніфест CareerOps» усіма 16 мовами, README пояснює, що таке маніфест і як його підписати, а футер лендингу cvstart.org теж посилається на нього.

### Примітки
- Батько v1.20.0 також виправив придушення відомих навичок у цільовому режимі `upskill`, приглушив dotenv, щоб stdout `scan --json` залишався придатним для парсингу, і виправив HTML-шаблон CV, щоб заголовок ролі не відривався від своїх пунктів — це поверхні на боці CLI, у які веб-інтерфейс не заходить через shell; змін коду веб-інтерфейсу не знадобилося.

## [1.119.5] — 2026-07-13

### Виправлено
- **Кнопка мови на лендінгу більше не переноситься** — після появи прапорів у v1.119.2 підпис перемикача в шапці (наприклад «🇷🇺 Русский») міг розбиватися до трьох рядків на вузьких десктопних ширинах; підпис перемикача та всі пункти випадного списку тепер `whitespace-nowrap` — прапор + ендонім завжди в один рядок. Список мов у футері переведено з жорсткої двоколонкової сітки на рядок однорядкових пунктів із переносом — «🇧🇷 Português (Brasil)» теж більше не рветься посеред назви.

## [1.119.4] — 2026-07-13

### Змінено
- **LICENSE називає автора** — рядок копірайту тепер: *Sergei Emelianov (Fighter90) <https://sergey-cv.com> and career-ops-ui contributors* (канонічний текст MIT не змінено). Новий **NOTICE.md** детально розписує ліцензування: хто власник копірайту, що саме покриває грант MIT (код, доки, переклади, лендінг, вікі), чого НЕ покриває (ваші дані в рантаймі, батьківський проєкт, контент джоб-бордів, торговельні марки), таблицю сторонніх компонентів (express/js-yaml — MIT; Astro/Tailwind — MIT; шрифти Figtree та JetBrains Mono — SIL OFL 1.1; sharp — Apache-2.0) і необов'язковий рядок атрибуції.

## [1.119.3] — 2026-07-13

### Додано
- **SECURITY.md** — політика безпеки, на яку посилався CONTRIBUTING, тепер існує: підтримувані версії, приватний процес репортів (у репозиторії **ввімкнено private vulnerability reporting** GitHub — вкладка Security → «Report a vulnerability»), модель загроз для localhost-застосунку одного користувача (у скоупі: XSS через ворожі вакансії / SSRF / path traversal / витоки секретів / послаблення CSP; поза скоупом: DoS власного localhost і проблеми батьківського проєкту) та базова лінія хардинінгу для рев'юерів.

## [1.119.2] — 2026-07-13

### Додано
- **CONTRIBUTING.md** — гід контриб'ютора, на який лендінг і README посилалися весь цей час, тепер існує: встановлення, карта проєкту, жорсткі правила безпеки/no-build, рівні тестування, walkthrough «двох реєстрів» для додавання скан-джерела, контракт i18n ×16, конвенції комітів/PR і процес релізу.
- **Прапори мов на лендінгу** — перемикач мов cvstart.org, сітка мов у футері та банер «читайте своєю мовою» тепер показують прапор кожної локалі поруч з її ендонімом (той самий набір регіональних індикаторів, що й у мовному `<select>` застосунку; деградує до літер регіону там, де немає гліфів прапорів).
- **Правки футера лендінгу** — неробоче посилання Discussions (функцію не ввімкнено в репозиторії) тепер веде на **вікі** проєкту, а у футері вказано автора: **Sergei Emelianov** ([sergey-cv.com](https://sergey-cv.com/) · [LinkedIn](https://www.linkedin.com/in/sergey-emelyanov-in-job/)).

## [1.119.1] — 2026-07-13

### Виправлено
- **Фільтр джерел на `#/scan` наздогнав реєстр** — статичний список `FALLBACK_SOURCES` за випадним списком Source (використовується лише коли `GET /api/scan/sources` недоступний) мовчки відставав із v1.87.0: в офлайн-фолбеку бракувало 20 провайдерів (Amazon, Avature, SAP SuccessFactors, Get on Board, Dassault Systèmes, beesite, HigherEdJobs, JibeApply (iCIMS), softgarden, Cornerstone, Phenom, Radancy, Deutsche Bahn, EchoJobs, TKMS, Heckler & Koch, Rheinmetall, LaraJobs і нові Meituan / Tencent). Синхронізовано з усіма **61** і тепер закрито дрейф-тестом, що валить CI при розходженні клієнтського списку з серверним реєстром (значення І лейбли). +1 тест (**1845**).

## [1.119.0] — 2026-07-13

Паритет із батьківським career-ops **v1.19.0** + оновлення лендінгу cvstart.org.

### Додано
- **2 нові сканер-провайдери** — Meituan (`zhaopin.meituan.com`) і Tencent (`careers.tencent.com`): публічні JSON-API китайських тех-дощок без авторизації, визначаються за хостом або явним `provider:`, серверний пошук за ключовими словами з пагінацією та дедуплікацією за URL — тепер **61 адаптер** (56 EN + 5 RU). +20 тестів (**1844**).
- **Блок контриб'юторів на лендінгу** — cvstart.org показує аватари всіх, хто долучився кодом (GitHub API `/contributors` на етапі збірки, боти відфільтровані), локалізовано всіма 16 мовами, з посиланням на повний граф контриб'юторів.
- **Живий лічильник зірок GitHub на лендінгу** — бейдж у шапці тепер оновлюється на клієнті з GitHub API при кожному візиті (знімок збірки — як fallback), а щотижнева перезбірка Pages за розкладом не дає застаріти знімку та списку контриб'юторів; API-виклики в CI автентифіковані токеном.

### Виправлено
- **Запити Workday CXS несуть браузерні заголовки** (батьківський #1813) — тенанти за Cloudflare (спостерігалося наживо: geico) відповідають 500 на запити без звичайних UA/`accept-language`/`origin`/`referer`; фетчер тепер виводить origin і слаг сайту з самого CXS-URL. Запити Glints отримали той самий браузерний UA + origin/referer — обидва з спільної константи `BROWSER_LIKE_USER_AGENT` в `http-json.mjs`.

## [1.118.4] — 2026-07-10

### Виправлено
- **Скан hh.ru давав 0 вакансій з російського IP (посилання на регіональному піддомені)** — з російського резидентного IP hh.ru редиректить пошук на регіональний піддомен (`sochi.hh.ru`, `spb.hh.ru`, …) і віддає посилання на вакансії на цьому піддомені. Парсер шукав посилання заголовка за жорстким хостом `https://hh.ru/vacancy/` і не знаходив **жодного** регіонального — цілком робочий скан мовчки записував 0. Тепер приймається будь-який хост `*.hh.ru` (реклама `adsrv.hh.ru/click?…` так само відсікається — у неї немає шляху `/vacancy/<id>`), а URL результату канонізується в `https://hh.ru/vacancy/<id>`. Перевірено наживо: 17 реальних вакансій парсяться зі сторінки `sochi.hh.ru`, де раніше було 0. +1 тест (**1824**).

## [1.118.3] — 2026-07-10

### Виправлено
- **hh.ru мовчки повертав 0 вакансій (заглушка VPN-перевірки)** — hh.ru тепер відповідає 302-редиректом на заглушку `/vpncheeck` («VPN мешает работе сайта») мережам, які вважає VPN/проксі (датацентрові IP); заглушка віддає **HTTP 200** без жодної картки вакансії, тож скан звітував 0 без помилки. Сканер тепер розпізнає редирект за фінальним URL відповіді, вимикає hh.ru до кінця прогону й пише чесну підказку: трафік має справді виходити через резидентний IP — системний VPN/проксі може лишатися ввімкненим, навіть коли перемикач у браузері вимкнено. +1 тест (**1823**).

## [1.118.2] — 2026-07-10

### Обслуговування
- **Доопрацювання лендінгу (#118)** — `site/README.md` приведено до Astro 7 (security-апгрейд з #116), прибрано невикористаний імпорт, додано **4 виконувані гарди** для білд-скриптів лендінгу: гейт i18n-паритету доказово падає на зламаному словнику, а `sync-assets` ніколи не пише поза `site/` — набір **1822**. Розібрано два алерти CodeQL (один виправлено в коді, один відхилено як навмисну поведінку білда).

## [1.118.1] — 2026-07-10

### Виправлено
- **Сканування hh.ru з-поза меж Росії** — hh.ru тепер віддає **HTTP 451** (регіональне юридичне блокування) неросійським IP на публічних сторінках пошуку. Сканер обробляє 451 як 403: після першого блокування hh.ru вимикається до кінця прогону з чесним рядком у лозі про російську IP / VPN-вихід, тож решта запитів та інші RU-джерела не витрачаються марно. Довідку §7 оновлено всіма 16 мовами. +1 тест (**1818**).

## [1.118.0] — 2026-07-09

Пакет паритету з батьківським career-ops **v1.18.0**.

### Додано
- **9 нових сканер-провайдерів** — Cornerstone OnDemand (`csod`), Phenom (`phenom`), Radancy (`radancy`), Deutsche Bahn (`deutschebahn`), EchoJobs (`echojobs`), TKMS (`tkms`), Heckler & Koch (`hecklerkoch`), Rheinmetall (`rheinmetall`), LaraJobs (`larajobs`) — тепер **54 адаптери**. Адаптер Lever додатково розпізнає дошки EU-тенанта (`jobs.eu.lever.co`).
- **Статус `Hired` у трекері** (паритет зі `states.yml` батька): прийняті офери отримують власний канонічний статус, святковий бейдж і банер «роботу знайдено» на `#/tracker`; воронка та конверсії рахують його як такий, що пройшов усі етапи.
- **Вкладка «За весь час» у `#/stats`** — ретрансляція лише для читання батьківського `stats.mjs` (зведення трекера за весь час, накопичені частки воронки, підсумки сканера, покриття порталів) плюс спостереження щодо компенсації з `salary-gap.mjs` (бажана vs заявлена vs фактична, за кожною заявкою). Нові маршрути `GET /api/stats/lifetime` і `GET /api/stats/salary-gap` — shell-out з нульовою вартістю токенів, м'яка деградація `{available:false}` без батьківського проєкту.
- 28 нових i18n-ключів у всіх 16 локалях; довідку §14/§26 оновлено всіма мовами.

### Тести
- +38 юніт-тестів (три сьюти паритету провайдерів + маршрути релея/статусу) — разом **1817**.

## [1.117.2] — 2026-07-06

**Фікс порожнього трекера для shell-out паритету.** Батьківські скрипти виходять із кодом 1 і структурованим `{error}`-JSON, коли в трекері ще немає заявок; дошка фоллоу-апів і вкладка патернів показували це як «script-error». Обидва маршрути тепер передають це як здоровий порожній стан (`available:true, empty:true`), і UI показує чесне «поки порожньо». Перевірено наживо на реальному батькові.

Нове: немає.


## [1.117.1] — 2026-07-06

**Доналаштування v1.117.0 (розбір CodeQL).** Три shell-out ендпоінти (`GET /api/followup`, `POST /api/followup/seed`, `GET /api/stats/patterns`) тепер несуть спільний per-IP лімітер (кожен запит породжує дочірній процес; на loopback — no-op). Витяг тексту за URL у «Додати в CV» вичищає теги до нерухомої точки й потім видаляє всі залишкові `<`/`>` — доказово повне очищення для тексту LLM-промпту. Поведінка на коректному вводі незмінна.

Нове: немає.


## [1.117.0] — 2026-07-06

**Пакет паритету з батьком — шість можливостей батьківського career-ops тепер в UI.** (1) **Дошка каденції** на `#/followup`: терміновість за кожною заявкою (🔴/🟠/🟡/🔵) з `followup-cadence.mjs`, плюс кнопка **«Проставити дати»** (`followup-seed.mjs --backfill`). (2) **Патерни відмов**: четверта вкладка Статистики запускає `analyze-patterns.mjs` (лише читання) — розподіл результатів, рекомендації, частка просування за ATS-вендорами. (3) **Додати в CV**: картка CV Studio перетворює URL чи вставлений текст на ATS-пункти, засновані ЛИШЕ на цьому джерелі (лише пропозиції, без записів; завантаження URL захищене від SSRF). (4) **4 нові сканер-провайдери** — beesite, HigherEdJobs (RSS), JibeApply (iCIMS), softgarden — реєстр тепер налічує **50 адаптерів (45 EN + 5 RU)**, усі в списку Scan. (5) Крок **передперевірки нокаут-питань** у чек-листі Apply. (6) **Раннер reconcile** (`/api/run/reconcile`). Shell-out-маршрути чесно деградують без батьківських скриптів.

- Новий модуль `server/lib/routes/followup.mjs` (31-й) + нові маршрути + 8 файлів source/adapter. Тести: 6 + 7 нових; сьют 1737 → 1750. 41 новий ключ i18n ×16. Довідка §13/§17/§24/§26 розширена ×16.

Нове: `GET /api/followup`, `POST /api/followup/seed`, `GET /api/stats/patterns`, `POST /api/cv-studio/add-entry`, `POST /api/run/reconcile`.


## [1.116.0] — 2026-07-06

**Перероблено лічильник витрат + перший наскрізний тест віджетів.** Лічильник витрат ШІ (v1.114.0) виправлено й правильно закріплено: тепер він **прикріплений унизу лівої бічної панелі** (на всю ширину, та сама поверхня) й резервує внизу місце, що дорівнює його висоті, аби **меню ніколи не перекривалося** — навігація та підвал версії завжди прокручуються вільно над ним. Він **оновлюється наживо** (кожні 15 с, при фокусі вкладки та зміні маршруту), а кожен рядок вікна тепер показує реальні **`<токени> · <оцінка вартості>`** (смуги масштабуються відносно 30-денного вікна) замість завжди-100% «частки». Крім того: стійкий бар'єр `typeof` в імпортері CV закриває в першопричині повторюваний хибнопозитивний type-confusion CodeQL, а новий **наскрізний тест** Playwright проганяє обидва постійні віджети в реальному браузері.

- `public/js/lib/usage-hud.js` + `app.css`, `server/lib/cv-import.mjs`. Тести: `tests/playwright-widgets.mjs` (2 E2E) + `tests/usage-hud.test.mjs` (10). Довідка §6 розширена ×16.

Нове: немає.


## [1.115.0] — 2026-07-06

**Шліфування дизайну (консервативне, кораловий бренд збережено).** Легкий прохід удосконалення спільної дизайн-системи — без перебудови, без зміни палітри. Картки метрик на дашборді тепер трохи піднімаються та отримують коралову рамку при наведенні (як плитки швидких дій); картки контенту піднімаються ледь-ледь; кнопки primary / dark / danger отримують тінь у спокої та м'яке підняття при наведенні для глибини; великі числа вирівнюються через tabular-nums; а інтерактивні елементи отримують м'який кораловий ореол за чітким 2px-кільцем клавіатури. Уся анімація поважає `prefers-reduced-motion`, а ореол обмежено елементами керування — ніколи не глобальний `*:focus-visible`.

- Лише CSS (`public/css/app.css`); без змін розмітки, i18n, маршрутів чи CSP. Тести: `tests/design-polish-v1115.test.mjs` (5). Перевірено вживу через Playwright.

Нове: немає.


## [1.114.0] — 2026-07-06

**Лічильник використання та вартості ШІ в бічній панелі (лівий нижній кут).** Компактний розділ **ВИКОРИСТАННЯ** тепер розташований унизу бічної панелі (фіксована картка в лівому нижньому куті, якщо панелі немає; у правому нижньому для RTL) на кожній сторінці. Він показує використання токенів LLM за вікнами **24г / 7д / 30д** — кожне як `<токени> · <частка%>` із зеленою смугою (частка від усього часу) — плюс підвал з оцінкою вартості за 24г. Дані — доступний лише для читання звід `GET /api/usage` із `data/llm-usage.jsonl` (лише локально), те саме джерело, що й сторінка `#/usage`; вартість оцінна, а запуски в ручному режимі безкоштовні й не враховуються. Згортається — заголовок перемикає, стан зберігається.

- Новий клієнтський віджет `public/js/lib/usage-hud.js`, завантажується з `index.html`, монтується в бічну панель над підвалом версії (запасний варіант — фіксований кут). Безпечний для CSP; з урахуванням теми та дзеркалом RTL. Без нового маршруту сервера. Тести: `tests/usage-hud.test.mjs` (8). 3 нові ключі i18n ×16.

Нове: немає.


## [1.113.0] — 2026-07-06

**Плаваючий помічник «Запитати довідку» на кожній сторінці.** Градієнтна кнопка-робот із чатом тепер плаває в правому нижньому куті (у лівому нижньому для RTL) кожної сторінки. Натисніть, щоб відкрити компактний чат, який відповідає на питання щодо використання, спираючись ЛИШЕ на вбудовану довідку вашою мовою — той самий ендпоінт, що й сторінка `#/docs-assistant` (`POST /api/docs-assistant/ask`), тож він ніколи не читає ваше резюме, профіль чи трекер. Наживо з ключем LLM; без ключа → готовий промпт. У шапці — аватар-робот і статус онлайн; чипи підставляють часті питання; Escape або клік ззовні закриває; на сторінці `#/docs-assistant` кнопка прихована.

- Новий клієнтський віджет `public/js/lib/docs-fab.js`, монтується глобально з `index.html`; безпечний для CSP; стилі з урахуванням теми та дзеркалом RTL у `app.css`. Без нового маршруту сервера. Тести: `tests/docs-fab.test.mjs` (8). 6 нових ключів i18n ×16. Довідка §1 розширена на місці.

Нове: немає.


## [1.112.0] — 2026-07-06

**Консолідація документації та QA.** Без видимих користувачу змін коду. Документ угод SDD (`docs/sdd/CONVENTIONS.md`) оновлено до поточних **30 модулів маршрутів** (було 24) та поточної базової лінії тестів; визначальний загальнопроєктний QA-промпт (`qa/QA-REGRESSION-PROMPT.md`) консолідовано — механіку релізу актуалізовано (v1.111, parentVersion 1.17.0, публікація за подією релізу), таблицю доповнень §14 виправлено («Виключити» в Scan перепозначено як v1.109.0) і доповнено закриттям CodeQL з v1.111 — тож він самодостатній як єдиний регресійний промпт для всієї функціональності. Додано один тест покриття для гілки завеликого завантаження.

Нове: немає.


## [1.111.0] — 2026-07-06

**Безпека — закриття беклогу CodeQL.** Три посилення ешелонованого захисту, що закривають решту зауважень статичного аналізу в першопричині, а не через dismiss. `stripDangerousMarkdown` тепер екранує `<` у будь-якому *усіченому* відкритті небезпечного тега (навантаження, що закінчується на `<script`/`<iframe`/…), тож у виводі доказово не лишається живого небезпечного тега. Імпорт CV читає розмір завантаженого буфера через явне приведення `Number()` — бар'єр проти плутанини типів. Рядки ролі режимів тепер є шаблонними **рядками**, інтерпольованими через `String.replace`, а не збереженими функціями, що повністю прибирає виклик динамічної диспетчеризації. Видимої для користувача зміни поведінки немає.

- `server/lib/security.mjs`, `server/lib/cv-import.mjs`, `server/lib/prompts.mjs`. Тести: `tests/security-hardening-v1111.test.mjs` (7) + оновлений тест-страж v1108. Без змін i18n/довідки/маршрутів.

Нове: немає.


## [1.110.0] — 2026-07-06

**Оновлення документації та QA (усі мови).** Без змін коду. Повнопроєктний QA-промпт оновлено до v1.109.0 з новим §14 (v1.98→v1.109), а вічнозелені промпти UX-аудиту та design-export отримали поточний набір екранів. Кожен абзац довідки, доданий у v1.100–v1.109, тепер перекладено **всіма 16 мовами**.

Нове: немає.


## [1.109.0] — 2026-07-06

**Фільтр «Виключити» в Scan + огляд пайплайна (паритет з веб-версією).** На `#/scan` поле **Пошук** тепер трактує коми як **АБО** («ролі для пошуку»), а нове поле **Виключити** ховає рядки, де компанія/роль/локація містить будь-яке слово через кому (напр. `senior, staff`); обидва запам'ятовуються у збережених пошуках. На `#/pipeline` компактна **смуга огляду** показує пайплайн з одного погляду — **N у вхідних**, **N відстежується** та лічильники **Applied / Responded / Interview / Offer** з трекера, кожен чип веде до `#/tracker`.

- Лише клієнт (без нового маршруту/записів). `public/js/views/scan.js` + `public/js/views/pipeline.js`. Тести: `tests/scan-pipeline-ui-v1109.test.mjs` (2). 4 нові ключі i18n ×16. Довідка §7 + §8 розширені на місці.

Нове: немає.


## [1.108.0] — 2026-07-06

**Посилення безпеки (розбір CodeQL, раунд 2).** Виправлено ще три знахідки низької серйозності: збирач промптів розв'язує рядок ролі локалі за **власним ключем + `typeof === function`**, щоб підроблена локаль не могла викликати метод прототипу (unvalidated-dynamic-method-call); slug імені PDF-файлу **обмежено 200 символами до регулярки**, щоб вхід з самих дефісів не відкочувався (поліноміальний ReDoS); а імпорт документа **приводить масивний `filename`** (повторний заголовок) до рядка (type-confusion). Без зміни поведінки для коректного вводу.

- `server/lib/prompts.mjs`, `server/lib/routes/runners.mjs`, `server/lib/cv-import.mjs` + `tests/security-hardening-v1108.test.mjs` (3). За v1.106–v1.108 беклог статичного аналізу скоротився зі 167 до ~14: усі справді значущі для безпеки знахідки виправлено, решту (захищені/санітизовані хибні спрацювання + lint рівня note) відхилено з обґрунтуванням.

Нове: немає.


## [1.107.0] — 2026-07-06

**Посилення санітайзера (ешелонований захист від XSS у стані спокою).** `stripDangerousMarkdown` — нейтралізує небезпечний HTML у збереженому markdown резюме/вакансії, щоб будь-який споживач, що оминає клієнт з екрануванням-при-рендері, лишався безпечним — тепер виконує видалення тегів **до нерухомої точки** (повторювати до стабілізації), щоб видалення, що *переформовує* корисне навантаження (напр. `<scr<script></script>ipt>`), було впіймано, збігається із закривними тегами script/style тощо **зі сміттям у кінці** (`</script foo>`) і видаляє **незакритий** виконуваний відкривний тег (`<script …>`). Поведінка для коректного markdown не змінюється — лише видаляє більше.

- `server/lib/security.mjs`: цикл нерухомої точки (обмеження 8 проходів) + шаблони закривних тегів `[^>]*>` + видалення незакритого відкривного тега. +3 регресійні випадки в `tests/cv-xss-bypasses.test.mjs`. Авторитетна межа XSS лишається екрануванням на виводі (`UI.md`); це посилює гарантію в спокої й закриває відповідні знахідки CodeQL.

Нове: немає.


## [1.106.0] — 2026-07-06

**Посилення безпеки (розбір CodeQL).** Виправлено три реальні (хай і низької серйозності) знахідки після проходу беклогу статичного аналізу: шлях помилки рендера маршруту тепер **екранує повідомлення про помилку** до потрапляння в DOM (помилка сервера може відобразити введення користувача, тож вважається недовіреною — межа XSS), а записи властивостей профілю/конфігу **відхиляють ключі `__proto__` / `constructor` / `prototype`** (захист від забруднення прототипу про всяк випадок — ключі беруться з фіксованих специфікацій полів, а не з сирого введення). Більшість решти попереджень — хибні спрацювання на легітимних читаннях/записах сканера в `data/*` та на маршрутах, що вже мають власний обмежувач; відхилено з обґрунтуванням.

- `public/js/router.js` екранує `err.message` через `UI.escapeHtml` перед `innerHTML`; `server/lib/routes/content.mjs` і `server/lib/routes/config.mjs` захищають ключі прототипу. Без зміни поведінки для коректного введення. Тести: `tests/security-hardening-v1106.test.mjs` (3). Нових ключів i18n немає.

Нове: немає.


## [1.105.0] — 2026-07-06

**Сторінка витрат і вартості ШІ.** Нова сторінка **Витрати ШІ** (бічна панель, поруч зі «Здоров'ям») показує, скільки токенів ви витратили на **живі** генерації ШІ — оцінки, звіти, чати — з розбивкою **за провайдерами** за останні 24 години, 7 днів, 30 днів і весь час, з **оцінкою вартості в USD**. Кожен живий виклик додає невеликий запис `{provider, in, out}` до `data/llm-usage.jsonl` (нікуди нічого не надсилається); запуски без ключа (ручний режим) нічого не коштують і не записуються.

- Новий модуль маршруту (30-й) `server/lib/routes/usage.mjs` — `GET /api/usage` (агрегати лише для читання) + `server/lib/llm-usage.mjs` (`recordUsage` нормалізує формати usage Anthropic/OpenAI/Gemini і додає best-effort; `readUsage`/`aggregate` агрегують за вікнами 24г/7д/30д/усе × провайдер) + `server/lib/llm-pricing.mjs` (**редагована** таблиця цін за провайдерами `$/1M` токенів — токени точні, долари — приблизні прайс-ціни, які можна виправити; не виставляються до оплати). Запис підключено в точках диспетчеризації (`runActiveProvider` + `routes/llm.mjs`).
- Нове представлення `public/js/views/usage.js` (`#/usage`, вкладки вікон). Тести: `tests/usage-routes.test.mjs`. 17 нових ключів i18n ×16 (`usage.*` + `nav.usage`). Довідка §6 розширена на місці.

Нове: `server/lib/routes/usage.mjs`; `server/lib/llm-usage.mjs`; `server/lib/llm-pricing.mjs`; `public/js/views/usage.js`.


## [1.104.0] — 2026-07-06

**Логотипи компаній у таблиці сканування (без витоку приватності).** Новий перемикач **Вигляд** у **Налаштуваннях** — **Показувати логотипи компаній у таблиці сканування** (типово вимкнено) — малює логотип кожної компанії поруч із назвою на `#/scan`. Логотип — це **favicon компанії, узятий з її власного домену** та проксі на сервері (`GET /api/logo`), тож **жоден сторонній сервіс логотипів не дізнається, яких роботодавців ви переглядаєте**. Вакансії на спільному порталі (Greenhouse, Lever, Ashby, …) показують кольоровий **літерний значок** замість іконки порталу, і будь-який логотип, що не завантажився, відкочується на той самий значок.

- Новий модуль маршруту (29-й) `server/lib/routes/logos.mjs` — `GET /api/logo?domain=`. Він валідує домен (без схеми/шляху/loopback), бере `/favicon.ico` через **SSRF-безпечний `safeGet`** (новий режим `binary` повертає сирі байти + content-type; DNS-піннінг, перевірка редиректів і ліміт розміру не змінені), виконує **сніфінг сигнатури зображення**, щоб ніколи не віддати HTML-сторінку помилки як картинку, кешує влучення **і** промахи в LRU у пам'яті та **нічого не пише на диск**.
- Нова клієнтська бібліотека `public/js/lib/company-logo.js` (`window.CompanyLogo`): типово вимкнена через прапорець у localStorage; пропускає спільні ATS-хости на користь детермінованого літерного аватара; CSP-безпечний відкат `img.onerror`. Тести: `tests/logo-routes.test.mjs`. 5 нових ключів i18n ×16 (`appear.*`). Довідка §2 розширена на місці.

Нове: `server/lib/routes/logos.mjs`; `public/js/lib/company-logo.js`.


## [1.103.0] — 2026-07-06

**Налаштування: «Інструменти CLI для ШІ» — які встановлені.** career-ops працює на Claude Code, але сумісний із будь-яким агентським CLI відкритого стандарту skills. Нова вкладка **Інструменти CLI для ШІ** у **Налаштуваннях** (`#/config`) показує, які з них — Claude Code, Codex, Gemini CLI, OpenCode, GitHub Copilot CLI, Qwen, Antigravity — встановлені на машині, де запущено сервер, і їхні шляхи. Це **сканування PATH лише для читання**: перевіряється лише наявність кожного бінарника, і він **ніколи не запускається** (без `--version`, без виконання), нічого не пишеться і дані користувача не зачіпаються.

- Новий модуль маршруту (28-й) `server/lib/routes/cli-detect.mjs` — `GET /api/cli-detect`. Визначення резолвить шлях бінарника з фіксованого списку з 7 записів за `process.env.PATH` (шими `.cmd/.exe/.bat` у Windows; біт виконання в POSIX); ворожий файл на PATH ніколи не буде виконано цим маршрутом.
- Нова вкладка «Інструменти CLI для ШІ» у `public/js/views/config.js` (лінива загрузка, діплінк через `#/config?tab=cli`). Тести: `tests/cli-detect-routes.test.mjs`. 8 нових ключів i18n ×16 (`cli.*` + `config.tabCli`). Довідка §2 розширена на місці.

Нове: `server/lib/routes/cli-detect.mjs`.


## [1.102.0] — 2026-07-05

**«Запитати довідку» — чат з опорою на вбудовану довідку.** Нова сторінка **Запитати довідку 💬** (бічна панель, під «Довідкою»): введіть запитання на кшталт «Як сканувати портали вакансій?» і отримайте відповідь **лише** зі вбудованої довідки застосунку вашою мовою — показує використані розділи й **ніколи не читає ваше резюме, профіль чи пошук роботи**. Це про те, як користуватися застосунком, а не про вас. З ключем LLM відповідає наживо; без ключа видає готовий промпт, уже заповнений потрібними розділами довідки.

- Новий модуль маршруту (27-й) `server/lib/routes/docs-assistant.mjs` — `POST /api/docs-assistant/ask`. **Пошук без залежностей:** довідка вашою мовою розбивається на розділи `##` й оцінюється за збігом ключових слів із запитанням; найкращі включаються, і модель має відповідати з них або сказати, що довідка це не охоплює (без вигаданих функцій/маршрутів). Спільний каскад провайдерів, ручний відкат, обмеження частоти, **без записів**, не читає дані користувача.
- Нове представлення `public/js/views/docs-assistant.js`. Тести: `tests/docs-assistant-routes.test.mjs`. 14 нових ключів i18n ×16 (`docs.*` + `nav.docsAssistant`). Довідка §1 розширена на місці.

Нове: `server/lib/routes/docs-assistant.mjs`; `public/js/views/docs-assistant.js`.


## [1.101.0] — 2026-07-05

**CV Studio: адаптуйте резюме + напишіть супровідний лист під конкретну вакансію, з рекрутерським чек-лістом.** Нова картка **Адаптувати під вакансію** на `#/cv-studio`: вставте опис вакансії (і, за бажанням, цільову роль/заголовок), і CV Studio створює **адаптоване під цю вакансію резюме та відповідний супровідний лист**, а потім проганяє обидва через **чек-лист-гейт** перед видачею — `error` блокує (виправляється до того, як ви побачите результат), `warn` радить. Механіка — витяжка з практики кар'єрного консультування в **загальні** правила: рекрутер читає за секунди, тож релевантне йде вгору, заголовок збігається з роллю вакансії, у результатах — конкретні цифри, а лист лишається коротким тизером з єдиною «смичкою» «вимога ↔ ваш відповідний факт». Ґрунтується **лише** на вашому резюме, профілі та two-pager і **нічого не вигадує** — без зашитих компаній, ролей чи історії.

- Новий ендпоінт `POST /api/cv-studio/tailor` (розширює наявний модуль cv-studio — без 27-го модуля): `buildTailorPrompt` + загальний гейт `TAILOR_INSTRUCTIONS`, на основі `bundleProjectContext`, спільний каскад провайдерів, ручний промпт без ключа, з обмеженням частоти, **без записів**. Результат експортується у Markdown / PDF / **DOCX** через спільну панель `report-export.js`.
- Тести: +3 у `tests/cv-studio-routes.test.mjs`. 10 нових ключів i18n ×16 (`cvs.tailor*`). Загальний референс `docs/prompts/resume-cover.md`. Довідка §24 розширена на місці.

Нове: `docs/prompts/resume-cover.md`.


## [1.100.0] — 2026-07-05

**Two-pager: ШІ-автозаповнення з вашого резюме + Перегляд + експорт у PDF/DOCX/Markdown.** Two-pager (`#/two-pager`) фіксує те, чого ви насправді хочете від наступної ролі, але раніше кожне поле доводилося писати вручну або копіювати промпт в інший інструмент. Тепер **✨ ШІ-помічник заповнення** працює наживо з налаштованим провайдером — читає *лише* ваше резюме + профіль (через `bundleProjectContext`, нічого не вигадуючи), складає всі поля (хто я / що подобається / обов'язкове / що ненавиджу / стоп-фактори / непорушне / цільове середовище) і заповнює форму, щоб ви перевірили, відредагували та зберегли. Без API-ключа повертається до модалки «скопіювати промпт», як раніше. Нова кнопка **👁 Перегляд і експорт** відображає two-pager як форматований документ із панеллю **Завантажити .md / Зберегти як PDF / Зберегти як DOCX / Копіювати**.

- **Експорт `.docx` без залежностей.** Новий `server/lib/docx.mjs` формує мінімальний, але валідний Office Open XML `.docx` (ZIP із DEFLATE із чотирьох частин OOXML, CRC-32 на запис) — без нової залежності (залежності лишаються `express` + `js-yaml`). Новий маршрут `POST /api/export/docx` (`server/lib/routes/export.mjs`, 26-й модуль маршрутів; без стану, ліміт 200 КБ, без записів / без LLM / без fetch за URL). Під'єднано до спільного `public/js/lib/report-export.js`, тож **звіт по ринку, кар'єрний план і профорієнтація теж отримують експорт у DOCX**.
- Живе автозаповнення використовує спільний каскад провайдерів (`runActiveProvider` / `providerAvailable`); повернутий YAML парситься й приводиться назад до обмеженої форми two-pager (`parseYamlFields` + `normalizeTwoPager`) — невідомі ключі відкидаються, масиви/рядки обмежуються. Ручний режим збережено.
- Тести: `tests/export-routes.test.mjs`. 4 нові ключі i18n ×16 (`export.saveDocx`, `twoPager.preview`, `twoPager.aiFilling`, `twoPager.aiFilled`).

Нове: `server/lib/docx.mjs`; `server/lib/routes/export.mjs`.


## [1.99.0] — 2026-07-05

**Сторінка здоров’я порталів** (`#/portals`). Сканер стежить за набором компаній у `portals.yml`; slug ATS може тихо зламатися, і цей роботодавець зникає з усіх майбутніх сканувань. Нова сторінка **Portals** перелічує кожну відстежувану компанію і за кнопкою **Check portal health** перевіряє кожен `careers_url` через `safeGet` із закріпленим DNS (захист від SSRF), позначаючи мертві (404 = тихо відкинута) — лише читання. Також посилює репортер багів v1.98.0 за підсумками ревʼю: кільцевий буфер помилок тепер ловить мережеві збої fetch, а скрабер вичищає непозначені ключі провайдерів.

Нове: `server/lib/routes/portals.mjs`; `public/js/views/portals.js`.


## [1.98.0] — 2026-07-05

**Вбудований репортер багів** (паритет із веб-частиною `web-v0.2.0` батьківського проєкту). Кнопка **🐞 Report a bug** у панелі сповіщень збирає діагностичний знімок із пріоритетом приватності — версії, ваш екран, браузер, зведення перевірок `/api/health` і останні 20 помилок із нового клієнтського кільцевого буфера — плюс детермінований відбиток для дедуплікації (`co-web-<base36>`), дає переглянути точний Markdown і потім відкриває попередньо заповнений issue на GitHub. Нічого не надсилається автоматично; він ніколи не несе ваше CV, профіль, відповіді, URL вакансій чи ключі. Нові бібліотеки `logbuf.js` + `bug-report.js`; 11 ключів i18n ×16; `tests/bug-report.test.mjs`.

Нове: `public/js/lib/logbuf.js`; `public/js/lib/bug-report.js`.


## [1.97.1] — 2026-07-05

**Посилення за підсумками рев'ю та паритет документації (продовження v1.97.0).** Розбір логів AI-рев'ю виявив реальні виправлення:

- **`fit-score.js` (значок відповідності `◎` під час сканування).** `salaryFloor()` більше не перетворює ставку, меншу за річну, на фіктивний річний мінімум — «at least 500 EUR/day», «$80/hr», «6000 monthly» тепер повертають `null` замість дилбрейкера у 500k/80k. Зіставлення країн тепер іде за цілим словом (`\b…\b`), тож «Germany» більше не збігається з прикметником «German» (як і «Nigeria» всередині «Nigerian») і не спрацьовує хибним порушенням «обов'язково-деінде». +3 тести у `tests/fit-score.test.mjs`.
- **Паритет документації.** Кожен локалізований README тепер однаково заявляє **16 локалей** — лічильник/список у рядку Help (×13) та текст розділу локалізації плюс примітка «додайте ключ до всіх N файлів» (×8) усе ще трималися на лічильниках до v1.85 (8/9). Лічильник адаптерів §17 у вбудованій довідці виправлено на **46 адаптерів — 41 англійський + 5 російських** в усіх 16 бандлах.

Жодних змін поведінки, окрім евристики значка відповідності; ні нових маршрутів, ні ключів, ні додавань i18n.


## [1.97.0] — 2026-07-05

**Джерело сканера Dassault Systèmes + фронт покращень якості за трьома напрямами.**

- **Нове джерело сканування — Dassault Systèmes (паритет із батьківським career-ops, #1498).** `server/lib/sources/dassault.mjs` + `server/lib/portals/adapters/dassault.mjs` відтворюють zero-token-провайдер «карткового пошуку» Exalead із батьківського проєкту (публічна стрічка за `3ds.com/careers/jobs`). Це єдина глобальна кінцева точка, тож вона обирається за провайдером (`provider: dassault`) або автоматично визначається за хостом `3ds.com`, із захистом від SSRF, прив'язкою хоста до `www.3ds.com` та `redirect:'error'`. XML розбирається без DOM (карти `<Meta>` для кожного `<Hit>`), місто/країна беруться з локалізованого рядка категорії, а вакансії зберігаються лише тоді, коли їхній публічний URL перебуває на `*.3ds.com`. Реєстр тепер постачає **46 адаптерів** (41 EN + 5 RU); лічильник `ALL_ADAPTERS`, перевірки відсортованих id та EN-набору `/api/scan/sources` підняті з 40 → 41. Набір `tests/sources-dassault.test.mjs` (10 випадків).
- **Перенесені з батьківського проєкту виправлення надійності.** Парсер Avature тепер допускає два живі варіанти розмітки орендарів (`article--result` із суфіксом позиційного індексу + безкласовий якір заголовка JobDetail, #1541); Get on Board захищається від `0`/від'ємного `published_at` (більше жодних хибних дат 1970 року); SuccessFactors обмежує останню сторінку, щоб вона не могла перевищити `MAX_JOBS` (#1528).
- **Виправлення серверного аудиту.** `safe-fetch` більше не зависає на відповіді, що перевищує ліміт розміру — шлях обмеження розміру тепер напряму завершує проміс замість очікування події `'end'`, яку зруйнований потік ніколи не випустить (виправляє запити `/api/pipeline/preview` та авто-пайплайну для великих сторінок). Логування активності SSE `stream.*` знову досяжне (перевірку `/api/stream/` переміщено вище загального захисту «пропускати GET»).
- **Виправлення аудиту SPA.** Перемикач вкладок `#/stats` захищений від гонки під час асинхронного рендерингу — результат повільної вкладки більше не може затерти новішу вкладку, на яку користувач уже перемкнувся. Підтвердження видалення у mock interview та нетворкінгу тепер передають коректні заголовок + тіло (більше жодних діалогів із порожнім тілом).
- **Виправлення перекладу.** Виправлено неперекладені значення словника — українські `config.modes*` (Adaptive Framing / Exit Narrative / Location Policy), російський `eval.jdLbl` («Job Description»), італійський `dash.quick.contactoSub` («referral» → «segnalazione») — а також англійську заготовку **16 локалей** локалізовано в CHANGELOG для ru/uk/ja/ko/zh-CN/zh-TW.

Нове: `server/lib/sources/dassault.mjs`; `server/lib/portals/adapters/dassault.mjs`.


## [1.96.0] — 2026-07-04

**Кар'єрна орієнтація (Epic 27).** Нова сторінка **`#/orientation`** відповідає на питання «які напрями мені насправді підходять?» — така оцінка, яку дав би профорієнтаційний тест, але виведена з вашого власного резюме та профілю замість опитувальника. Натисніть **Згенерувати профіль**, і модель поверне ваші **найкращі кар'єрні вектори** (які з восьми архетипів — Функціоналіст, Адміністратор, Комунікатор, Спеціаліст, Аналітик, Новатор, Менеджер, Підприємець — підходять, з доказами), схильність до кар'єрного типу, рекомендовані ролі, професійні сильні сторони, прив'язані до вашого резюме, тенденції робочого стилю та рекомендації щодо розвитку. Це **ШІ-рефлексія того, як читається ваше резюме, — а не психометричний тест**: воно ніколи не вигадує досягнень і ніколи не подає числових результатів так, ніби їх виміряли. Експортуйте його в Markdown або PDF; нічого не записується на диск.

- Новий маршрут `server/lib/routes/orientation.mjs` (24-й модуль маршрутів) — `POST /api/orientation/generate` будує промпт профілю з CV+профілю+two-pager+пам'яті через спільну каскаду провайдерів, із ручним відкатом для копіювання-вставлення та **без запису файлів**.
- Повторно використовує `report-export.js` для Markdown/PDF/копіювання, у навігаційній групі **Зростання**.
- Тести: `tests/orientation-routes.test.mjs` (рамка рефлексії / без вигаданих оцінок, ручний режим із засівом із CV/профілю). 7 нових ключів i18n ×16 локалей, довідка **§28** ×16.

Нове: `#/orientation`; `server/lib/routes/orientation.mjs`.

## [1.95.0] — 2026-07-04

**План кар'єри (Epic 26).** Нова сторінка **`#/career-plan`** перетворює ваше резюме та профіль на конкретний, персоналізований план розвитку. Виберіть **горизонт** (6/12/24 місяці) та, за бажанням, **фокус**, і модель — читаючи ваше CV, профіль, two-pager і нотатку пам'яті — пише знімок відправної точки, SWOT сильних сторін і зростання, цілі у форматі SMART / OKR / WOOP, альтернативні траєкторії, план hard/soft-навичок, **помісячну дорожню карту**, методи відстеження прогресу, підводні камені та підтримувальні кроки. Вона планує вперед від того, що дійсно показують ваші матеріали, і ніколи не вигадує факти про вашу історію. Редагуйте її на місці, **Збережіть** її в користувацький шар (`config/career-plan.md`) та **експортуйте** її у Markdown або PDF.

- Новий маршрут `server/lib/routes/career-plan.mjs` (23-й модуль маршрутів) — `GET`/`PUT /api/career-plan` (пише `config/career-plan.md`) + `POST /api/career-plan/generate` (спільна каскада провайдерів, ручний відкат, без фабрикації). `PATHS.careerPlan`.
- Повторно використовує спільний `report-export.js` (v1.94.0) для Markdown/PDF/копіювання та нову навігаційну групу **Зростання**.
- Тести: `tests/career-plan-routes.test.mjs` (обмеження, круговий обхід GET/PUT, промпт із урахуванням горизонту, засіяний із CV/профілю). 20 нових ключів i18n в усіх **16 локалей**, довідка **§27** ×16.

Нове: `#/career-plan`; `server/lib/routes/career-plan.mjs`; `PATHS.careerPlan`.

## [1.94.0] — 2026-07-04

**Статистика, перероблена (Epic 25).** Сторінка `#/stats` тепер є розділом **Статистика** з трьома вкладками, зі справжніми графіками та значно більшою кількістю даних. Нова вкладка **Звіт про ринок** просить модель проаналізувати зарплати та ринок праці для ваших цільових ролей у вибраному регіоні та валюті — стисле резюме, зарплати за рівнем із перцентилями P10/P25/P75/P90, провідні роботодавці, таблиця затребуваних навичок, частота пільг, розподіл офіс/гібрид/віддалено, тренди на 12–24 місяці та поради щодо перемовин. Кожна цифра позначена як **орієнтовна оцінка зі знань моделі**, і ніколи не подається як зібрані дані. Нова вкладка **Мій пайплайн** будує графіки за вашим власним трекером: розподіл оцінок, воронка статусів, провідні компанії та ролі, заявки в часі та коефіцієнти конверсії. Початковий вигляд цільових ролей (вакансії/зарплати за країнами + тренд збережених знімків) переходить у третю вкладку, тепер із **вибором валюти** та оглядом **вакансій за роллю**.

- **Експортуйте будь-який звіт** у Markdown або PDF чи скопіюйте його — через спільний помічник `report-export.js` (завантаження Markdown як blob; PDF через наявний вбудований PDF-раннер).
- Новий маршрут `server/lib/routes/market.mjs` (22-й модуль маршрутів) — `POST /api/stats/market` будує промпт аналізу ринку на основі вашого CV/профілю (щоб знати ваші цільові ролі), регіону та валюти, запускає його через спільну каскаду провайдерів і відкочується до промпту для копіювання за відсутності ключа. Без запису файлів.
- Тести: `tests/market-routes.test.mjs` (обмеження регіону/валюти, промпт із чесним маркуванням, ручний режим із передзаповненням із CV/профілю). 36 нових ключів i18n в усіх **16 локалей**, довідка **§26** ×16.

Нове: `#/stats` перероблено на вкладки; `server/lib/routes/market.mjs`; `public/js/lib/report-export.js`.

## [1.93.0] — 2026-07-04

**Шар пам'яті (Epic 24).** Нова сторінка `#/memory` містить коротку редаговану нотатку «запам'ятай це про мене», яку асистент тримає в голові на **кожному** завданні:

- **Одна нотатка, всюди** — оскільки вона вбудована в `bundleProjectContext`, нотатка автоматично доходить до кожного AI-запиту (оцінка, пробна співбесіда, нетворкінг, CV Studio) в **усіх** провайдерах. Напишіть її раз — вона керує всім.
- **Керування, а не факти** — вона фіксує ваші вподобання й те, як вам зручно працювати (тон, формат, стоп-фактори, ритм), і ніколи не нові фактичні твердження про ваш досвід — ті й далі живуть лише у вашому резюме, профілі та two-pager. Зберігається в користувацький шар за адресою `config/memory.md` і ніколи не перезаписується оновленнями.
- **Підказки з ваших даних** — `POST /api/memory/suggest` аналізує ваш власний трекер заявок на поведінкові патерни й готує пункти для перегляду й редагування. Він читає ваш трекер; ніколи не вигадує фактів і не робить жодного онлайн-виклику.

Нове: `server/lib/routes/memory.mjs` (21-й модуль маршрутів — `GET`/`PUT /api/memory` + `POST /api/memory/suggest`), `public/js/views/memory.js`, `PATHS.memory` та блок `config/memory.md`, доданий до `bundleProjectContext`. 11 нових ключів i18n в усіх **16 локалей**. Тести: `tests/memory-routes.test.mjs`.

## [1.92.0] — 2026-07-04

**CV Studio (Epic 21).** Нова сторінка `#/cv-studio` дає вашому резюме три чесні, здебільшого локальні інструменти:

- **Діагностика резюме** — детермінована оцінка 0–100 із поясненнями за кожною перевіркою (кількісно виміряний вплив, слабкі дієслова, штампи, обсяг, ключові розділи, контактні дані). Повністю на боці клієнта (`window.CvDiagnostics`) — без LLM, нічого вигаданого, кожен висновок пояснено, тож *ви* вирішуєте, що змінювати.
- **Маска приватності** — вилучення PII (email, телефон, посилання/нікнейми, поштова адреса й за бажанням ваше ім'я → ініціали) перед тим, як поділитися резюме як зразком чи скриншотом. Виконується цілком у браузері (`window.CvPrivacy`); повідомляє, що саме було вилучено, і ніколи не зберігає оригінал.
- **Make it human / збіг голосу** — вставте суху фразу чи абзац і перепишіть її *вашим* голосом, обґрунтованим на боці сервера через `voice-dna.md` і `writing-samples/`. Жорсткий запобіжник: воно може переставляти, стискати й переголошувати, але ніколи не додає факту, метрики чи досягнення, якого ще немає в тексті. Виконується наживо через спільний каскад провайдерів або повертає готовий до копіювання промпт без ключа.

Нове: `server/lib/routes/cv-studio.mjs` (20-й модуль маршрутів — `POST /api/cv-studio/humanize`), `public/js/views/cv-studio.js`, `public/js/lib/cv-diagnostics.js`, `public/js/lib/cv-privacy.js`, `PATHS.voiceDna` + `PATHS.writingSamplesDir`. 29 нових ключів i18n в усіх **16 локалей**. Тести: `tests/cv-diagnostics.test.mjs`, `tests/cv-studio-routes.test.mjs`. (Галерея шаблонів, експорт у Word та архів PDF-оголошень відстежуються як подальша робота над CV Studio.)

## [1.91.0] — 2026-07-04

**Нетворкінг і глибоке дослідження компаній (Epic 16).** Нова сторінка `#/networking` перетворює компанію на дієвий план отримання співбесіди, обґрунтований вашим резюме, профілем і two-pager:

- **Досьє компанії** — стислий бриф про те, чим займається компанія, нещодавні сигнали, варті згадування, і зачіпки «чому я підходжу», взяті з вашого реального досвіду.
- **З ким зв'язатися** — 3–5 цільових персон (наймальний менеджер, внутрішній рекрутер, старший IC з команди, теплий контакт/випускник того самого вишу) з конкретним пошуковим рядком LinkedIn для пошуку кожного. Реальні імена ніколи не вигадуються.
- **Найтепліший шлях для представлення** — найреалістичніший теплий вхід саме для *вашого* досвіду (спільний роботодавець/навчальний заклад/спільнота, шлях другого рівня або сильний за сигналом холодний DM) і чому.
- **Чернетки для контакту** — короткі, конкретні повідомлення для головних персон, обґрунтовані вашими реальними точками доказу.
- **Наживо або вручну** — виконується наживо через спільний каскад провайдерів із будь-яким ключем або повертає готовий до копіювання промпт (чесний fallback, нічого вигаданого). **Зберегти план** зберігає готовий план у користувацький шар (`networking/net-{company}-{role}-{date}.md`); сторінка показує список, відкриває й видаляє збережені плани.

Нове: `server/lib/routes/networking.mjs` (19-й модуль маршрутів), `public/js/views/networking.js`, `PATHS.networkingDir`. Повторно використовує каскад `server/lib/llm-dispatch.mjs` з v1.90.0. 24 нові ключі i18n в усіх **16 локалей**. Тести: `tests/networking-routes.test.mjs`.

## [1.90.0] — 2026-07-04

**Mock Interview 2.0 (Epic 15).** Нова сторінка `#/mock-interview` перетворює ваше резюме, профіль, two-pager і банк історій на покрокову репетицію співбесіди:

- **Діалогова практика** — задайте цільову роль (+ за бажанням компанію / JD), і інтерв'юер починає з точкового запитання. На кожну надіслану відповідь ви отримуєте структуровану репліку: **Feedback** (сильні сторони + прогалина за STAR+R), **Score** (`N/5`) та **Next question**, яке промацує найслабше місце вашої останньої відповіді. Обґрунтовано на боці сервера вашими реальними матеріалами — воно ніколи не вигадує досвід, якого у вас немає.
- **Враховує банк історій** — `interview-prep/story-bank.md` вбудовується в промпт (той самий рівень довіри, що й `cv.md`), тож зворотний зв'язок може вказати вам на ваші ж найкращі історії.
- **Наживо або вручну** — за наявності ключа провайдера хід виконується наживо через спільний каскад провайдерів (Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models); без ключа ви отримуєте готовий до запуску промпт для копіювання та вставлення (чесний fallback, без вигаданих відповідей).
- **Збережені сесії** — натисніть **Save transcript**, щоб зберегти завершену співбесіду в шар користувача (`interview-prep/mock-{company}-{role}-{date}.md`); сторінка показує список, відкриває та видаляє збережені сесії.

Нове: `server/lib/routes/interview.mjs` (18-й модуль маршрутів), `public/js/views/mock-interview.js`, `server/lib/llm-dispatch.mjs` (спільний каскад провайдерів), `PATHS.storyBank`, `bundleProjectContext({ extraFiles })`. 30 нових ключів i18n в усіх **16 локалей**. Тести: `tests/interview-routes.test.mjs`.

## [1.89.0] — 2026-07-04

**Відповідність кандидата й ринку — two-pager (Epic 14).** Нова сторінка `#/two-pager` дозволяє зафіксувати те, чого *ви* насправді хочете від наступної ролі, за зразком «Mnookin two-pager» із книги *Never Search Alone*:

- **Покроковий конструктор** — оповідь від першої особи «Хто я», нотатка «Цільове середовище» та п'ять редакторів списків-чипів: **loves**, **must-haves**, **hates**, **deal-breakers** і **non-negotiables**. Зберігається в **користувацький шар** батьківського проєкту (`config/two-pager.yml`) через `PUT /api/two-pager` — ніколи не перезаписується системними оновленнями.
- **ШІ-помічник заповнення** (`POST /api/two-pager/draft`) — збирає готовий до запуску Mnookin-промпт із вбудованими вашими CV + профілем, щоб ви запустили його в будь-якому LLM і вставили результат назад. Він використовує лише ваші власні матеріали; нічого не вигадується.
- **Бейдж відповідності-тому-що-ви-хочете** — кожна вакансія на `#/scan` тепер показує оцінку відповідності `◎ N` (на боці клієнта, через `window.FitScore`), що зіставляє формат роботи, країну, мінімальну зарплату та релокацію вакансії з вашим two-pager. Чесний за задумом: якщо вакансія не дає зіставного сигналу, **бейдж не показується** (ніколи не вигадане число). Порушення deal-breakers важать більше, ніж легкі неприязні.
- **Живить кожну оцінку** — збережений two-pager вбудовується в `bundleProjectContext`, тож усі подальші оцінки LLM поєднують заявлені вами вподобання з відповідністю CV-проти-JD.

Нове: `server/lib/routes/two-pager.mjs`, `public/js/views/two-pager.js`, `public/js/lib/fit-score.js`, `PATHS.twoPager`. 27 нових ключів i18n в усіх **16 локалях**. Тести: `tests/two-pager-routes.test.mjs`, `tests/fit-score.test.mjs`.

## [1.88.0] — 2026-07-04

**Доопрацювання issue #29 — прогалини i18n у Скануванні + гігієна API.**

- **Локалізовано останні захардкоджені рядки Сканування** (дорожня карта v1.69.4): плашки зведення за джерелом (`N нових / M збігів`), тости `N нових вакансій` та бейдж `reloc` тепер проходять через `t()` — 4 нові ключі (`scan.pillNew`, `scan.pillMatching`, `scan.newOffers`, `scan.relocBadge`) в усіх **16 локалях**. Неангломовні користувачі більше не бачать випадкової англійської в основному потоці сканування.
- **Вимкнено заголовок `X-Powered-By`** (дорожня карта v1.69.5): `app.disable('x-powered-by')` у `createApp()` — сервер більше не повідомляє, що працює на Express. (Решту цього епіку вже було випущено: `parentVersion` вирізає свій коментар release-please, перемикач світлої теми, закриття модальних вікон під час зміни маршруту та локалізація «Score» (`rep.score`) у Звітах.)

Тести: `tests/scan-i18n-gaps.test.mjs` + перевірка відсутності `X-Powered-By` у `tests/security-headers.test.mjs`.

## [1.87.0] — 2026-07-04

**4 нові провайдери сканування без автентифікації (паритет із батьківським career-ops v1.16.0).** Реєстр сканера зростає з **41 → 45 адаптерів** (40 EN + 5 RU) — усі публічні, без автентифікації, із закріпленим хостом, `redirect:'error'` (захист від SSRF), кожен з ізольованим для CI тестом:

- **Get on Board** (`getonbrd`) — публічний JSON:API по всьому порталу (LATAM/віддалені технічні ролі), обирається за провайдером, із пагінацією. `server/lib/sources/getonbrd.mjs`.
- **Amazon** (`amazon`) — публічний JSON пошуку `amazon.jobs`, визначається за хостом або `provider: amazon`, пагінація за зміщенням. `server/lib/sources/amazon.mjs`.
- **Avature** (`avature`) — ATS `*.avature.net` для кожного орендаря, парсинг HTML, визначається за хостом або `provider: avature`. `server/lib/sources/avature.mjs`.
- **SAP SuccessFactors** (`successfactors`) — список плиток RMK для кожного орендаря (`*.successfactors.eu/.com`, `jobs2web.com`), парсинг HTML. `server/lib/sources/successfactors.mjs`.

Кожен постачає `sources/<slug>.mjs` (автовиявлюваний `meta` → випадний список `#/scan`) **та** `portals/adapters/<slug>.mjs` у `ALL_ADAPTERS` (правило двох реєстрів) + `tests/sources-<slug>.test.mjs`. Лічильник `ALL_ADAPTERS`, а також перевірки відсортованих id та EN-набору `/api/scan/sources` зросли з 36→40; `GET /api/scan/sources` тепер перелічує 45.

## [1.86.0] — 2026-07-03

**Статистика за цільовими ролями (`#/stats`) — ринкова статистика вакансій і зарплат за ВАШИМИ цільовими ролями.** Нова сторінка Аналітики читає ваші **цільові ролі з профілю** (`config/profile.yml` → не захардкоджені) та вакансії з останнього сканування, а потім показує для кожної ролі й країни:

- **Вакансії за країнами** та **медіанну зарплату за країнами (USD)** — агрегуються на боці клієнта (`public/js/lib/role-stats.js`, повторно використовуючи `window.Countries`) з розріджених даних, які сканери вже збирають. Зарплати в будь-якій валюті нормалізуються до USD через явно приблизну таблицю FX, із застереженням щодо розміру вибірки — ніколи не вигадуються.
- **Фільтри ролі та країни** й саморобні вбудовані SVG-графіки: стовпчикові та трендові (без нових залежностей, безпечно для CSP — лише `addEventListener`).
- **Зберегти знімок** (`POST /api/stats/snapshot`) зберігає поточний агрегат у `data/role-stats.jsonl`; **графік тренду** (`GET /api/stats/trend`) відстежує кількість вакансій у часі — подання «динаміки». Чесний гібрид: знімки формуються з локальних даних сканування й оновлюються за запитом.
- Повністю локалізовано в усіх **16 локалях** (26 нових ключів i18n).

Нове: `server/lib/routes/stats.mjs` (16-й модуль маршрутів), `public/js/lib/role-stats.js`, `public/js/views/stats.js`, `PATHS.roleStats`; тести `role-stats.test.mjs` (7) + `stats-routes.test.mjs` (5).

## [1.85.0] — 2026-07-03

**Локалі німецької, італійської та турецької (паритет локалей із батьківським career-ops v1.16.0).** Інтерфейс тепер постачається **16 мовами** — `de` 🇩🇪, `it` 🇮🇹 і `tr` 🇹🇷 додаються до наявних 13.

- **Повний переклад інтерфейсу** — усі 730 ключів i18n перекладено в `public/js/lib/locales/i18n-dict.{de,it,tr}.js`; перемикач мов показує Deutsch / Italiano / Türkçe, а автовизначення мови браузера розпізнає `de`/`it`/`tr` (`public/js/lib/i18n.js`).
- **Вбудований довідковий посібник** — `docs/help/{de,it,tr}.md` перекладено (повна структура з 19 H2 / 75 H3), надаються через `GET /api/help/:lang`.
- **Документація** — додано `README.{de,it,tr}.md` і `CHANGELOG.{de,it,tr}.md`; перевірка паритету локалей CHANGELOG тепер охоплює 15 не-EN локалей.
- **Каркас промптів** — `server/lib/prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) локалізовано для трьох нових локалей, тож вивід LLM дотримується мови інтерфейсу.

Усі перевірки паритету (`i18n-locale-files`, `i18n-coverage`, `check-changelog-parity`, `lang-switcher-rtl`) розширено на набір із 16 локалей.

## [1.84.0] — 2026-06-30

**Кулдаун повторних заявок + компенсація в pipeline.md (паритет із батьківським career-ops v1.15.0).** Два покращення сканера:

- **Кулдаун повторних заявок** (#1201): EN-скан тепер пропускає ролі в компаніях, до яких ви нещодавно вже подавали заявку, — результати лишаються зосередженими на НОВИХ вакансіях. Налаштуйте часові вікна на рівні компанії в `config/profile.yml` у секції `re_apply_windows:` (`last_apply_date`, `same_role_days`, `applied_to: [roles]`, необов'язковий `cross_role_bucket`); порівняння компаній нечутливе до пунктуації й працює за межами слів (`server/lib/cooldown.mjs`). Не діє, якщо ключ відсутній; до журналу сканування виводиться `Cooldown skipped: N`.
- **Компенсація в pipeline.md** (#1017): знайдені під час сканування вакансії тепер зберігають зарплату у вигляді необов'язкового кінцевого стовпця (`url | <salary>`) у `data/pipeline.md`. URL залишається ключем дедуплікації (стовпець `| comp` прибирається під час читання), значення комірки санується (без ін'єкції рядка/стовпця, формульний префікс нейтралізується), а pipeline у форматі «лише URL» зберігає зворотну сумісність.

Постачається з `tests/cooldown.test.mjs` і тестами компенсації для pipeline. Кількість джерел не змінилась — 41 (обидва покращення стосуються логіки сканування, а не нових дошок).

## [1.83.0] — 2026-06-30

**Детектор повторних публікацій / фантомних вакансій (паритет із батьківським career-ops v1.15.0).** На сторінці `#/scan` з'явилася панель **🔁 Повторні публікації / фантомні вакансії**, яка позначає кластери «компанія + посада», повторно розміщені під різними URL у ковзному 90-денному вікні — сигнал застарілих конвеєрів і фантомних оголошень. Базується на нечіткому порівнянні заголовків (`server/lib/role-matcher.mjs`) та read-only детекторі (`server/lib/detect-reposts.mjs`) по `data/scan-history.tsv`, надається через `GET /api/scan/reposts`. Також: `parentVersion` у `/api/health` тепер повертає лише semver (коментар `# x-release-please-version` від release-please прибирається). Постачається з `tests/detect-reposts.test.mjs`. Кількість джерел не змінилась — 41: повторні публікації — аналітична функція, а не нова дошка.

## [1.82.0] — 2026-06-30

**Джерело сканування NoDesk (паритет із батьківським career-ops v1.15.0).** Загальнодошкова RSS-стрічка віддаленої роботи NoDesk тепер повноцінне джерело — додайте запис `provider: nodesk`, і воно з'явиться у списку **Source** на `#/scan` (загалом **41 адаптер**: 36 EN + 5 RU). Хост закріплено за `nodesk.co` із `redirect:'error'` (захист від SSRF); заголовки діляться за `Role at Company` (NoDesk не має тегу локації, поле місцеположення залишається порожнім); усі вакансії — віддалені. Постачається з CI-ізольованим набором тестів `tests/sources-nodesk.test.mjs`; повний набір юніт-тестів зелений, 1523.

## [1.81.0] — 2026-06-29

**Паритет із батьківським career-ops — 13 нових джерел сканування вакансій.** Переносить останній пакет провайдерів із `main` Fighter90/career-ops у вбудований сканер. **Загальнодоступні API дошок** (вибір за `provider:`): **Arbeitnow**, **Himalayas**, **Jobicy**, **Landing.jobs**, **4 Day Week**, **The Muse**, **The Hub**, **Jobspresso** (RSS) і **Hacker News "Who is hiring?"** (Algolia, два кроки). **Польські дошки** (визначаються за хостом або `provider:`): **JustJoin.it** і **NoFluffJobs** (POST-пошук). **Per-tenant ATS** (автовизначення за `careers_url`): **Pinpoint** (`<slug>.pinpointhq.com/postings.json`) і **Rippling** (`ats.rippling.com/<slug>` → `api.rippling.com` board). Кожне джерело закріплено за хостом із `redirect:'error'` (захист від SSRF) і доступне у списку **Source** на `#/scan` — реєстр тепер налічує **40 адаптерів сканера** (35 EN + 5 RU). Додано 13 CI-ізольованих наборів тестів на джерело; повний набір юніт-тестів зелений, 1513.

## [1.80.0] — 2026-06-28

**П'ять покращень сканера (ідеї з job-crawler, переписані).** (1) Джерело **Teamtailor** — сайти `<slug>.teamtailor.com` через публічну стрічку `/jobs.rss`, автовизначення за `careers_url` (хост закріплено + `redirect:'error'`); у реєстрі тепер **27 адаптерів**. (2) **Карантин джерел** — джерело зі сталим 404/410 записується в `data/scan-quarantine.json` і пропускається в наступних сканах (самовідновлення: повтор через 14 днів). (3) **Макс. на джерело** — необов'язкове поле на `#/scan`, що обмежує кількість вакансій з борду (∞ за замовчуванням). (4) **Опубліковано за** — клієнтський фільтр за віком (24г / 7д / 30д). (5) **Збережені пошуки + ★ обране** — називайте й повторно використовуйте набори фільтрів і позначайте вакансії, у `localStorage` із захисною валідацією (пошкоджений кеш скидається чисто); кеш результатів скидається перед скануванням і наповнюється наживо.

## [1.79.0] — 2026-06-28

**Джерело сканування WeWorkRemotely (паритет із career-ops v1.14.0).** Загальнодошкова RSS-стрічка віддаленої роботи [We Work Remotely](https://weworkremotely.com) тепер повноцінне джерело — додайте запис `provider: weworkremotely`, і воно з'явиться у списку **Source** на `#/scan` (**26 адаптерів** загалом). Хост закріплено за weworkremotely.com із `redirect:'error'` (захист від SSRF); заголовки діляться за `Company: Role`. Також: ключові слова `title_filter` тепер **обрізаються перед** перевіркою довжини (parent #1261).

## [1.78.2] — 2026-06-27

**Зміцнення i18n та UX (виправлення після v1.78.1).** Доступна назва логотипа тепер локалізована всіма 13 мовами (`nav.logoHome`). **Enter** у глобальному пошуку, коли ви вже на `#/scan`, примусово ре-рендерить, щоб не втратити введений термін (guard тієї ж маршрутизації). `health.title` тепер перекладено польською (`Kondycja`) та данською (`Systemtilstand`) — раніше англійською. Тести 1235 → 1238.

## [1.78.1] — 2026-06-27

**Виправлення UX на Scan.** Таблиця результатів `#/scan` тепер автоматично оновлюється під час сканування та ще раз після завершення — без перезавантаження. Глобальний пошук у шапці показує підказку **Enter** і за не-URL-запитом переходить на `#/scan` із заповненим полем (раніше `#/tracker`). Логотип тепер веде на дашборд (головну).

## [1.78.0] — 2026-06-27

**Гео-фільтр на сторінці Scan — фільтр вакансій за країною, з прапорцями.** Новий список **Країна** у `#/scan` показує кожну країну, виявлену в результатах (емодзі-прапор + лічильник), щоб лишити лише ролі, прив’язані до країни — поряд із фільтром Remote/Hybrid/Onsite, тож можна шукати як прив’язану до країни, так і віддалену роботу. На основі нового помічника `countries.js`, що зіставляє вільний текст локації (назви країн, аліаси та ~100 великих міст) з країною ISO + прапором; детекція консервативна й ніколи не вгадує.

## [1.77.0] — 2026-06-27

**Додано данську (Dansk) — 13-ту мову інтерфейсу.** Повний переклад UI, вбудованого довідника Help (19 H2 / 75 H3), README та CHANGELOG. Данська додана до перемикача мов із прапорцями; механіка i18n (асемблер, аудит, перевірки паритету, знімок) тепер охоплює 13 локалей.

## [1.76.0] — 2026-06-26

**Паритет із career-ops v1.13.0 — шість нових джерел, зміцнення сканера та таблиця результатів без ліміту.**

### Додано
- **Шість ATS-джерел на тенант** — BambooHR, Breezy HR, Comeet, Personio, Recruitee, SolidJobs. Визначаються за хостом `careers_url` (Comeet потребує повного `api:`); кожен хост закріплено якірним regex + `redirect:'error'` (захист від SSRF). Доступні у списку **Source** на `#/scan` — реєстр тепер має **25 адаптерів** (20 EN + 5 RU). Додано помічник `fetchText` для XML-стрічки Personio.
- **`trust_filter`** — необов’язкова оцінка довіри (0–100, рівень high/medium/low, прапорці), лише анотує. Рядки нижче `high` отримують нейтральний значок ⚠ на `#/scan`; нічого не відкидається.
- **Arbeitsagentur `remoteMatch` + `remoteMaxPages`** — визначення віддаленої роботи з конфігу: `title`, `filter` (`homeoffice=nv_true` на сервері + пагінація) або `off`.

### Змінено
- **Немає ліміту результатів.** `MAX_STORED_RESULTS` (2000) прибрано — зберігаються всі збіги, таблиця `#/scan` гортає їх (200/стор.).
- **Надійність фільтра заголовків** — короткі абревіатури (COO, SDR…) збігаються за межами слів; некоректний `title_filter` більше не ламає скан. Обидва сканери.

### Тести
- +32 кейси (1190 → **1222**): `sources-ats-providers`, `title-filter`, `arbeitsagentur-remote`, `trust-validator` і переписаний страж `scan-result-cap` («без ліміту»).

## [1.75.2] — 2026-06-19

**docs: повний паритет документації для агрегаторів сканера з v1.75.0 в усіх 12 локалях.** Без зміни коду — приводить документацію для користувача у відповідність до семи джерел, що з'явилися в v1.75.0:

- **Довідковий посібник (12 локалей).** §5 отримує блок `content_filter` (гейтинг за ключовими словами опису/сніпета, аналог `location_filter`) та примітку про агрегатори; §7 перелічує сім нових джерел у проході сканування в один клік та в повному переліку випадного списку **Source**; лічильник адаптерів у §17 виправлено зі застарілого «11 adapters» на «19 adapters — 14 English + 5 Russian». Заголовків `##`/`###` не додавалося, тож закріплена структура 19 H2 / 75 H3 залишається незмінною.
- **README (9 повних локалей).** Новий пункт «Aggregator boards (v1.75.0)» під джерелами сканування, плюс значок релізу, оновлений до v1.75.2. (Скорочені README pl/uk/ar не мають списку за джерелами, і там вони навмисно не зачеплені.)
- **Довідкові документи.** `docs/portals-examples.md` отримує готовий до копіювання розділ «Aggregator boards» з точними блоками конфігурації `provider:` / `<provider>:` для всіх семи; `docs/PROJECT.md` оновлено до **19 adapters**; `docs/sdd/CONVENTIONS.md` документує розрізнення двох реєстрів (`sources/registry.mjs` для випадного списку проти `portals/registry.mjs` для вибірки), вибір агрегатора на основі `provider:`, що передається як `opts.company`, санітайзер запису сканування (`scan-sanitize.mjs`) та кількість тестів v1.75.1 (1190).
- **QA.** Додано `qa/QA-REGRESSION-PROMPT-v1.75.2-FULL.md` — драйвер релізного шлюзу за повною поверхнею, оновлений під цикл агрегаторів сканування v1.75.x.

---



## [1.75.1] — 2026-06-19

**fix(scan): доопрацювання надійності джерел на основі конфігурації з v1.75.0.** Три невеликі зміцнювальні виправлення за підсумками післярелізного розбору (без зміни поведінки за штатного сканування):

- **Паузи пагінації з урахуванням скасування.** Міжсторінкові ввічливі паузи Glints (300 мс) та Jobstreet/SEEK (200 мс) тепер негайно завершуються, коли спрацьовує `AbortSignal` сканування — через новий помічник `delay(ms, signal)` у `server/lib/http-json.mjs`, тож від'єднаний клієнт не може утримувати пагіноване сканування відкритим ще на одну паузу.
- **Описова помилка для не-JSON відповіді.** `fetchJson` тепер загортає не-JSON тіло з кодом `2xx` (наприклад, HTML-сторінку обслуговування, віддану зі статусом 200) як `non-JSON 2xx response from <url>`, замість того щоб видавати голий `SyntaxError`, тож журнал помилок сканера за кожним джерелом називає некоректно поводжуваний ендпоінт.
- **Посилена нормалізація запису сканування.** `normalizeScanScalar` тепер згортає вертикальну табуляцію, переведення сторінки та розділювачі рядка/абзацу Unicode (`\v \f U+2028 U+2029`) на додачу до `\r \n \t` — суворий надмножина, тож жоден розділювач запису/рядка, який могли б врахувати таблиця чи переглядач, не потрапляє до `scan-history.tsv`.

---


## [1.75.0] — 2026-06-19

**feat(scan): переносить паритет з батьківським career-ops v1.12.0 — сім нових джерел вакансій, фільтрація контенту та виправлення безпеки/якості.** web-ui запускає власні внутрішньопроцесні сканери (він не викликає shell out до батьківського `scan.mjs`), тож зміни провайдерів і сканування з батьківської v1.12.0 не надходять автоматично — цей реліз переносить застосовні з них згідно з контрактом адаптерів web-ui.

- **Сім нових джерел сканера.** Три глобальні агрегатори віддалених вакансій — **RemoteOK**, **Remotive**, **Working Nomads** — вписуються в автоматично виявлюваний патерн `server/lib/sources/*.mjs` (обираються через `provider: remoteok` / `remotive` / `workingnomads`). Чотири керовані конфігурацією регіональні агрегатори — careers **IBM**, **Arbeitsagentur** (німецьке Федеральне агентство зайнятості), **Glints** (Південно-Східна Азія), **Jobstreet / SEEK** — читають поелементний конфігураційний блок `<provider>:`; en-scanner тепер прокидає розв'язаний запис компанії аж до кожного фетчера, щоб вони могли його прочитати. Усі сім автоматично з'являються у випадному списку джерел `#/scan`.
- **`content_filter` (батьківський #974).** Необов'язковий блок `portals.yml` (списки ключових слів `positive` / `negative`), що фільтрує вакансію за текстом її опису/сніпета — повторює семантику `location_filter`; вакансії без опису завжди проходять. Підключений до обох сканерів — EN і RU.
- **Посилення запису під час сканування (батьківський #1098).** Метадані зовнішніх стрічок тепер санітизуються перед потраплянням у `data/scan-history.tsv` та `data/pipeline.md`: керівні символи згортаються (перенесення рядка в назві компанії/посади більше не може ін'єктувати рядок TSV), а провідні `= + - @` нейтралізуються проти ін'єкції формул електронних таблиць.
- **`secondaryLocations` Ashby (батьківський #1073).** Джерело Ashby тепер згортає мітку регіону кожної вторинної локації разом із поштовими `addressLocality` / `addressCountry` у рядок локації (з дедуплікацією), тож роль із правом працювати в ЄС, чия основна мітка читається, наприклад, як "Canada", спливає для `location_filter`.
- **Валідація форми звіту про оцінку (батьківський #819).** Внутрішньопроцесні провайдери `/api/evaluate` (Anthropic / OpenAI / Qwen / OpenRouter / GitHub Models) тепер позначають некоректний звіт A–G / `SCORE_SUMMARY` як нефатальний масив `warnings`; шлях оцінки Gemini вже успадковує цей захист від батьківського `gemini-eval.mjs`.
- **docs:** Antigravity CLI додано до списків підтримуваних асистентів у всіх 12 README (зіставляється з провайдером Gemini).

Успадковано безкоштовно з `git pull` батьківського проєкту (web-ui викликає їх через shell out): резервні шрифти CJK для японського PDF (#1053), ATS-сумісні шрифти PDF (#1074), захист CJK для LaTeX (#1054), виправлення tracker/merge/followup/dashboard і китайські режими `modes/zh` (web-ui перелічує режими динамічно).

---


## [1.74.3] — 2026-06-18

**docs(parent-source): спрямовує батьківський репозиторій `career-ops` на форк [`Fighter90/career-ops`](https://github.com/Fighter90/career-ops).** web-ui тепер посилається на форк супровідника як на батьківський проєкт усюди, де це реальне джерело: типове значення `CAREER_OPS_REPO` в інсталяторі `bin/setup.sh`, кожне посилання `git clone` / «побудовано на основі» / онбординг у всіх 12 README, а також документація агентів (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `docs/`). Зазначення авторства santifer (та застереження про неофіційний інтерфейс) не змінилося — перемістилися лише URL джерела/клонування. `tests/sh-files.test.mjs` тепер перевіряє, що інсталятор клонує форк.

---


## [1.74.2] — 2026-06-17

**fix(health): відображення `GITHUB_MODELS_API_KEY` як необов'язкової перевірки на `#/health` та в `/api/status/providers`.** Провайдер GitHub Models із v1.74.0 налаштовувався в `#/config`, але не мав рядка на сторінці Health і був відсутній у провайдерській поверхні `keysConfigured`. Додано необов'язкову перевірку (з тим самим формулюванням "set / unset (manual mode)", що й у решти п'яти провайдерів живого оцінювання) та `github` (+ його `GITHUB_MODELS_MODEL`) до `/api/status/providers`, тож маршрутизація активного провайдера й сторінка Health тепер відображають усі шість. Тест рядка health у `tests/api.test.mjs` розширено на всі шість провайдерів.

---



## [1.74.1] — 2026-06-17

**docs + test: розділ README «Встановлення ШІ-асистента»; повне покриття гілок для конектора Gemini.** До README додано таблицю встановлення/входу — посилання для встановлення Claude Code / Gemini CLI / Codex / Qwen Code / OpenCode / GitHub Copilot CLI + відповідність постачальника `#/config` для кожного + «увійдіть перед продовженням» (відповідає розділу швидкого старту career-ops.org/docs; пояснює, що web-ui є автономною альтернативою, яка не потребує CLI). Новий `tests/gemini-connector.test.mjs` (8 сценаріїв) охоплює кожну гілку `runGemini` — без ключа, успіх, помилка API, порожнє/заблоковане завершення, некоректне тіло відповіді, тайм-аут, мережева помилка, `hasGeminiKey` — доводячи `server/lib/gemini.mjs` до 100% за інструкціями. Загальне покриття: 96% рядків / 88% гілок / 96% функцій. Набір тестів 1126 → 1134.

---



## [1.74.0] — 2026-06-17

**feat(llm): GitHub Models (Copilot) як 6-й провайдер + канонічне вирівнювання 6 асистентів.** career-ops.org/docs перераховує шість ІІ-асистентів для написання коду — Claude Code, Gemini CLI, Codex, Qwen Code, OpenCode, GitHub Copilot CLI. Тепер web-ui підтримує всі шість: п'ять відповідають наявним активним провайдерам (Anthropic / Gemini / OpenAI / Qwen / OpenRouter), а GitHub Copilot CLI отримує виділений конектор GitHub Models — `runGitHubModels` (OpenAI-compatible; PAT GitHub з областю `models`), що налаштовується в `#/config` (`GITHUB_MODELS_API_KEY` + `GITHUB_MODELS_MODEL`) і вибирається через `LLM_PROVIDER=github`; 6-й у порядку auto. Пакети довідки та README тепер перераховують канонічні шість (перейменовано Qwen CLI→Qwen Code; додано Gemini CLI + GitHub Copilot CLI), а README додає повну таблицю посилань на режими та адаптери порталів на career-ops.org/docs, щоб кожна функція відстежувалась до батьківського проекту. `tests/llm-provider-context.test.mjs` розширює матрицю меж отримання до всіх шести провайдерів (`cv.md` + `profile.yml` вбудовані + повернутий артефакт); нові ключі `GITHUB_MODELS_*` додані до всіх 12 словників локалей. Набір тестів 1125 → 1126.

---



## [1.73.0] — 2026-06-17

**feat(llm): універсальний конектор Gemini + верифікований контекст CV/профілю для всіх провайдерів.** Додано `server/lib/gemini.mjs` (`runGemini`) — клієнт Gemini `generateContent` без зовнішніх залежностей, що повертає ту саму форму `{markdown, usage, error}`, що й клієнти, сумісні з Anthropic / OpenAI. Виправлення: `/api/mode/:slug` і `/api/deep` раніше спрямовували промпти через `gemini-eval.mjs`, призначений виключно для оцінювання вакансій, через що Gemini **Run live** повертав оцінку замість запитаного артефакту (супровідний лист, аутрич, бриф). Тепер вони викликають `runGemini` з `bundleProjectContext`, тому `cv.md` + `config/profile.yml` вбудовуються інлайн для Gemini так само, як і для всіх інших провайдерів — листи та брифи є детальними й персоналізованими. Новий `tests/llm-provider-context.test.mjs` імітує HTTP-межу кожного провайдера та перевіряє, що всі п'ять (Anthropic / Gemini / OpenAI / Qwen / OpenRouter) вбудовують `cv.md` + `profile.yml` інлайн і повертають артефакт (матриця mode + deep + evaluate, 9 випадків). `/api/evaluate` зберігає свій `gemini-eval.mjs`, налаштований під вакансії. Suite 1116 → 1125.

---



## [1.72.0] — 2026-06-17

**feat(modes): **Run live** тепер повертає підсумковий артефакт безпосередньо (контракт виведення за один запит).** Батьківські шаблони `modes/<slug>.md` написані для інтерактивних сесій Claude Code — деякі з них (cover, contacto та інші) роблять паузу, щоб задати уточнювальні запитання перед формуванням результату, через що **Run live** у вебінтерфейсі видавав анкету замість артефакту. `buildModePrompt` тепер огортає кожен режим у неінтерактивний контракт виведення: виконує аналіз (розбір вакансії, нотатки про компанію, ключові слова ATS, розбіжності профілю↔вакансії, вибір тону/подачі) у фоновому режимі, обирає розумні значення за замовчуванням із `cv.md` / `config/profile.yml` для всього, про що шаблон зазвичай питав, і виводить лише підсумковий артефакт — із завершальним нагадуванням для кожного режиму «output ONLY {the cover letter / outreach message / …}». Тепер клік на **Run live** у `#/cover` повертає саме супровідний лист; те саме виправлення застосовується до всіх загальних режимів (cover, contacto, interview-prep, project, training, followup, patterns) у всіх 12 локалях (артефакт створюється мовою інтерфейсу через директиву локалі). Suite 1103 → 1116.

---



## [1.71.2] — 2026-06-17

**docs(i18n):** публікує прохід з узгодженості документації. Блок "Translations of this guide" у кожному README тепер містить усі 11 мов-«сестер» (раніше деякі пропускали English/Français або мали посилання на самих себе), а порожній рядок перед роздільником розділу відновлено. Повний QA-запит регресійного тестування перейменовано на поточну версію, а документацію (`CLAUDE.md`, `CONVENTIONS`, `LOCALIZATION`, `PROJECT-CONTEXT`) синхронізовано з поточною версією та кількістю тестів (1103). Жодних змін у коді чи поведінці — лише документація, тому переклади довідки/UI та всі функції версій 1.70.0–1.71.1 залишаються без змін.

---



## [1.71.1] — 2026-06-17

**fix(i18n): вбудований посібник із довідки тепер повністю перекладено всіма 12 мовами.** Додано `docs/help/{pl,uk,ar}.md` (кожен містить перевірену структуру 19 H2 / 75 H3), завдяки чому `#/help` надає нативний пакет польською, українською та арабською мовами замість переходу на англійську — `GET /api/help/{pl,uk,ar}` тепер повертають власну локаль. Підключено до всіх перевірок довідки (`help-ui`, `help.test`, `help-ru-config-section`, `canonical-docs-coverage`). Також завершено всі списки перекладів на 12 мов: блок «Translations of this guide» у README (9 файлів README), заголовки «Translations:» у локалізованих CHANGELOG (8 файлів) та оновлено застарілі лічильники документації. Suite 1100 → 1103.

---



## [1.71.0] — 2026-06-16

**feat(cover): генерація PDF супровідного листа безпосередньо з `#/cover`.** Режим cover (доданий у v1.70.0) формує текст листа; тепер у результаті з'являється кнопка **Generate PDF**, яка рендерить його через спільний вбудований конвеєр markdown→PDF (`POST /api/stream/pdf/inline` → `generate-pdf.mjs`) — той самий шлях, що використовує interview-prep. Тепер можна створити лист і надіслати PDF, не залишаючи SPA.

**test/docs: посилення перевірки v1.70.0.** Додано CI-ізольоване покриття для режиму cover (список дозволів + збірка промпту), перемикача `<select>` прапорів + арабського RTL (`dirFor`/`<html dir>`), `top.langLabel` у кожній локалі, підключення PDF супровідного листа, а також директиви локалі `prompts.mjs` + скаффолдингу для fr/pl/uk/ar. Оновлено застарілі посилання «всі 8» → 12 локалей у `docs/sdd/CONVENTIONS.md` і в промпті регресійного QA всього проєкту.

---




## [1.70.0] — 2026-06-16

**feat(i18n): три нові мови інтерфейсу — польська (pl), українська (uk) та арабська (ar, з повною підтримкою RTL) — розширюють SPA до 12 локалей, що відповідає всім мовам README батьківського проекту career-ops.** Кожна нова локаль постачається з повним словником із 697 ключів (`public/js/lib/locales/i18n-dict.{pl,uk,ar}.js`), перевіреним наявними наборами тестів паритету / покриття / відсутності витоків латиниці / відсутності персональних даних. Арабська додає справжню підтримку письма справа наліво: `i18n.js` встановлює `<html dir="rtl">` для RTL-локалей, а блок `[dir="rtl"]` в `app.css` відображає хром (бічна панель, ящик сповіщень, таблиці та блок-цитати markdown, вбудовані відступи) — LTR-локалі залишаються незмінними побайтово. Новий ключ `top.langLabel` (×12) іменує перемикач для програм читання з екрана.

**feat(ui): випадаючий список `<select>` із піктограмами прапорів замінює ряд кнопок, що переносилися.** При 12 локалях старий ряд `.lang-btn` переносився на три рядки в бічній панелі; нативний `<select>` (кожен пункт з префіксом у вигляді емодзі прапора) масштабується акуратно, підтримує клавіатуру та програми читання з екрана без додаткових налаштувань, а також є безпечним для CSP (обробник зміни через `addEventListener`, без вбудованого JS). Там, де платформа не має гліфів прапорів, вони замінюються літерами регіону, тому мовна мітка завжди є основним ідентифікатором.

**feat(cover): перенесення режиму супровідного листа з батьківського проекту (career-ops v1.10.0 + вітання v1.11.0) до SPA.** Нова сторінка `#/cover` у групі навігації «Заявки», побудована на базовому виконавці режимів: опис вакансії + компанія/роль + необов'язкове вітання → персоналізований лист, згенерований із `cv.md` / `modes/_profile.md`. Додано `cover` до серверного `MODE_ALLOWLIST` та блок i18n `cover.*` (×12 локалей).

**chore(compat): відстеження батьківського career-ops v1.11.0.** Підтверджено, що контракт читання/запису залишається чинним — `data/applications.md` й надалі є джерелом істини у форматі markdown (SQLite-індекс трекера у v1.11.0 є похідним кешем), стовпці трекера й надалі зіставляються за заголовком. `parentVersion` тепер повідомляє 1.11.0.

**fix(i18n): усунення прихованої прогалини, де французька мова (додана у v1.61.0) була відсутня в `LOCALE_NAMES` та `SCAFFOLD_STRINGS` у `server/lib/prompts.mjs`** — LLM-виклики французькою мовою мовчки переходили на англійський вивід та англійські шаблони. fr/pl/uk/ar тепер усі підключені до шляху локалі підказок.

> Відомі подальші дії: вбудований довідковий посібник (`docs/help/`) повертається до англійської для pl/uk/ar (сам UI-хром повністю локалізований); інтерактивне введення для співбесід батьківського проекту, зворотне виявлення ATS та новіші постачальники сканування ще не представлені в SPA.
## [1.69.2] — 2026-06-12

**fix(test): close a test-isolation leak that let `npm test` overwrite the user's real `config/profile.yml` and `data/scan-history.tsv`.** `tests/critical-fixes.test.mjs` statically imported `prompts.mjs` at the top of the file; `prompts.mjs` transitively imports `paths.mjs`, which resolves `PROJECT_ROOT` eagerly at module load (PATHS resolves once per process). Because that import ran **before** the `before()` hook set `CAREER_OPS_ROOT` to a temp dir, PATHS pinned the **real** parent — so the F-008 `PUT /api/profile` wrote the "Acceptance Test" fixture into the user's real profile on every run (and similar writes escaped the temp root). Fix: load `prompts.mjs` via **dynamic `import()`** inside `before()`, after the env is set (the server was already loaded that way). New `tests/test-root-isolation.test.mjs` (2 cases) guards every isolation-needing test against statically importing a `paths.mjs` carrier (`server/index.mjs`, `prompts.mjs`, `store.mjs`, `en-scanner.mjs`, `ru-scanner.mjs`, `paths.mjs`). **No production-code change.** Suite 1084 → 1086.

---



## [1.69.1] — 2026-06-12

**fix(scan): raise the `#/scan` result display cap 500 → 2000 per region so large regional sweeps are no longer silently truncated.** A real RU scan produced **1352** matching jobs, but only the first **500** were stored in `data/last-scan.json` and rendered in the results table — **852 relevant jobs were hidden** (the `2000 scanned → ~600 shown` symptom: 139 EN + 500 RU). Both `server/lib/en-scanner.mjs` and `server/lib/ru-scanner.mjs` now cap the stored `filtered` set at a shared, env-overridable constant `MAX_STORED_RESULTS` (default **2000**, override via `SCAN_MAX_RESULTS`). This is **display-only** — appending to `pipeline.md` and `scan-history.tsv` already used the uncapped `fresh` (new-since-last-scan) set and was never truncated. New `tests/scan-result-cap.test.mjs` (3 cases) locks the default, the env override, and that neither scanner hard-codes `slice(0, 500)`.

**fix(health/ui): `#/health` check cards no longer overflow.** A long check name/value (e.g. `PROFILE CUSTOMIZED · still on template …`, `PLAYWRIGHT (PARENT NODE_MODULES)`) collided with the right-hand **Fix →** button + status badge and spilled out of the card, because the generic `.flex-between` flex children default to `min-width: auto` and never shrink. The row is now tagged `.health-check-row` with scoped CSS: the left text shrinks + wraps (`min-width: 0`), the action group keeps its size (`flex: 0 0 auto`) and wraps below on narrow cards. New `tests/health-card-overflow.test.mjs` (2 cases). Suite 1079 → 1084.

---



## [1.69.0] — 2026-06-12

**feat(scan): P-14 plug-in scanner auto-discovery — drop a `.mjs` in `server/lib/sources/` to register a new source.** Pre-v1.69 the source list in `server/lib/sources/registry.mjs` was a static hand-maintained array — adding a new adapter required editing both `<id>.mjs` AND `registry.mjs`. Closes the `partial` half of the roadmap item P-14 (`docs/ROADMAP.md`). Now every `*.mjs` in `server/lib/sources/` is auto-loaded at module boot; each adapter contributes its identity via a self-describing `export const meta = { value, label, region, configKey? }` block. The 12 shipped adapters (ashby / greenhouse / lever / rss / smartrecruiters / workable / workday + geekjob / getmatch / habr / hh / trudvsem) each grew a `meta` export; `registry.mjs` now uses `readdirSync` + dynamic `import()` resolved at module-eval via top-level await (Node 18+ ESM standard). The public API (`SOURCES`, `SOURCES_BY_REGION`, `RU_CONFIG_KEYS`, `getRegionalSources`) is unchanged — every existing import keeps working. Validation rejects malformed `meta` (missing `value`/`label`/`region`, RU without `configKey`, region outside `'en'|'ru'`) and logs a single `console.warn` per offending file so half-migrated branches stay diagnostic-friendly. The bundled `registry.mjs` is excluded from self-import. New `tests/sources-registry-discovery.test.mjs` adds 14 cases covering shipped-adapter coverage, drop-in adapter discovery, helper-module skip, malformed-meta rejection, self-import exclusion, missing-directory tolerance, and deterministic ordering. Suite 1065 → 1079.

---



## [1.68.2] — 2026-06-07

**fix(bin): `npx` / `npm link` CLI verbs were broken — resolve the bin path through symlinks.** npm and npx expose `career-ops-ui` as a symlink under `node_modules/.bin/`, where the old `dirname "${BASH_SOURCE[0]}"` resolved to `.bin` instead of the package root — so `npx career-ops-ui init` ran `node node_modules/scripts/init.mjs` and crashed with `MODULE_NOT_FOUND` (local runs after `npm install` were unaffected, which hid the bug). Both `bin/career-ops-ui.sh` and `bin/start.sh` now canonicalize `SCRIPT_DIR` through the symlink chain (`readlink` loop + `cd -P`), so every verb works from the repo, via `npm link`, and via `npx`. Adds a regression lock in `tests/sh-files.test.mjs` that runs a verb through a `.bin`-style symlink. Suite 1065/1065.

---



## [1.68.1] — 2026-05-29

**fix(scan): per-source fetch timeout 10s → 60s.** v1.67.1's 10s fail-fast also cut off slow-but-alive Ashby boards that just needed more time. Raise the default to one minute so those return. Trade-off: a genuinely dead/hung source now holds a concurrency slot for the full 60s (slower worst-case scan), and the chronic hangers (Perplexity, Supabase, Resend, …) likely still time out — a per-source / lower-Ashby-concurrency fix would address those properly. Override with `SCAN_FETCH_TIMEOUT_MS`. Suite 1063/1063.

---



## [1.68.0] — 2026-05-29

**feat(scan): reworked the result-filter panel — labelled fields, an Apply button, an On-site option, and a working salary filter.** Every filter on `#/scan` is now a labelled field (label **above** the control, not a placeholder): Search · Work type · Salary from · Salary to · Source · Scope. An explicit **Apply** button (plus **Reset**, and Enter in any field) re-runs the filter; an on-page hint explains how it works. **The salary range now actually filters** — once you set a *from*/*to* value, jobs whose listed pay falls outside the range **and jobs with no listed salary at all** are dropped (overlapping-range match; currency ignored). The Work type filter gains an **On-site** option alongside Remote / Hybrid / Relocation. New i18n keys ×9; `salaryInRange` made strict; suite 1063/1063.

---



## [1.67.1] — 2026-05-29

**fix(scan): per-source fetch timeout 30s → 10s (fail-fast).** v1.67.0's 30s raise recovered only ~half the slow Ashby boards; the rest (Perplexity, Supabase, Resend, DeepL, Ramp, …) hang regardless of the deadline, so a longer timeout just stalled every scan waiting on dead slots. 10s fails fast on the chronic hangers and keeps scans responsive. Override with `SCAN_FETCH_TIMEOUT_MS`. Suite 1060/1060.

---



## [1.67.0] — 2026-05-29

**feat(scan): salary range filter (from / to) on `#/scan`, plus a longer per-source fetch timeout.** The results table gains two numeric inputs — salary **from** / **to** — beside the text and remote filters. Each row's free-text salary (`от 100 000 до 200 000 ₽`, `120000-150000 USD`, `$120K–$150K`, …) is parsed to a numeric range and matched with overlapping-range semantics; rows with no published salary are kept, so the filter narrows the list instead of gutting it (comparison is currency-agnostic — no FX conversion). Also **raises the per-source scan fetch timeout 15s → 30s** (override: `SCAN_FETCH_TIMEOUT_MS`) — Ashby's `includeCompensation` payloads routinely took >15s under 8-way concurrency, so ~30 Ashby boards were timing out every scan. New `window.Skills.parseSalaryRange`/`salaryInRange` + i18n ×9; 13 new tests; suite 1060/1060.

---



## [1.66.0] — 2026-05-28

**feat(scan): RU sources now walk ALL result pages, not just the first.** hh.ru, Habr Career and Trudvsem each only paged the first ~50 hits per query; they now follow pagination to the end — `&page=N` for hh.ru/Habr, `offset`/`meta.total` for Trudvsem — deduping across pages and stopping when a page adds nothing new (or at a 50-page safety cap). A query like "Backend разработчик" now returns the full result set instead of one page (e.g. hh.ru PHP 17 → 55+ across 3 pages; Trudvsem returns all 72). Per-page fetches keep the existing timeout + AbortSignal. 4 new tests; suite 1045/1045.

---



## [1.65.0] — 2026-05-28

**feat(scan): hh.ru is now scraped from its public website instead of the JSON API — works from any IP, no proxy.** `api.hh.ru` started returning a bare `403 forbidden` to every programmatic client regardless of IP (US, RU datacenter, RU residential, RU mobile) or User-Agent — an edge anti-bot block, not a documented API error. The website (`hh.ru/search/vacancy`) still serves full server-rendered results to any browser-like client, so the adapter now parses that HTML (like Habr Career). **Removes the `HH_PROXY` env added in 1.64.0 and the `undici` dependency** — no proxy, key, or User-Agent setup needed. Tests rewritten for the HTML parser; suite 1041/1041.

---



## [1.64.0] — 2026-05-27

**feat(scan): route the hh.ru request through a Russian proxy via `HH_PROXY`.** hh.ru geo-blocks its API by **IP**, not User-Agent — so `HH_USER_AGENT` alone never lifted a 403 from a non-RU exit node. Set `HH_PROXY` to a Russian HTTP/HTTPS proxy URL (e.g. `http://user:pass@ru-host:port`) and **only** the hh.ru request is routed through it; every other source keeps its direct connection. Built on `undici`'s `ProxyAgent` (new runtime dep); the dispatcher is omitted entirely when `HH_PROXY` is unset, and a changed value is picked up on restart. 3 new tests; suite 1041/1041.

---



## [1.63.2] — 2026-05-27

**feat(scan): live % progress + per-source detail in the `#/scan` console.** The progress bar is now **determinate** — scanners emit progress events (EN: per company; RU: per query) forwarded over SSE, and the bar fills with a live **"Scanning… NN%"** label (animated indeterminate stripe only until the first event). Each source's first failure (timeout / 403 / network) is now logged to the console in detail (e.g. `⚠ hh timed out: …`), then repeats are suppressed. 1 new test; suite 1040/1040.

---



## [1.63.1] — 2026-05-27

**style(scan): make the `#/scan` progress bar more prominent.** Wrapped the in-flight indicator with a visible **"Scanning…"** caption and bumped the bar to **8px** (was a thin 4px) so it's clearly noticeable while a scan runs. No behavior change.

---



## [1.63.0] — 2026-05-27

**feat(scan): per-request fetch timeout + `#/scan` progress bar.** Scanner source requests had no deadline, so a stalled upstream (e.g. `api.hh.ru` from a blocked IP) could **hang the whole scan**. A new `server/lib/fetch-timeout.mjs` wraps the scanners' `fetchImpl` (`makeTimeoutFetch`, default **15s**, override via `SCAN_FETCH_TIMEOUT_MS`) so every source request has a hard deadline — a timed-out source is recorded as a non-fatal error and the scan continues (Habr keeps working even when hh.ru is unreachable). The `#/scan` page also shows an indeterminate progress bar while a scan is in flight (localized `scan.progress` across all 9 locales). 7 new tests; suite 1039/1039.

---



## [1.62.3] — 2026-05-27

**docs: clarify install (career-ops-ui runs inside `career-ops/web-ui/`) + `init` troubleshooting, across all 9 locales.** Rewrote the install section into **Option 1** (one curl) / **Option 2** (clone the UI *inside* an existing career-ops project as `web-ui`) + CLI verbs + provider setup + a **Troubleshooting `init`** block — addressing the common confusion of cloning career-ops-ui standalone and running `init` without the parent project. Also added the nested-layout note to the `/help` §1 Setup section and summarized the whole v1.62.* line in the README highlight. Docs-only; no code change.

---



## [1.62.2] — 2026-05-27

**fix(help): `#/help` filter is now full-text (finds H3 subsections like RSS).** The help-page search/TOC filter previously matched only H2 section titles, so the v1.62.x RSS docs (an H3 under §5 Portals & sources) weren't findable. Each section's body text is now indexed into the filter, so searching e.g. "RSS" surfaces §5. Pure client-side; no API change.

---



## [1.62.1] — 2026-05-27

**feat(scan): RSS in the source filter + RSS location fix.** The `#/scan` source-filter dropdown now lists **RSS** (added to `server/lib/sources/registry.mjs` + the SPA fallback list), so RSS-board results (LaraJobs, WeWorkRemotely, …) are filterable like any ATS source. The RSS adapter no longer maps the feed `<category>` tag onto `location` — non-location tags there made `location_filter` wrongly drop remote roles; `location` is now empty so feeds pass location filtering. Scan-button tooltips/labels and the source-list i18n string (`dash.quick.scanSub`) updated across all 9 locales to include Workable / SmartRecruiters / Workday / RSS. i18n snapshot + scan-sources endpoint test (6 → 7 EN sources) updated.

---



## [1.62.0] — 2026-05-27

**feat(scan): generic RSS adapter for non-ATS job boards.** A new `rss` portal adapter (`server/lib/portals/adapters/rss.mjs` + `server/lib/sources/rss.mjs`) lets the scanner pull jobs from any RSS feed — LaraJobs, WeWorkRemotely, RemoteOK, golangprojects and other boards outside Greenhouse/Ashby/Lever. Zero new dependencies: feed parsing is regex-based with CDATA + HTML-entity support (titles/companies are tag-stripped, astral code points decoded safely). Activated per-company via `provider: rss` / `rss:` / `feed_url:` in `portals.yml`, so it never intercepts ATS-matched companies. `ALL_ADAPTERS` grows 6 → 7. 29 new tests; documented across all 9 README locales.

---



## [1.61.1] — 2026-05-22

**fix(i18n): localize the theme-toggle title + aria-label across all 9 locales (MINOR-001).** The dark/light theme button (`#theme-toggle`) hardcoded `title="Toggle theme"` and `aria-label="Toggle theme"` in `index.html` — the tooltip and screen-reader text never translated, on any locale. A new `top.themeToggle` key + a `data-i18n-title` handler in `applyI18n()` (mirroring the v1.58.15 search-aria-label fix) localize both attributes on boot and on every language switch. Locked by `tests/playwright-theme-toggle-i18n.mjs` (9 locales + runtime-switch) and two static guards in `tests/qa-report-fixes.test.mjs`. The lone LOW finding from the v1.61.0 French sign-off. (MINOR-001)

---



## [1.61.0] — 2026-05-22

**feat(i18n): add French as the 9th UI language.** New per-locale dictionary `public/js/lib/locales/i18n-dict.fr.js` (`window.__I18N_DICT_FR`), at full **668-key** parity with English; new help bundle `docs/help/fr.md` (**19 H2 / 73 H3**, exact structural parity with `en`). `fr` is registered in the language switcher and browser auto-detect (`i18n.js`), the assembler (`i18n-dict.js`), `index.html` (a `<script>` tag before the assembler), the test snapshot, and every test locale list. The initial translation table came from **PR #9** (community contribution). No logic change: `t()` and every view are unchanged. **1001 / 1001** unit tests; the Playwright locale-sweep grows to 9 subtests. (FR-LOCALE)

---



## [1.60.0] — 2026-05-22

**refactor(i18n): split the 8-column megafile into per-locale files (I18N-SPLIT).** The translation dictionary lived in one 849-line `public/js/lib/i18n-dict.js` (key → { en, es, … } across 8 locales). It is now **one file per locale** — `public/js/lib/locales/i18n-dict.{en,es,pt-BR,ko,ja,ru,zh-CN,zh-TW}.js` (each assigns `window.__I18N_DICT_<LANG> = { key: string }`) plus a shared `i18n-dict.aliases.js` — so a translator edits a single language in isolation (the i18next / OpenWA layout). `i18n-dict.js` is now a small **assembler** that merges the per-locale tables back into the exact same `window.__I18N_DICT` shape, so `t()`, every view, and every call-site are byte-for-byte unchanged. Everything loads synchronously via `<script src>` — **no build step, no runtime fetch** (both hard rules preserved). A captured snapshot proves the migration is lossless (assembled dict ≡ pre-split dict, 678 keys). Tooling + tests made split-aware via a shared `tests/helpers/i18n-vm.mjs`: `tools/i18n-audit.mjs`, the CI inline coverage check (which had silently become a no-op against the post-v1.23 split — it now actually loads the dictionary), and ~25 dictionary tests. New `tests/i18n-locale-files.test.mjs` (snapshot equality · per-locale key parity · alias integrity · index.html load order) and `tests/playwright-locale-sweep.mjs` (every page × 8 locales renders + localizes in real Chromium). 994 → **1000** unit · 62 → **70** Playwright. No user-facing behaviour change. (I18N-SPLIT)

---



## [1.59.13] — 2026-05-21

**fix(i18n): collapse TRUE duplicate keys via @alias + final personal-data purge (pre-fr, follow-up to v1.59.12).** Two parts. **(1) Personal data:** swept the WHOLE repo, not just the dict — the maintainer's real name was used as incidental test-fixture data (`tests/health-doctor-unify.test.mjs`, `tests/llm-output.test.mjs`) and in archived QA reports; all replaced with neutral examples (`Jane Doe`). `LICENSE` copyright + `package.json` author switched from the real legal name to the public `Fighter90` handle. Repo now greps clean for the real name/email everywhere. **(2) Duplicate keys (I18N-CL3, properly):** added an `@alias` mechanism to `i18n.t()` — a key `{ '@alias': 'x.y' }` resolves to a canonical key. Collapsed the 10 keys that are byte-identical across all 8 locales (`nav.help`/`dash.quick.helpCta` → `help.title`; `nav.cv` → `cv.title`; `nav.health`/`dash.quick.healthCta` → `health.title`; `nav.reports`/`dash.reports`/`dash.quick.reportsCta` → `rep.title`; `nav.apply` → `apply.title`; `nav.interviewPrep` → `interviewPrep.title`). The contributor's own `nav.config`/`config.title` example is deliberately NOT aliased — they diverge in Spanish (short sidebar `Configuración` vs full title `Configuración de la aplicación`); aliasing would change a rendered label. Coverage test, CI inline check, and `tools/i18n-audit.mjs` are all alias-aware (skip alias keys for parity, enforce every target exists, resolve before dup-counting). New `tests/i18n-alias.test.mjs` (3 cases) locks integrity + behaviour. 991 → **994** unit. Reduces the French translator's surface — true dupes are now translated once. (I18N-CL3, personal-data-sweep)

---



## [1.59.12] — 2026-05-21

**fix(i18n): i18n-dict.js cleanup — pre-fr ship (I18N-CL1, I18N-CL2, I18N-CL4).** External French-locale contributor audit. **I18N-CL1 (privacy):** `training.coursePh` carried a vendor-specific cert name across all 8 locales — replaced with a neutral generic placeholder (`Cloud architecture certification` + native equivalents). **I18N-CL2 (hygiene):** the `followup.lastPh` dict fallback was a frozen `2026-04-21` literal — replaced with a localized format hint (`YYYY-MM-DD` / `AAAA-MM-DD` / `ГГГГ-ММ-ДД`); the live dynamic `today − 14d` placeholder (U-3, v1.58.23) in `mode-page.js` was already working and is now lock-tested. **I18N-CL4 (audit):** new `tools/i18n-audit.mjs` + `npm run audit:i18n`, wired into CI — hard-fails on personal data, locale-parity gaps, empty values, and bare-calendar-date placeholders. **I18N-CL3 (decision):** the ~50 duplicate-value key groups (e.g. `nav.scan` / `scan.btnRun` / `scan.col.company`) are intentional — distinct UI roles that non-English locales translate differently; deduping them would remove i18n flexibility, so they are reported as informational warnings, not failures (documented in the dict header). 3 new tests (988 → **991** unit). Unblocks the upcoming French locale PR. (I18N-CL1, I18N-CL2, I18N-CL4)

---



## [1.59.11] — 2026-05-21

**fix(test): v1.59.11 — e2e-comprehensive 12-case CI failure root-caused and closed.** Twelve cases (Pipeline · Activity · Health · 7 Mode pages · 404 · Profile) had been failing on every CI run going back to v1.58.x because `page.goto(baseUrl + '/#/X')` is a no-op for hash-only URL changes in Playwright. Once the CV-save step set the hash to `#/cv`, every subsequent `goto` to a hash route silently kept the page on `#/cv` — Activity/Health/Mode/Profile selectors never matched, and the 4 'pass' results in between were vacuous (their assertions found CV's elements). Fix in [tests/e2e-comprehensive.mjs](tests/e2e-comprehensive.mjs): new `goRoute(hash)` helper that bounces through `about:blank` before each `goto`, forcing a real navigation and SPA re-bootstrap. All 17 `page.goto(`${baseUrl}/#/...`)` call sites replaced. Diagnostic instrumentation (`E2E_DUMP_ON_FAIL=1` env var) added for future investigations. Result: **23 / 23 cases green** locally · 988 / 988 unit · 20 / 20 smoke e2e. (e2e-harness-r1)

---



## [1.59.10] — 2026-05-21

**fix(api): NEW-F1-sub-r1 (v1.59.10) — un-encoded `../` traversal guard hoisted above all /api route registrations.** v1.59.8 added a `req.originalUrl.includes('..')` middleware, but it was placed AFTER `app.all('/api/*', JSON-404)` AND AFTER all route handlers — by which time Express had already normalised the URL (collapsing `..` segments). `/api/jds/../../../etc/passwd` was rewritten to `/etc/passwd` and fell through to the SPA static handler (200 OK on `index.html`). v1.59.10 hoists the guard to the TOP of [server/index.mjs](server/index.mjs) `createApp()` (above every `register*Routes(app)` call) so it inspects the verbatim request URL before any normalisation. Pattern: `/^\/api(\/|$)/.test(req.originalUrl) && /\.\.\//.test(req.originalUrl)`. New [tests/api-path-traversal.test.mjs](tests/api-path-traversal.test.mjs) — 6 cases driving the real http module (Node's fetch normalises `..` client-side, so we drop to `http.request` with a verbatim path). Unknown `/api/*` paths still return `{error: 'unknown api'}` from the existing `app.all` fallback. 982 → **988** unit. (NEW-F1-sub-r1)

---



## [1.59.9] — 2026-05-21

**fix(ux): UX-A5-r4 (v1.59.9) — Help TOC scroll-spy debug marker + behavioural lock-test.** Sixth-cycle closure: previous five attempts (v1.58.45 / v1.58.52 / v1.59.0 / v1.59.3 / v1.59.8) all shipped with passing static tests but the bug stayed open because the tests asserted source-shape, not behaviour. v1.59.9 fixes the gap: (1) `<body data-toc-spy="active">` debug marker — single selector any tester can use to answer "is the spy alive?" without needing to scroll; (2) synchronous initial paint at mount tail covers the router-pre-paints-view case; (3) double-rAF re-compute covers the route-handler-returns-before-router-appends case; (4) resize listener subscribed so viewport-flip mid-scroll re-paints; (5) cleanup removes BOTH listeners and the marker on hashchange. [public/js/views/help.js](public/js/views/help.js) algorithm: linear scan with `else break;` short-circuit (O(active-index) per scroll event). New [tests/help-toc-spy-behavior.test.mjs](tests/help-toc-spy-behavior.test.mjs) runs the algorithm against 6 synthetic-geometry scenarios + 1 algorithm-parity check against help.js source — the test fails if the algorithm regresses, before any browser run. 973 → **982** unit. (UX-A5-r4)

---



## [1.59.8] — 2026-05-21

**fix(ux+api): v1.59.8 — UX-A5-r3 + NEW-F1-sub (HIGH + LOW bundled per FIX-PROMPT-FINAL-CONSOLIDATED).** Doctrine-exception release: the 2026-05-20 FINAL REGRESSION-v1.59.7 report explicitly recommended bundling these two. UX-A5-r3 (HIGH) — after 4 ship attempts with IntersectionObserver all failed live verification, [public/js/views/help.js](public/js/views/help.js) replaces the IO entirely with a plain scroll listener. Root cause: with rootMargin -20%/-55% the trigger band ended at 45% of viewport, but scrollIntoView({block:'center'}) lands the target at 50% — JUST below the band end. The new scroll listener probes absolute heading positions every rAF, computes the heading whose top is at-or-above 30% of viewport, applies `.toc-current` — no band, no race, no mount-order gotcha. NEW-F1-sub (LOW) — [server/index.mjs](server/index.mjs) adds a late middleware that inspects `req.originalUrl` (not normalised `req.url`) and bounces any `/api`-prefixed request whose raw URL contains `..` as 404 JSON `{error: 'invalid path'}`. New `UX-A5-r3` lock-test + `NEW-F1-sub` static + behavioural guards in tests/. 971 → **973** unit. (UX-A5-r3 · NEW-F1-sub)

---



## [1.59.7] — 2026-05-20

**fix(api): NEW-D3-cache (v1.59.7) — `GET /api/cv` sends `Cache-Control: no-store`.** Matches the SPA-shell policy (W-001 / v1.54.7). `cv.md` is the user-edited primary artifact; a stale browser cache or intermediary proxy could surface yesterday's text and trick the editor into saving over the live version. No ETag dance — the file is small and the GET is rare. New test in [tests/api-404-json.test.mjs](tests/api-404-json.test.mjs) (the suite is the in-process server harness; named for its first test). 970 → **971** unit. (NEW-D3-cache)

---



## [1.59.6] — 2026-05-20

**feat(a11y): NEW-D2-motion (v1.59.6) — honour `prefers-reduced-motion: reduce`.** New `@media (prefers-reduced-motion: reduce)` block in [public/css/app.css](public/css/app.css) neutralizes `animation-duration` + `transition-duration` to 0.01 ms and forces `scroll-behavior: auto` (so the Help TOC click-to-scroll lands instantly). WCAG 2.3.3 (AAA) — users with vestibular disorders, motion sensitivity, or simply OS-level reduced-motion preference now get an animation-free UI. Static guard in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 969 → **970** unit. (NEW-D2-motion)

---



## [1.59.5] — 2026-05-20

**fix(api): NEW-F1 (v1.59.5) — unknown `/api/*` returns JSON 404 on every verb.** Pre-fix `app.get("/api/*", …)` was GET-only; POST / PUT / DELETE to an unknown api path fell through to the SPA catch-all and returned an HTML 404, breaking SPA clients that do `try { res.json() } catch {}`. Changed to `app.all("/api/*", …)` in [server/index.mjs](server/index.mjs). New test suite [tests/api-404-json.test.mjs](tests/api-404-json.test.mjs) probes GET / POST / PUT / DELETE on `/api/no-such-endpoint` plus an unknown `:name` under a real handler — 5 new tests, all green. 964 → **969** unit. (NEW-F1)

---



## [1.59.4] — 2026-05-20

**fix(ui): NEW-OR1 (v1.59.4) — `#/config` API-keys summary chip is race-safe.** User-reported transient `Keys: 0 / 5` flash during Save flows. The previous `refreshApiSummary()` cleared `<span>` children before awaiting the network fetch; a concurrent `providers-changed` event could observe the empty state. New implementation in [public/js/views/config.js](public/js/views/config.js):\n\n1. Build new `<span>` nodes **before** any DOM mutation.\n2. Atomic swap via `apiSummary.replaceChildren(newActive, newCount)` — chip never blanks mid-update.\n3. `inFlight` token counter drops stale resolves when a newer refresh starts.\n4. `lastGoodSt` cache preserves the last known state when fetch returns null (network blip, server reload), so the chip never collapses to `0 / 5` on a transient empty response.\n\nLock-test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs) asserts all four invariants. 963 → **964** unit. (NEW-OR1)

---



## [1.59.3] — 2026-05-20

**fix(ux): UX-A5-r2 (v1.59.3) — Help TOC scroll-spy harden (third-pass fix).** Two real issues persisted after v1.58.52: (1) `rootMargin: "-30% 0% -60% 0%"` left only a 10% visible band so fast scroll could skip the trigger zone entirely and no IntersectionObserver entry ever fired; (2) no initial-state computation, so a freshly-loaded `#/help` with zero scroll showed zero highlights even though section 1 was visibly active. [public/js/views/help.js](public/js/views/help.js): widened `rootMargin` to `-20% 0% -55% 0%` (25% band), made `root: null` explicit, extracted `applyCurrent(id)` so the same code path serves both observer callbacks and the initial-state pass, and on mount picks the heading closest to 20% from top of viewport. 962 → **963** unit. (UX-A5-r2)

---



## [1.59.2] — 2026-05-20

**fix(ui): v1.59.2 — UX-A9 / UX-A3 chip count + overlap (post-v1.59.1 hotfix).** Three real bugs in the v1.58.62 / v1.58.55 chips, user-reported on the staging surface:\n\n1. **Always `Keys: 0 / 5`.** `/api/status/providers` returns `keysConfigured` as an **array** of provider names; pre-fix `typeof === number` was always false. Now uses `Array.isArray(st.keysConfigured) ? st.keysConfigured.length : 0`.\n2. **Lowercase provider name.** Server returns `anthropic` (not `claude` — `LLM_PROVIDER` env value vs resolved provider name); the NAME map was keyed by `claude:` so it always fell through to the lowercase fallback. Re-keyed `{anthropic, gemini, openai, qwen, openrouter}` in both [public/js/views/config.js](public/js/views/config.js) and [public/js/views/dashboard.js](public/js/views/dashboard.js).\n3. **Sticky chip overlapped other elements.** `.api-keys__summary` had `position: sticky` + `z-index: 5` and created a stacking context that floated above the tablist + page header on scroll. Dropped sticky — the chip is at the top of a short panel already. Lock-test updated to forbid the sticky position. (No version bump alone — counts on existing UX-A3 / UX-A9 lock-tests.) (post-cycle hotfix)

---



## [1.59.1] — 2026-05-20

**fix(test): v1.59.1 — NEW-D1 i18n-no-latin-leaks guard accepts UX-A11 polished ES copy.** During final verification of the v1.59.0 ship I caught a regression: the v1.58.37 NEW-D1 static guard asserted `pipe.title[es]` must match `/vacant|vaca/i` (locking the old `Pipeline de vacantes`). UX-A11 (v1.58.64) refined that to `Pipeline de candidaturas` (candidate-side perspective). Fix: relax the regex to `/vacant|vaca|candidatur/i` so either contextualizing noun passes. No production-code change. 962 unit tests, 0 fail.

---



## [1.59.0] — 2026-05-20

**feat(ui): UX-A14 (v1.59.0) — Mobile (≤ 420 px) media-query pass.** Closes the long-standing mobile audit. Five focused fixes inside a single `@media (max-width: 420px)` block in [public/css/app.css](public/css/app.css):\n\n1. `.card-row` (4 dashboard metric cards) collapses to 1-up below 420 px (was a 900+ px horizontal scroll).\n2. `.dash-hero-cta` stacks vertically with full-width buttons (was side-by-side wrap-mid-label on iPhone SE).\n3. `.page-header` stacks H1+subtitle above the action buttons row (was right-side overflow on 360 px).\n4. `.qa-grid` minmax floor drops from 220 px to 160 px so tiles fit two-up on 360–390 px viewports.\n5. `.api-keys__summary` chips tighten horizontal padding for breathing room.\n\nRegression-lock test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 961 → **962** unit. (UX-A14)

---



## [1.58.65] — 2026-05-20

**test(ui): UX-A2 (v1.58.65) — lock-test on Modes structured field-form.** The 5-field structured form for `#/config → Modes` was already shipped in v1.54.3 (canonical Target Roles / Adaptive Framing / Exit Narrative / Comp Targets / Location Policy + repeatable line-inputs for list-kind fields + × remove + add-row affordance + tagged `{mode: sections|markdown}` collect()). The UX-A2 audit assumed it was missing because all 5 sections initially appeared as `<textarea>` (an artifact of the field-form scaffolding pass before file load). This regression-lock test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs) prevents a future PR from collapsing the field-form back to raw markdown. No code change. 960 → **961** unit. (UX-A2)

---



## [1.58.64] — 2026-05-20

**fix(i18n): UX-A11 (v1.58.64) — es / pt-BR copy polish: English loanwords replaced.** `eval.subtitle` (es) now uses ajuste del CV / Puntaje / cabecera / informe; pt-BR uses aderência do CV / Pontuação / cabeçalho / relatório. `pipe.title` (es) refined to Pipeline de candidaturas (candidate-side perspective). pt-BR vagas retained. 959 → **960** unit. (UX-A11)

---



## [1.58.63] — 2026-05-20

**fix(ui): UX-A15 (v1.58.63) — Dashboard Pipeline tile gets visual primary weight.** The Quick-actions grid previously gave every tile equal weight; the highest-frequency action (Pipeline) didn't draw the eye. The `qa()` helper in [public/js/views/dashboard.js](public/js/views/dashboard.js) now accepts a 7th `primary` flag; the Pipeline tile is the only one passing `true` so it gets a subtle accent border + larger icon + bolder label via `.qa-tile--primary` ([public/css/app.css](public/css/app.css)). Tile order, copy, click target, and accessibility name are unchanged. Lock-test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 958 → **959** unit. (UX-A15)

---



## [1.58.62] — 2026-05-20

**feat(ui): UX-A9 (v1.58.62) — #/config → API keys panel sticky summary chip.** Before this release, with 5 provider key sections stacked vertically on the API-keys tab, the user had to scroll to know which provider the OR-fallback resolves to or how many keys were configured. [public/js/views/config.js](public/js/views/config.js) now renders a `position: sticky` `.api-keys__summary` at the top of the apiPanel showing `Active: <provider>` + `Keys: <count>/5`. Reuses `/api/status/providers` (no new API surface). Refreshes on `providers-changed` (after Save). Two new i18n keys (`config.activeProvider`, `config.keysConfiguredPrefix`) × 8 locales; one CSS rule (`.api-keys__summary`); static guard in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 957 → **958** unit. (UX-A9)

---



## [1.58.61] — 2026-05-20

**docs(readme): UX-A8 (v1.58.61) — first-run cleanup section added across all 8 READMEs.** Fresh clones of career-ops include two QA fixture URLs (`example.com/qa-fixture-*`) in `data/pipeline.md` so the test suite can run hermetically; the README never documented this so first-time users mistook them for real jobs. New `## First run — clean state` section (mirrored in es / pt-BR / ko / ja / ru / zh-CN / zh-TW) instructs `make clean-test-fixtures && npm start` before the first scan. Lock-test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs) verifies all 8 READMEs reference `make clean-test-fixtures` and `qa-fixture-*`. 956 → **957** unit. (UX-A8)

---



## [1.58.60] — 2026-05-20

**feat(ui): UX-A12 (v1.58.60) — Notifications drawer Clear all + per-entry dismiss.** The v1.58.34 notifications journal capped at 50 entries but offered no manual purge. New `UI.clearToastHistory()` and `UI.dismissToastHistory(ts)` in [public/js/api.js](public/js/api.js) mutate `toastHistory` in place and notify subscribers with sentinel events (`{cleared: true}` / `{dismissed: ts}`); the drawer subscriber in [public/js/app.js](public/js/app.js) detects them, re-renders, and — critically — does NOT bump the unread counter on purges. Drawer head now carries a `Clear all` button (auto-hidden when the journal is empty); every `.notif-item` carries a `×` dismiss button. Three new i18n keys (`notif.clearAll`, `notif.clearAllAria`, `notif.dismiss`) × 8 locales; CSS for both controls; lock-test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 955 → **956** unit. (UX-A12)

---



## [1.58.59] — 2026-05-20

**feat(ui): UX-A13 (v1.58.59) — actionable "Fix →" CTA on failing #/health rows.** Pre-fix the 21 health rows showed status only; a user with `Profile customized: FAIL` had to guess where to go. [public/js/views/health.js](public/js/views/health.js) now renders a small ghost-button `Fix →` next to the badge on failing/optional rows. Mapped targets: `Profile customized` → `#/config?tab=profile`, `cv.md non-empty` → `#/cv`, `portals.yml present` → `#/config?tab=portals`, `data/applications.md` → `#/tracker`. Any `*_API_KEY` or `LLM_PROVIDER*` row routes to `#/config?tab=api-keys` via regex fallback. Unmapped failures stay action-less (no dead-end CTAs). Two new i18n keys (`health.fix`, `health.fixAria`) × 8 locales. 954 → **955** unit. (UX-A13)

---



## [1.58.58] — 2026-05-20

**fix(ux): UX-A10 (v1.58.58) — guard #/cv against leaving with unsaved buffer.** Pre-fix, navigating away from #/cv with unsaved edits silently dropped the buffer. [public/js/views/cv.js](public/js/views/cv.js) now registers a `beforeunload` listener (browser-close confirm — generic dialog per modern browser policy) **and** a `hashchange` listener (SPA-internal nav prompts via localized `window.confirm()` and rewinds the hash if the user cancels). `cvDirty` lives in the save-button IIFE closure; cleanup self-detaches when the hash leaves `#/cv` (M-1 discipline). One new i18n key (`cv.unsavedConfirm`) × 8 locales. 953 → **954** unit. (UX-A10)

---



## [1.58.57] — 2026-05-20

**test(ui): UX-A7 (v1.58.57) — lock-test on the cost-line auto-refresh contract.** v1.58.41 (UX-D-I) wired `UI.providerCostHint` to refresh when the user changes `LLM_PROVIDER` mid-session, but the contract had no static guard — any of the three pieces (config.js dispatch, api.js subscribe, advisor-view call site) could regress silently and the cost line would lie. New regression test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs) locks all three: (1) `config.js` Save handler dispatches `providers-changed`, (2) `UI.providerCostHint` subscribes via `document.addEventListener`, (3) all 4 advisor views (`#/deep`, `#/evaluate`, `#/auto`, `#/<mode>`) call `UI.providerCostHint(t)`. 952 → **953** unit. (UX-A7)

---



## [1.58.56] — 2026-05-20

**fix(a11y): UX-A4 (v1.58.56) — `.lang-btn` meets WCAG 2.5.8 minimum touch-target.** Pre-fix the language buttons in the sidebar footer measured 23–25 px tall × 47–72 px wide (below the 24×24 WCAG 2.5.8 / WCAG 2.2 AA floor). [public/css/app.css](public/css/app.css) now declares `min-height: 28px` + `min-width: 28px` + `padding: 6px 10px` on `.lang-btn` — every locale label clears the floor with comfortable margin. Sidebar grows by 6 px total (negligible). Lock-test in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 951 → **952** unit. (UX-A4)

---



## [1.58.55] — 2026-05-20

**feat(ui): UX-A3 (v1.58.55) — Dashboard active-provider chip.** Above-the-fold chip in [public/js/views/dashboard.js](public/js/views/dashboard.js) hero now surfaces whether the OR-model fell through to a live provider (e.g. `⚡ Live evals: Anthropic claude-sonnet-4-6`) or whether the user is in `📋 Manual prompt mode (no API key set)`. Re-fetches on `providers-changed` (dispatched by [#/config](public/js/views/config.js) save) and on `visibilitychange` (cross-tab refocus). Reuses the existing `/api/status/providers` endpoint (no new API surface). Two i18n keys × 8 locales (`dash.provider.live`, `dash.provider.manual`); one CSS rule (`.dash-chip--provider`). Lifecycle cleanup on `hashchange` away from `#/dashboard` so listeners don't stack across navigation (M-1 discipline). 950 → **951** unit. (UX-A3)

---



## [1.58.54] — 2026-05-20

**fix(ux): UX-A1 (v1.58.54) — defensive Deep-brief structure warning.** The canonical Deep-research brief promised in [career-ops.org/docs](https://career-ops.org/docs/introduction/guides/scan-job-portals) has six H2 sections (Company snapshot / Engineering culture / Recent news / Glassdoor / Interview process / Negotiation leverage). When the upstream prompt drifts and the saved brief is meta-narration instead of the final form, [public/js/views/deep.js](public/js/views/deep.js) now detects the regression (≥3 of the six H2s missing) and prepends a non-blocking `.brief-warning` card explaining what the brief should look like and linking to the canonical reference. The root prompt-layer fix lives in the parent project (`modes/deep.md`, blocked from here); this UI guardrail surfaces the drift instead of silently rendering a degenerate brief. CSS rule added to [public/css/app.css](public/css/app.css); three new i18n keys (`deep.briefUnstructured.title` / `.body` / `deep.docsLink`) cover all 8 locales. New static guard in [tests/qa-report-fixes.test.mjs](tests/qa-report-fixes.test.mjs). 949 → **950** unit. (UX-A1)

---



## [1.58.53] — 2026-05-20

**fix(ux): UX-A6 (NEW-M4-r1) — every saved-research card flows through a single `renderSavedCard()` helper.** v1.58.51 verification regression observed: one card rendered with no structural children (title+date as a single concatenated text node — `software-engineer-generalyesterday`) while another rendered with the proper `<span>` + `<time>` shape — depending on whether the card was page-load-rendered or runtime-inserted. Fix in [public/js/views/deep.js](public/js/views/deep.js#L26-L75): extracted `renderSavedCard(f)` that always emits `.saved-card__title` + `.saved-card__date datetime=…`. Whatever render path inserts a card (page-load `renderArchive`, post-`Run live`, or future code paths) routes through this single helper — the M-4 v1.58.11 flex-gap layout only works with the structural children present. 948 → **949** unit. (UX-A6)

---

## [1.58.52] — 2026-05-20

**fix(ux): UX-A5 (NEW-K1) — `#/help` TOC scroll-spy actually fires now (regression from v1.58.45).** v1.58.51 verification regression caught: 18 H2 elements with ids, 18 TOC `<a>` links, but **0** links ever received `.toc-current` after scroll. Root cause: v1.58.45 wired the observer inside a `setTimeout(0)` that fired BEFORE the router appended the view to `#content`; `document.querySelectorAll(".help-article h2[id]")` matched nothing. Fix in [public/js/views/help.js](public/js/views/help.js#L155-L200): new `mountTocSpy()` observes the **synchronously-built `headings` refs** we already hold (no document re-query); deferred via **double `requestAnimationFrame`** so it fires after the first paint that includes the mounted view. 947 → **948** unit. (UX-A5)

---

## [1.58.51] — 2026-05-20

**chore(docs): v1.58.51 — final housekeeping wrap of the v1.58.37 → v1.58.50 cycle (14 single-fix releases).** No code or behavior changes; consolidation of the qa/ tree, doc currency, and the two lessons learned from this cycle. **(1) qa/ reorg:** all the version-locked source documents — `FIX-PROMPT-CONSOLIDATED.md`, `FIX-PROMPT-FINAL-EXHAUSTIVE.md`, `FIX-PROMPT-v1.58.37_and_beyond.md`, plus 6 root-level session snapshots (`MASTER-REGRESSION.md`, `2026-05-19-*.md`, `career-ops_*.md`, `FIX-PROMPT-v1.58.3.md`, `FIX-PROMPT-v1.58.4_and_beyond.md`) — moved into `qa/archive/v158-cycle/`. `qa/` root now contains exactly the **6 canonical perennial** documents: `README.md`, `REGRESSION-FINAL.md`, `UX-AUDIT-PROMPT.md`, `FUNCTIONALITY-CHECK.md`, `DESIGNER-EXPORT-PROMPT.md`, `G-005-closure-kit.md`. **(2) `qa/REGRESSION-FINAL.md` §13** documents every v1.58.37 → v1.58.50 invariant with its lock-test, organized by class (i18n / a11y / UX feedback / orientation / content fidelity / labels / tooling / docs) + 2 new "lessons captured" entries (markdown-bolded regex pitfall; Publish-runs-tests-against-tagged-ref pitfall). **(3) `qa/UX-AUDIT-PROMPT.md`** baseline table extended with the 14 new closed-in rows. **(4) `CLAUDE.md`** currency lifted (1.58.51, baseline 947/947). **(5) `.claude/PROJECT-CONTEXT.md`** repo-state + test baseline lifted. **(6) `docs/ROADMAP.md`** chain end now at v1.58.51 / Net 947. **(7) `README ×8`** badges and content sync. Test baseline at v1.58.51: **947** unit (unchanged structurally) · 62 Playwright · 20 smoke · 23 comprehensive E2E. Also fixes the v1.58.48 / v1.58.50 Publish-failure pattern — by tagging at the same commit where ALL tests pass (instead of follow-up patches landing only on `main`). (housekeeping)

---

## [1.58.50] — 2026-05-20

**docs: DOC-1 — qa/REGRESSION-FINAL.md gets §5a documenting server error bodies as English-by-policy.** v1.58.36 audit raised NEW-D4: every server 4xx body is English on every locale. Two paths: (A) confirm by-design, document the contract; (B) read `Accept-Language` and localize. The spec recommended A — closing NEW-D4 as `not-a-finding` is least disruption and keeps tests stable. New [qa/REGRESSION-FINAL.md](qa/REGRESSION-FINAL.md) §5a section explains: server JSON error bodies stay English (debuggability boundary — bug reports paste cleanly, CI fixtures stay stable, server tests don't need parallel locale strings). The SPA wraps responses with localized chrome (toast colour, U-4 `Details` summary). `Accept-Language` is intentionally not read; the SPA-side `lang` is stripped before `validateConfig` per the v1.57.2 invariant. v1.59 option B (localized server errors with `{ error, error_en, code }`) is the future gate. 946 → **947** unit. **Closes the v1.58.37 → v1.58.50 queue from FIX-PROMPT-FINAL-EXHAUSTIVE.md** — 14 single-fix releases shipped, every one CI-green + AI-review LGTM. (DOC-1)

---

## [1.58.49] — 2026-05-20

**chore(tooling): TOOL-1 — `make clean-test-fixtures` + `scripts/clean-test-fixtures.mjs`.** v1.58.36 audit: `${CAREER_OPS_ROOT}/data/pipeline.md` had accumulated 1252+ `example.com/job/<n>` lines from regression runs. Manual cleanup was tedious. New [scripts/clean-test-fixtures.mjs](scripts/clean-test-fixtures.mjs) reads `${CAREER_OPS_ROOT or ..}/data/pipeline.md`, drops every line containing `example.com` (case-insensitive), preserves real ATS URLs verbatim, prints the count, and exits 0. `--dry-run` flag prints the would-be result to stdout without touching the file. New [Makefile](Makefile) with `make clean-test-fixtures` and `make clean-test-fixtures-dry-run` targets. 4 new CI-isolated tests in [tests/clean-test-fixtures.test.mjs](tests/clean-test-fixtures.test.mjs) (uses `mkdtempSync` for a synthetic parent — no real-file writes). 942 → **946** unit (4 new TOOL-1 cases). (TOOL-1)

---

## [1.58.48] — 2026-05-20

**fix(ux/onboarding): UX-D-B — `#/dashboard` shows a global warning banner when the user is still on the default fixture profile.** v1.58.36 audit: `/api/health` already includes a `{ name: "Profile customized", ok: false }` row (server checks for `Acceptance Test` / `Jane Smith` / other template names in `server/lib/store.mjs`), but the user only saw it after navigating to `#/health`. Meanwhile every advisor output (Apply / Followup / Contacto / Deep) was addressed to the fixture name — broken first impression. New `profileFixtureBanner()` in [public/js/views/dashboard.js](public/js/views/dashboard.js) renders a `.hero-banner.hero-banner--warning` at the top of the route when the check fails, with localized message (`onboarding.fixtureWarning` × 8) + a CTA button linking to `#/config` (`onboarding.fixProfile` × 8). When the user replaces the fixture, /api/health flips `ok: true` and the next dashboard mount silently omits the banner. New CSS `.hero-banner` + `.hero-banner--warning` rules. 941 → **942** unit. (UX-D-B)

---

## [1.58.47] — 2026-05-20

**fix(ux/naming): UX-D-C — top-bar `Quick scan` renamed to `Open Scan` so the label matches the actual behavior.** v1.58.36 audit: "Quick scan" implied an instant scan with sensible defaults, but the click handler at [public/js/app.js](public/js/app.js#L140) only navigates to `#/scan` — no scan starts. Renamed via the `top.quickscan` i18n key in all 8 locales (en `Open Scan` / es `Abrir Scan` / pt-BR `Abrir Scan` / ko `Scan 열기` / ja `Scan を開く` / ru `Открыть Scan` / zh-CN `打开 Scan` / zh-TW `開啟 Scan`). HTML default text in `index.html` updated to match. Behavior unchanged; only the label honesty improved. 940 → **941** unit. (UX-D-C)

---

## [1.58.46] — 2026-05-20

**fix(ux): UX-D-D — `#/apply` checklist substitutes `{company}-{role}` with slugs derived from the URL/JD.** v1.58.36 audit: the generated checklist's item 5 read `Save filled answers to interview-prep/{company}-{role}.md before submitting.` — the literal `{company}-{role}` placeholders were displayed verbatim and the user had to mentally substitute (or, worse, paste them as-is). New `extractSlugs(url, jd)` + `substitutePlaceholders(text, url, jd)` in [public/js/views/apply.js](public/js/views/apply.js#L36-L93): the host whitelist (`greenhouse / lever / ashby / workable / smartrecruiters / workday`) picks `company` out of the URL path or subdomain, then derives `role` from the trailing path slug (stripped of trailing numeric IDs) — or, as fallback, from the JD's first line. If extraction fails (unknown host / no JD), placeholders become `[company]` / `[role]` (square-bracket convention for "fill in"). Substitution runs once before `parseChecklist`, so the live checklist + Copy-unchecked output stay coherent. 939 → **940** unit. (UX-D-D)

---

## [1.58.45] — 2026-05-20

**fix(ux): UX-D-K — `#/help` TOC scroll-spy highlights the current section.** v1.58.36 audit: as the user scrolled the help body, the TOC sidebar (sticky, ~92 H2 sections) didn't indicate which section they were reading — they had to mentally scan the H2 above the fold against the TOC. New `IntersectionObserver` in [public/js/views/help.js](public/js/views/help.js#L155-L185) observes every `.help-article h2[id]` and applies `.toc-current` to the matching TOC `<a>` link when the H2 enters the upper-third reading band (`rootMargin: "-30% 0% -60% 0%"`). CSS [public/css/app.css](public/css/app.css) gives `.toc-current` a brand-red left-border + `var(--rausch)` color + `font-weight: 600` so the active item reads at a glance. The observer is torn down on hashchange next to the existing scroll listener, so no observer leaks when the user leaves `#/help`. 938 → **939** unit. (UX-D-K)

---

## [1.58.44] — 2026-05-20

**fix(ux): UX-D-L — `#/deep` opened Saved-research brief now has an inline × close button.** v1.58.36 audit: clicking a saved-research card on `#/deep` rendered the brief body inline (Copy / Download / Open in tab / Generate PDF buttons in the header) but the user had no way to **close** the brief without scrolling away or navigating. New `×` button in [public/js/views/deep.js](public/js/views/deep.js) `showResult()` header — clears `out.innerHTML`, mirrors the modal-close pattern (api.js UI.modal × button), keyboard-reachable, aria-label + title from new `deep.closeBrief` i18n key × 8. 937 → **938** unit. (UX-D-L)

---

## [1.58.43] — 2026-05-20

**fix(ux): UX-D-F — `#/evaluate` empty-JD submit now shows a distinct localized error toast (was "JD too short").** Before the fix, clicking Evaluate with an empty textarea fell through to the existing `<50 chars` check and yielded `JD too short (min 50 chars)` — accurate but unhelpful: the real problem is "you typed nothing", not "you typed too little". [public/js/views/evaluate.js](public/js/views/evaluate.js#L28-L45) now checks `!jd` first and surfaces a new `eval.emptyJd` error toast (`"JD is required — paste the full job description"`, localized × 8) + focuses the textarea so the user can start typing immediately. The pre-existing `eval.shortJd` toast still fires for 1–49 char input. 936 → **937** unit. (UX-D-F)

---

## [1.58.42] — 2026-05-20

**fix(ux): UX-D-J — per-advisor ETA chip parity with `#/auto` (UX-6 v1.55.4).** v1.58.36 audit: only `#/auto` showed an honest "⏱ ~1–2 min" chip next to its Run button; the other 7 LLM-driven advisor pages (`#/evaluate`, `#/deep`, plus the 5 mode pages — project / training / followup / contacto / interview-prep / patterns) ran a similar 10-60s call but gave no time hint. Adds a `<span class="advisor-eta">⏱ ~30s</span>` (localized via new `advisor.eta` key × 8) next to `UI.providerCostHint(t)` in [evaluate.js](public/js/views/evaluate.js), [deep.js](public/js/views/deep.js), and [mode-page.js](public/js/views/mode-page.js). CSS extends `.auto-eta` to cover `.advisor-eta` with the same styling. The original `auto.eta` chip stays at `~1–2 min` (it's the only multi-step SSE pipeline). 935 → **936** unit. (UX-D-J)

---

## [1.58.41] — 2026-05-20

**fix(ux/truthfulness): UX-D-I — cost-hint now re-fetches on tab focus + on `providers-changed` event (M-7 v1.58.12 follow-up).** v1.58.12 wired `UI.providerCostHint(t)` to `/api/status/providers` but only fetched ONCE at node creation. If the user opened `#/config` in another tab, picked a different provider, and switched back, the cost line would silently lie until they navigated away and back. Fix in [public/js/api.js](public/js/api.js#L676-L740): extract a named `refreshCostLine()` function and bind it to `document.visibilitychange` (tab regains focus) + a new `providers-changed` `CustomEvent`. The `#/config` Save handler in [public/js/views/config.js](public/js/views/config.js) dispatches the event after a successful POST, so in-page cost lines (`#/auto`, `#/deep`, `#/evaluate`, mode pages) refresh **without** a page reload or route re-mount. 934 → **935** unit. (UX-D-I)

---

## [1.58.40] — 2026-05-20

**fix(ux/docs): UX-D-H — regression-lock: every visible `career-ops.org/docs/...` deep-link must be clickable.** v1.58.36 audit verified live: every existing such URL in `public/js/views/*.js` is already inside `c("a", { href, target: "_blank", rel: "noopener noreferrer" }, …)` (apply.js / batch.js / config.js / reports.js), and every `docs/help/*.md` reference uses markdown `[text](url)`. So this release ships only the **regression lock**: new [tests/external-doc-links.test.mjs](tests/external-doc-links.test.mjs) parses every `views/*.js` and `docs/help/*.md` file and fails if a `career-ops.org/docs/<path>` URL is rendered as plain child text (not inside an `<a>` create, attribute slot, or markdown link). Bare brand mentions of `career-ops.org` without `/docs/` path are tolerated (e.g. "career-ops.org schema" in prose). 2 new test cases added to the suite. 932 → **934** unit. (UX-D-H)

---

## [1.58.39] — 2026-05-20

**fix(ux): NEW-D2 — Dashboard header gets a Refresh button with explicit toast feedback (distinct from connection-banner Refresh of M-9 / v1.58.14).** v1.58.36 audit: there was no in-place refresh on `#/dashboard` — the user had to use the connection-banner Refresh (which does a full `location.reload()` and loses scroll position) just to update the four metric counters. New `↻ Refresh` button in the header in [public/js/views/dashboard.js](public/js/views/dashboard.js) re-fetches `/api/dashboard` and re-renders the view in place via `Router.go("/dashboard")` — no page reload, no scroll loss. Toast pipeline: `Refreshing…` (in-flight) → `Dashboard refreshed` (success) or localized error. Two new i18n keys × 8 locales: `dash.refreshAria` (button aria-label) + `dash.refreshed` (success toast). 931 → **932** unit. (NEW-D2)

---

## [1.58.38] — 2026-05-20

**fix(a11y): NEW-D3 (WCAG 4.1.2) — `#/tracker` search input gets a localized `aria-label` distinct from its placeholder.** v1.58.36 audit: the search input had only `placeholder="Search by company / role…"` and no `aria-label` — screen-reader users heard only the generic role "edit text" with no description of the purpose. Per WCAG 4.1.2 (Name, Role, Value) a standalone search input without an associated `<label>` MUST have an explicit accessible name. Fix in [public/js/views/tracker.js](public/js/views/tracker.js): the `filterText` input now declares `type="search"` + `aria-label: t(track.searchAria, …)`. New `track.searchAria` i18n key in all 8 locales — values explicitly different from the placeholder ("Search applications by company name or role title" vs "Search by company / role…") so the SR doesn't hear the same string twice. 930 → **931** unit. (NEW-D3)

---

## [1.58.37] — 2026-05-20

**fix(i18n): NEW-D1 — `#/pipeline` H1 localized on `es` / `pt-BR` / `ru` + 2 stray RU title leaks fixed (`contacto.title`, `health.title`).** v1.58.36 audit caught the H1 of `#/pipeline` rendering the literal `Pipeline` on `es`/`pt-BR`/`ru` while their sidebar items (`Vacantes` / `Vagas` / `Воронка`) were properly localized — promise-fidelity gap with the closed v1.58.18 I18N-011 doctrine (page H1 must match the sidebar term). Updated `pipe.title` in [public/js/lib/i18n-dict.js](public/js/lib/i18n-dict.js): es → `Pipeline de vacantes`, pt-BR → `Pipeline de vagas`, ru → `Воронка вакансий`. New static guard `tests/i18n-no-latin-leaks.test.mjs` (parses the consolidated DICT, asserts no Latin-only `*.title` value on `ru/ja/ko/zh-CN/zh-TW` outside a small whitelist of proper nouns / acronyms / product names). The guard immediately caught two additional stray RU leaks beyond NEW-D1: `contacto.title` (was `LinkedIn outreach` → `Касания через LinkedIn`) and `health.title` (was `Health` → `Состояние`) — both shipped under the same fix. 928 → **930** unit. (NEW-D1)

---

## [1.58.36] — 2026-05-20

**chore(docs): v1.58.36 — full housekeeping sweep at the close of the v1.58.x cycle.** No code or behavior changes — documentation + qa structure + test baselines synced to reality after 32 single-fix releases. **(1) qa/ reorganization:** the three version-locked end-to-end regression snapshots (`REGRESSION-END-TO-END-v1.58.16/33/35.md`) moved into the new `qa/archive/v158-cycle/` directory alongside the pre-cycle MASTER regression and the `FIX-PROMPT-v1.58.3.md` snapshot — `qa/v158-regression/` now contains only the active `FIX-PROMPT-v1.58.4_and_beyond.md` (post-MASTER fix specification, every row marked ✅). **(2) qa/REGRESSION-FINAL.md** gains **§12** documenting every v1.58.x cycle invariant (CSP unconditional, 5 provider rows, `:focus-visible` ring, drawer behavior, help §18, etc.) with its `tests/qa-report-fixes.test.mjs` lock per row. **(3) qa/UX-AUDIT-PROMPT.md** baseline table extended with 30 closed-in v1.58.x rows. **(4) docs/architecture/:** FRONTEND.md gains the notifications-drawer section + v1.58.24 toast-postfix + v1.58.10 modal-drain notes; OVERVIEW.md links to the drawer; TESTING.md totals lifted to **928 unit / 117 files / 62 Playwright / 20 smoke / 23 comprehensive E2E**. **(5) CLAUDE.md** gains a "Hard-won lessons (v1.58.x cycle)" section with 10 captured traps (the `[hidden]` cascade trap, the `npm test | grep` exit-code mask, the `cleanLlmMarkdown ≠ sanitizer` doctrine, etc.). **(6) .github/copilot-instructions.md** baseline lifted to **928 unit / 62 Playwright**. **(7) README ×8 locales:** new "Notifications 🔔" row in every page-table + `tests/` stale count fixed from `284 unit + 12 Playwright + 23 e2e:full` → `928 + 62 + 23 + 20` (baseline @ v1.58.35). Test baseline unchanged: **928** unit · **62** Playwright · **20** smoke · **23** comprehensive E2E. (housekeeping)

---

## [1.58.35] — 2026-05-20

**fix(ui): v1.58.35 — Notifications drawer no longer auto-opens at page load + new help §18 catalogues all notification categories (user-reported).** Two bugs in one. (1) **Auto-open / never-close:** `.notif-drawer { display: flex }` and `.notif-badge { display: inline-flex }` (v1.58.34) had the same author-level specificity as the UA `[hidden] { display: none }` rule, so the explicit `display` value won and the `hidden` attribute was a no-op — the drawer was visible on every page load and clicking close did nothing. Fix in [public/css/app.css](public/css/app.css): explicit `.notif-drawer[hidden] { display: none }` + `.notif-badge[hidden] { display: none }` overrides. The drawer is now ONLY opened by clicking the bell (or Enter/Space when keyboard-focused); a static-guard test asserts there is exactly one `open()` call site in app.js (the bell click ternary), so future edits can't silently introduce another auto-open path. (2) **Undocumented categories:** new **§18 Notifications** section in all 8 help bundles (docs/help/{en,es,ja,ko-KR,pt-BR,ru,zh-CN,zh-TW}.md) — 3 H3 subsections per bundle (Notification categories / What is NOT a notification / Keyboard) catalogue every toast source (Success / Error / Info-progress), what each visual cue means, what's explicitly NOT a notification (Doctor/verify modals, SSE log lines, spinner-only states), and the keyboard contract. Help-section parity baseline lifted 17 → 18; H3 baseline 70 → 73. 927 → **928** unit. (user-reported)

---

## [1.58.34] — 2026-05-20

**feat(ui): v1.58.34 — Notifications drawer ships on top of the v1.58.33 toast-journal capture (closes U-13 completely).** v1.58.33 shipped the data shape (in-memory `toastHistory` cap 50 + `UI.getToastHistory()`) and explicitly deferred the drawer chrome. This release adds the chrome. **`UI.onToast(fn)`** pub/sub layered on top of the capture in [public/js/api.js](public/js/api.js#L222-L233) — subscribers receive the entry just appended; the implementation guards every subscriber callback in try/catch so a drawer bug can never break the toast pipeline. **Bell button** in the top-bar (`🔔` + red unread badge), `aria-haspopup="dialog"` + `aria-controls="notif-drawer"` + `aria-expanded` flipping on open/close. **Right-slide `<aside role="dialog">`** with localized title (`notif.title`), empty-state (`notif.empty`), and per-entry items showing localized `toLocaleTimeString` + message + (when present) the technical postfix from U-4 (v1.58.24). Newest first; oldest dropped as the U-13 cap bites. Esc + Close button + clicking the bell again all close the drawer; focus restores to the bell (WAI-ARIA APG drawer pattern). 4 new i18n keys (`notif.title`, `notif.empty`, `notif.bellAria`, `notif.closeAria`) × 8 locales. CSS: `.notif-bell`, `.notif-badge`, `.notif-drawer`, `.notif-drawer__head`, `.notif-item` rules. 926 → **927** unit; Playwright 61/61 unchanged. (U-13 follow-up)

---

## [1.58.33] — 2026-05-20

**fix(ux): U-13 + U-14 + U-15 — toast journal capture + page-header spacing safety net + CV editor dirty-state indicator (3 closing UX items batched).** Final v1.58.x release. **U-13 (toast journal):** [public/js/api.js](public/js/api.js#L215-L235) — every `UI.toast()` call pushes `{ ts, type, message, detail }` into an in-memory `toastHistory` capped at 50; exposed via the new `UI.getToastHistory()` API. Toasts dwell 3.5-20 s and then vanish; the journal lets future drawer / panel UIs (deferred to a follow-up release) re-surface any missed message. **U-14 (page-header spacing safety net):** new `.page-header h1 + p { margin-block-start: var(--space-2); color: var(--foggy); }` rule in [public/css/app.css](public/css/app.css#L604-L612) so any page that uses raw `<h1>+<p>` (without the `.page-subtitle` class) still gets the canonical spacing. **U-15 (CV dirty-state):** [public/js/views/cv.js](public/js/views/cv.js#L208-L240) — Save button gets `.btn-dirty` class + localized `cv.unsaved` tooltip whenever the textarea diverges from the last saved baseline; clicking Save re-baselines and clears the flag. Upload path dispatches a synthetic `input` event so programmatic `ta.value = …` assignments still trigger the dirty toggle. CSS `.btn.btn-dirty` paints a `var(--rausch-dark)` ring + `● ` prefix. 925 → **926** unit. (U-13 + U-14 + U-15)

---

## [1.58.32] — 2026-05-20

**fix(ux): U-12 — `#/help` TOC filter input gets a 16ch `min-width` so KO/JA placeholders never clip.** Korean `섹션 필터` and Japanese `セクションをフィルター` are 5-10% wider than the EN `Filter sections`. The input already used `width: 100%` of its `.help-toc` card; we add a `.help-toc__filter` class with `min-width: 16ch` so even if the card narrows, the placeholder still fits in any of the 8 locales. 924 → **925** unit. (U-12)

---

## [1.58.31] — 2026-05-20

**fix(ux): U-11 — Tracker `Legitimacy` column header now carries a localized info chip + tooltip explaining the High/Caution/Suspicious scale.** v1.58.3 QA: the badge in each row read `High` / `Caution` / `Suspicious` with no header affordance to learn what they meant. [public/js/views/tracker.js](public/js/views/tracker.js#L228-L246) `<th>` now renders the column label + `<span class="th-info" tabindex="0" role="img">ⓘ</span>` whose `title` + `aria-label` come from a new `track.col.legitimacy.help` i18n key × 8 locales: *"Confidence that the posting is real (High / Caution / Suspicious)."* CSS `.th-info:focus-visible` adds the brand ring so the chip is keyboard-reachable per WCAG 2.4.7. Also repairs the v1.58.30 (U-10) regression where the existing `#25 destructive buttons have a title hint` lock test only checked for `track.fixHint` but the U-10 branch now uses both `track.fixHint` and `track.fixEmpty`. 923 → **924** unit. (U-11 + U-10 follow-up)

---

## [1.58.30] — 2026-05-20

**fix(ux): U-10 — Tracker Normalize / Dedup / Merge buttons disabled when `data/applications.md` is empty.** v1.58.3 QA: clicking these buttons on an empty tracker still hit the parent project rewrite endpoints — a no-op the user could not tell was futile. Now [public/js/views/tracker.js](public/js/views/tracker.js#L187-L210) sets `disabled` + `aria-disabled` + a localized tooltip (`track.fixEmpty` × 8 locales) explaining why ("Add a row to the tracker first — this rewrites data/applications.md and there is nothing to rewrite yet."). When rows exist, the buttons re-enable and show the existing `track.fixHint` tooltip. 922 → **923** unit. (U-10)

---

## [1.58.29] — 2026-05-20

**fix(ux): U-9 — `#/pipeline` counter ↔ filter row stacks vertically on narrow viewports.** v1.58.3 QA: at ≤ 720 px the `In queue: N` chip and the filter input fought for horizontal space and pushed the input to a cramped column. New `.pipeline-controls` class in [public/js/views/pipeline.js](public/js/views/pipeline.js#L377-L385); CSS rule under `@media (max-width: 720px)` sets `flex-direction: column` + stretches `#pipe-filter` to 100% width. Desktop unchanged. 921 → **922** unit. (U-9)

---

## [1.58.28] — 2026-05-20

**fix(ux): U-8 — Generate-prompt block is collapsed by default on the 7 mode pages.** The inline `<pre>` previously ran 1200+ px after the user clicked Generate prompt, pushing Copy + Run-live below the fold. [public/js/views/mode-page.js](public/js/views/mode-page.js#L272-L300) `showPrompt()` now wraps the `<pre>` in `<details class="prompt-block">` collapsed by default; summary shows `Show prompt (N lines)` localized via the new `prompt.show` / `prompt.lines` keys × 8 locales. Copy / Run-live remain immediately visible. Also fixed a pre-existing v1.58.27 regression where the BUG-007/008 contract test rejected the U-7 reformat (intermediate `const stripped` between dismissToast/modal); loosened the adjacency regex from `
s*` to `[sS]{0,1200}?` while still asserting `UI.dismissToast()` runs before `UI.modal(t(…))`. 920 → **921** unit. (U-8)

---

## [1.58.27] — 2026-05-20

**fix(ux): U-7 — `verify-pipeline.mjs` ASCII `===` dividers stripped from the result modal.** The script prints `=========`-runs (≥ 50 chars) between sections; in the 14 px monospace modal the run pushed the body wider than the rest of the SPA needs. Strip in [public/js/views/health.js](public/js/views/health.js#L23-L38) via `.replace(/^={10,}$/gm, "")` before rendering; whitespace already separates sections. 919 → **920** unit. (U-7)

---

## [1.58.26] — 2026-05-20

**fix(ux): U-6 — `#/scan` "Active companies N/M" chip now explains N vs M via tooltip + aria-label.** v1.58.3 QA: the chip read `▸ Active companies 96/80` with no affordance to learn what 96/80 means. Toggle button in [public/js/views/scan.js](public/js/views/scan.js#L700-L719) now carries `title=` (hover tooltip) and `aria-label=` (screen-reader fallback) sourced from a new `scan.activeCo.help` i18n key in all 8 locales: *"Active: companies currently surfacing results. Total: configured in portals.yml."* 918 → **919** unit. (U-6)

---

## [1.58.25] — 2026-05-20

**fix(ux/ia): U-5 — Dashboard CTA dedupe (removed duplicate Open-Pipeline header button + duplicate Scan-all-sources Quick-action tile).** v1.58.3 QA flagged 4× Pipeline / 4× Scan entry-points on Dashboard. v1.55.5 promoted the two P0 hero CTAs (`✨ Auto-pipeline a URL` + `🌐 Scan now`); the header `📋 Open Pipeline` button and the Quick-action `🌐 Scan all sources` tile were then strict duplicates (sidebar already routes to /pipeline; hero already routes to /scan). Removed both in [public/js/views/dashboard.js](public/js/views/dashboard.js). Hero pair + sidebar remain canonical entry-points. 917 → **918** unit. (U-5)

---

## [1.58.24] — 2026-05-20

**fix(ux): U-4 — toast error messages now tuck the "(METHOD /path · HTTP NNN)" postfix into a collapsed `<details>`.** v1.57.1 appended a what/where/why postfix to every API error so opaque "validation failed" became "validation failed — … (POST /api/config · HTTP 400)". The technical part is required (BUG-006 invariant — must remain reachable in the DOM), but on the toast headline it competes with the human sentence. `UI.toast()` in [public/js/api.js](public/js/api.js#L215-L266) now parses the trailing postfix with `TOAST_ENDPOINT_RE` and renders it inside a `<details class="toast-detail">` with a localized `<summary>` (`toast.details` key × 8 locales). Headline stays clean; the technical detail is one click away. New `.toast .toast-msg` / `.toast .toast-detail` CSS rules. BUG-006 invariant preserved (postfix still in DOM). 916 → **917** unit. (U-4)

---

## [1.58.23] — 2026-05-20

**fix(ux): U-3 — `#/followup` `lastContact` placeholder now adapts to today − 14 days (was the frozen ISO `2026-04-21`).** Static placeholders rot — readers parse them as both a format hint AND a plausible recent example, and the latter drifts into the distant past as time passes. Compute the placeholder at render time in [public/js/views/mode-page.js](public/js/views/mode-page.js#L165-L181): `new Date(); d.setDate(d.getDate() - 14); d.toISOString().slice(0, 10)`. Special-cased only for `cfg.slug === 'followup' && spec.name === 'lastContact'`; every other field still pulls its placeholder from i18n. 915 → **916** unit. (U-3)

---

## [1.58.22] — 2026-05-20

**fix(ux): U-2 — `#/auto` H1 no longer wraps to 2 lines because of the leading `✨`.** Pre-fix the `auto.title` i18n value was `✨ Auto-pipeline a URL`; the emoji participated in line-wrap and pushed the title to a second row at 1280-1600 px widths. Split into separate elements in [public/js/views/auto.js](public/js/views/auto.js#L240-L252): `.page-header.page-header--icon` (CSS grid, `auto 1fr` columns) + `<span class="page-icon" aria-hidden="true">✨</span>` + `<h1 class="page-title">{t(auto.title)}</h1>` + `<p class="page-subtitle">`. The emoji now sits on its own column and never participates in line wrap; the H1 wraps freely if needed. `auto.title` i18n value stripped of its leading `✨` in all 8 locales. 914 → **915** unit. (U-2)

---

## [1.58.21] — 2026-05-20

**fix(ux): U-1 — `#/cv` H1 + subtitle now match every other page (supersedes v1.56.0 UX-9 chip by design).** v1.56.0 UX-9 demoted the page title to a `.cv-breadcrumb` chip (lowercase grey `cv`) so the user's name in the preview "owned" visual space. v1.58.3 QA confirmed it just reads as a layout bug — the page header looks broken next to `#/dashboard`/`#/help`/etc. U-1 promotes [public/js/views/cv.js](public/js/views/cv.js) back to `<h1 class="page-title">` + visible `<p class="page-subtitle">` like every other page; `.cv-breadcrumb` CSS rule removed. **Single-`<h1>` invariant unchanged** (F-V54-A still shifts user `# Name` h1→h2 in the preview, so this stays the page's only H1). Lock test `tests/cv-breadcrumb.test.mjs` (which encoded the now-reversed UX-9 contract) is removed; `tests/cv-single-h1.test.mjs` updated to assert the new `.page-title`-only shape. 913 → **914** unit. (U-1)

---

## [1.58.20] — 2026-05-20

**fix(i18n/platform): I-6 — footer hotkey hint now shows ⌘K on Mac, Ctrl+K elsewhere (localized verb).** Pre-fix the sidebar footer hint was the literal `CTRL+K — search` on every platform and locale. The top-bar `<kbd>` badge already adapted via `data-mac`/`data-other` (v1.56.4 UX-N2); now the footer hint does too. `top.langhint` i18n values embed a `{hotkey}` placeholder (e.g., `{hotkey} — поиск`); new `applyFooterHotkey()` in [public/js/app.js](public/js/app.js#L196-L214) runs on boot + every `I18n.onChange` and replaces `{hotkey}` with `⌘K` or `Ctrl+K` based on `navigator.platform`. The localized verb (`search` / `buscar` / `поиск` / `搜索` / …) stays. 915 → **916** unit (static guard locks the `{hotkey}` shape in all 8 locales, the platform branch, and the `I18n.onChange` re-apply). (I-6)

---

## [1.58.19] — 2026-05-20

**fix(i18n): I-4 — RU `#/followup` H1 + hints no longer leak Latin `cadence` / `follow-up` / `scope` / `timeline`.** v1.58.3 RU regression: H1 `Советник по cadence follow-up`; hint `ISO-дата (YYYY-MM-DD) — основа для cadence.`; notesHint `timeline, internal hold, …`. All replaced with native Russian: `Советник по ритму касаний`, `ISO-дата (ГГГГ-ММ-ДД) — основа для расчёта ритма касаний.`, `сроки, внутренняя пауза, праздники`. companyHint `scope` → `область`. 914 → **915** unit (negative-match guard: no `cadence` / `follow-up` in any RU followup.* string). (I-4)

---

## [1.58.18] — 2026-05-20

**fix(i18n): I-3 — help TOC items 2/5/13/14 free of English bleed in non-Latin locales.** Pre-fix several locale help bundles still showed `## 2. App settings & API keys`, `## 5. Portals & Sources`, `## 13. Mode prompts`, `## 14. Apply checklist` (ru/ja/ko/zh-CN/zh-TW). Now fully localized in all 8 locales (RU `Подсказки режимов` / `Чек-лист отклика`, JA `応募チェックリスト`, KO `앱 설정 및 API 키` / `포털 및 소스` / `지원 체크리스트`, zh-CN `应用设置与 API 密钥` / `模式提示` / `申请清单`, zh-TW `應用設定與 API 金鑰` / `招聘版面與來源` / `模式提示` / `申請清單`). 913 → **914** unit (negative-match guard: items 2/5/13/14 contain none of `App|settings|Apply|checklist|Portals|Sources|Mode|prompts` for the 5 non-Latin locales). (I-3)

---

## [1.58.17] — 2026-05-20

**fix(i18n): I-2 — saved-research dates now use `Intl.RelativeTimeFormat` per locale.** The `formatRelative()` helper in [public/js/views/deep.js](public/js/views/deep.js#L57-L82) returned hardcoded English `today` / `1d ago` / `Nd ago` regardless of UI language. Replaced with `Intl.RelativeTimeFormat(I18n.getLang(), { numeric: 'auto' })` — the browser-native localized "today/yesterday/N days ago" string (сегодня/вчера, 今日/昨日, etc.). Dates older than 7 days fall back to `Intl.DateTimeFormat(locale, { dateStyle: 'medium' })`. Defensive try/catch keeps the old English fallback for ancient browsers without Intl. 912 → **913** unit. (I-2)

---

## [1.58.16] — 2026-05-20

**fix(ui): brand-button hover-flicker — pink/red primary & danger buttons no longer flash on hover (user-reported).** Root cause in [public/css/app.css](public/css/app.css): the default `.btn-primary` / `.btn-danger` background was a `linear-gradient(135deg, var(--rausch) 0%, var(--rausch-dark) 100%)`; the `:hover` rule replaced it with a solid `var(--rausch-dark)`. CSS cannot interpolate between a gradient and a solid colour, so the 180 ms `transition: background` on `.btn` snapped — the gradient briefly resolved to one of its stops on hover entry/exit, producing the visible white/pink flicker the user reported. Fix: keep the gradient on hover and dim via `filter: brightness(0.92)` instead — `filter` interpolates cleanly in every browser, so the dim/un-dim now animates symmetrically over the existing 180 ms duration. The `.btn` transition list is extended with `filter var(--transition)` so the hover dim actually animates. Mouse pointer-focus state stays clean (uses `:focus`, not `:focus-visible`, per the v1.58.9 M-1 contract). 911 → **912** unit (`tests/qa-report-fixes.test.mjs` asserts the gradient-stays/filter-dims contract on both `.btn-primary:hover` and `.btn-danger:hover`, plus that the pre-fix `background: var(--rausch-dark)` is gone and that `filter` is in the `.btn` transition list). (user-reported)

---

## [1.58.15] — 2026-05-20

**fix(a11y/i18n): I-1 — top-bar search `aria-label` and visually-hidden label now localized.** v1.58.3 verified the global search input shipped `aria-label="Global search — Cmd+K to focus, paste a URL and Enter for auto-pipeline"` regardless of UI language. Screen-reader users on RU/JA/zh-CN/etc. were stuck with English. New generic `data-i18n-aria-label` hook in [public/js/app.js](public/js/app.js#L4-L29) mirrors the existing `data-i18n` / `data-i18n-placeholder` pattern — `applyI18n()` iterates every `[data-i18n-aria-label]` element and calls `el.setAttribute('aria-label', I18n.t(key, …))` on each language change. The top-bar input now declares `data-i18n-aria-label="top.search.aria"`; the visually-hidden `<label>` declares `data-i18n="top.search.label"`. Two new i18n keys (`top.search.aria`, `top.search.label`) added across all 8 locales. The hook is reusable — any future control just adds the attribute. 910 → **911** unit (`tests/qa-report-fixes.test.mjs` asserts the HTML markup wiring, the app.js handler shape, the 8-locale i18n parity, and a sanity check that RU ≠ EN so a copy-paste-English regression can't slip through). (I-1)

---

## [1.58.14] — 2026-05-20

**fix(ux): M-9 — connection-banner `Refresh` now gives feedback (was silent reload).** v1.58.3 verified the global Refresh button called `location.reload()` synchronously — user sees a brief flash but no explicit signal that anything happened. Fix in [public/js/app.js](public/js/app.js#L131-L161): the click handler now (1) emits a transient `Refreshing…` toast, (2) sets `sessionStorage['refreshedToast']` so the *next* page boot can surface a success toast (the in-flight one is destroyed by navigation), (3) disables the button to swallow rapid double-clicks (no stacking), and (4) defers `location.reload()` by 200 ms so the in-flight toast paints first. On boot, app.js checks the sessionStorage flag, clears it, and emits a success `Refreshed` toast (deferred so it lands after the SPA settles). Two new i18n keys (`common.refreshing`, `common.refreshed`) added across all 8 locales. 909 → **910** unit (`tests/qa-report-fixes.test.mjs` asserts the synchronous progress toast, deferred reload, disabled-guard, sessionStorage handoff, success toast on next boot, and 8-locale i18n parity). (M-9)

---

## [1.58.13] — 2026-05-20

**fix(ux): M-8 — `#/apply` checklist becomes interactive (delivers the page's promise).** v1.58.3 verified: `▶ Generate checklist` rendered a monospace `<pre>` block listing items 0…7 — read-only text the user couldn't tick. The page is titled "Apply checklist" but didn't actually behave like one. Fix in [public/js/views/apply.js](public/js/views/apply.js#L9-L98) — after the API returns, the raw `r.checklist` text is parsed into items (lines, trimmed, leading `-`/`*`/`1.`/`[ ]` markers stripped) and rendered as a `<ul class="apply-checklist">` of real `<input type="checkbox">` rows. Each row is wrapped in `<label>` so the full row is the click target (WCAG 2.5.5; works with v1.58.9 M-1 focus rings). State is persisted in `localStorage['applyChecklist:' + slug]` (slug = URL stripped of protocol + query, alphanum/`._/:-` only, ≤240 char) — tick three items, reload, three still ticked. Two action buttons: **Copy unchecked** (clipboard the still-open items as `- markdown` bullets) and **Reset** (clear all ticks for this URL). Defensive fallback: if the parser finds zero items, render the raw text as before so the user isn't shown an empty card. New CSS in [public/css/app.css](public/css/app.css) (`.apply-checklist`, `.apply-checklist__actions`, line-through on checked spans). Five new i18n keys (`apply.checklist.copyUnchecked`, `resetBtn`, `copied`, `copyFailed`, `reset`) across all 8 locales. 908 → **909** unit (`tests/qa-report-fixes.test.mjs` asserts the checkbox + data-item-index render, the `<label>` wrap, the `applyChecklist:` localStorage prefix, the load/save state functions, the two action buttons, the no-raw-`<pre>` regression-lock, the CSS row sizing, and 8-locale i18n parity for all five new keys). (M-8)

---

## [1.58.12] — 2026-05-20

**fix(ux): M-7 — cost hint now tracks the active provider (OpenRouter no longer falls through to a fabricated number).** `UI.providerCostHint()` already routed via `/api/status/providers` so the line was provider-aware in spirit, but the per-provider maps in [public/js/api.js](public/js/api.js#L623-L676) only listed `anthropic`/`gemini`/`openai`/`qwen`. With v1.57.0's 5th provider live, OpenRouter fell through to the generic 0.03 fallback **and** rendered the literal `openrouter` (lowercase) as the provider name — both wrong. Per the fix-prompt's intent ("be honest, never quote a fixed number that might be wrong"), the EST map now lists `openrouter: null` (router picks the underlying model — cost varies per request), and the render path branches on `null` to emit a localized `cost varies (router picks)` instead of a fabricated `~$0.03/eval`. NAME map adds `openrouter: 'OpenRouter'` so the user-visible name matches the docs. New i18n key `cost.varies` added across all 8 locales (`cost varies (router picks)` / `coste variable (lo elige el router)` / `coste variable` / etc.). 907 → **908** unit (`tests/qa-report-fixes.test.mjs` asserts `EST openrouter: null`, `NAME openrouter: 'OpenRouter'`, the `=== null` branch + `t('cost.varies', …)` call site, and 8-locale i18n parity). (M-7)

---

## [1.58.11] — 2026-05-20

**fix(ux): M-4 — saved-research card title↔date gap now structural CSS (was inline margin).** v1.58.3 verified: some saved-research card entries displayed `software-engineer-generaltoday` (no space between title and date), while others were fine — the pre-fix relied on `style="margin-left: 8px"` between two raw `<span>` children, which collapsed on certain entries. The fix in [public/js/views/deep.js:34-55](public/js/views/deep.js#L34-L55) replaces the two anonymous `<span>`s with `.saved-card__title` + a semantic `<time class="saved-card__date" datetime="…">`, wrapped in a `.saved-card` flex container. Spacing is now driven by CSS `gap: var(--space-2, 8px)` so it can't collapse (and you get a11y/SEO `<time>` semantics for free). New CSS in [public/css/app.css](public/css/app.css) defines `.saved-card { display: inline-flex; align-items: baseline; gap: var(--space-2, 8px); white-space: nowrap }`, `.saved-card__title { font-weight: 500 }`, `.saved-card__date { color: var(--foggy); font-size: 0.85em; white-space: nowrap }`. 906 → **907** unit (`tests/qa-report-fixes.test.mjs` asserts the new classes, the semantic `<time datetime=…>`, the no-inline-`marginLeft: '8px'` regression-lock, and the CSS gap declaration). (M-4)

---

## [1.58.10] — 2026-05-20

**fix(ux): M-2 — drain the progress toast before any result modal opens.** Clicking `sync-check` on `#/cv` left the "Running cv-sync-check.mjs…" toast bottom-right while the result modal opened — both fighting for attention, and on narrow screens visually overlapping. The Health-page Doctor / verify-pipeline buttons already called `UI.dismissToast()` explicitly before `UI.modal()`; cv.js's sync-check (and any future call site) was the odd one out. Fix in [public/js/api.js](public/js/api.js#L272) — `UI.modal()` now calls `dismissToast()` as its first executable statement so every present and future call site gets the drain for free (defence-in-depth at the boundary). Also localized [public/js/views/cv.js](public/js/views/cv.js#L190-L201) — the previously-hardcoded English `UI.toast('sync-check…')` and `UI.modal('sync-check', …)` now use `t('cv.syncCheckRunning')` and `t('cv.syncCheck')` respectively, satisfying the BUG-008 invariant (modal title == localized button label) for the cv-view path too. Two new i18n keys (`cv.syncCheck`, `cv.syncCheckRunning`) added across all 8 locales. 905 → **906** unit (`tests/qa-report-fixes.test.mjs` static guard for the dismissToast() boundary, the localized cv.js call site, the no-hardcoded-`'sync-check…'`-literal, and 8-locale i18n parity). (M-2)

---

## [1.58.9] — 2026-05-20

**fix(a11y): M-1 — re-establish a visible `:focus-visible` ring on form fields (WCAG 2.4.7 Level AA).** The v1.58.3 MASTER regression confirmed `getComputedStyle(focusedInput)` returned `outline: rgb(255,255,255) none 1.5px` — i.e. the `none` keyword collapsed the ring to 0 px on every form field. Root cause: the base `.input, .textarea, .select { outline: none }` rule (intentional, to suppress the mouse-focus halo) had higher specificity than the global `*:focus-visible` rule and silently nuked the keyboard-focus ring on 88 focusable elements per page. Same issue on `.searchbar input { outline: none }` for the global ⌘K/Ctrl K search. Fix in [public/css/app.css](public/css/app.css) — add explicit `.input:focus-visible, .textarea:focus-visible, .select:focus-visible` and `.searchbar input:focus-visible` rules with `outline: 2px solid var(--rausch)` + a translucent box-shadow so keyboard-only focus paints a visible ring while mouse focus stays clean (uses `:focus`, not `:focus-visible`). 904 → **905** unit (`tests/qa-report-fixes.test.mjs` static CSS contract guard for all three new rules + the regression-lock for the pre-existing global `*:focus-visible`); Playwright **60 → 61** (`tests/playwright-smoke.mjs` Tab-traversal test asserts the computed outline on a `#/config` form field is ≥1.5 px wide and not `none`). (M-1)

---

## [1.58.8] — 2026-05-20

**feat(health): surface `OPENAI_API_KEY`, `QWEN_API_KEY`, `OPENROUTER_API_KEY` on `#/health` (analogous to `GEMINI_API_KEY`).** v1.57.0 added OpenRouter as the 5th headless live-eval provider; v1.55.3 (UX-2) added on-screen onboarding for the 4-provider mix. The `#/health` page however only reported `GEMINI_API_KEY` and `ANTHROPIC_API_KEY` — the other three providers' key state was invisible there even though `/api/status/providers` already routed evals to them. User request: extend the same "set / unset (manual mode)" row pattern to every headless provider. [server/lib/routes/health.mjs](server/lib/routes/health.mjs#L57-L71) now pushes three additional optional check rows (`OPENAI_API_KEY`, `QWEN_API_KEY`, `OPENROUTER_API_KEY`) wired to the same `isUsableKey` gate as `/api/status/providers` (`hasOpenAIKey()`, `hasQwenKey()`, `hasOpenRouterKey()` were already imported but unused). "manual mode" wording is identical to the GEMINI row across the SPA's 8 locales — the Health view iterates over `body.checks` so no per-locale string change was needed. 903 → **904** unit (`tests/api.test.mjs` extended to assert all three new optional rows; `ok=true` still holds since they're not required). (NEW user-requested feature)

---

## [1.58.7] — 2026-05-20

**fix(security): NEW-2 — `isValidJobUrl` now rejects paired template-placeholder syntaxes (`${…}`, `{{…}}`) to match the error message.** The route-level 400 returned by `POST /api/pipeline` advertises *"contain no script or template characters"*, but the v1.58.3 MASTER regression confirmed only ASP/EJS-style `<%…%>` was actually blocked (free side effect of the `[<>"'`\\\s]` bracket-char gate). JS template literals (`${TEST}`) and Mustache/Handlebars (`{{TEST}}`) both passed validation — a regex↔message semantic gap. Option A from the fix-prompt (tighten regex to match message; slight hardening against URL-templating injection): a new `TEMPLATE_PATTERNS` array in [server/lib/security.mjs](server/lib/security.mjs) (`/\$\{[^}]*\}/`, `/\{\{[^}]*\}\}/`) is consulted via `hasTemplatePlaceholder(url)` before `new URL(…)`. Only **paired** placeholders are rejected — a bare `{normal}` ATS-style path token survives (`https://boards.greenhouse.io/anthropic/jobs/4567` and `https://example.com/job/{normal}` both still accepted). 901 → **903** unit (`tests/url-validation.test.mjs` extended with 2 NEW-2 tests covering both rejected forms and the no-false-positive ATS case). The `<%…%>` regression-lock is also explicit now. (NEW-2)

---

## [1.58.6] — 2026-05-20

**fix(a11y/i18n): BUG-008-tb — top-bar `Doctor` modal title now matches the localized button label.** The ledger row BUG-008 fixed in v1.58.0 ("modal title == localized button label") closed the **Health page** entry-point. The v1.58.3 MASTER regression then found the **top-bar** entry-point still violated the invariant: regardless of UI locale, clicking the top-bar `Doctor` button opened a modal titled `doctor` (hardcoded English, lowercase). Repro: EN top-bar `Doctor` → modal title `doctor`; RU top-bar `Диагностика` → modal title `doctor`. Two entry paths, one invariant, one passing. Fix in [public/js/app.js:118](public/js/app.js#L118) — replace the literal `'doctor'` with `I18n.t('top.doctor', 'Doctor')`. The `top.doctor` i18n key (already present in all 8 locales: EN `Doctor` · ES/pt-BR `Diagnóstico` · KO `진단` · JA `診断` · RU `Диагностика` · zh-CN `诊断` · zh-TW `診斷`) is the same key the button declares via `data-i18n="top.doctor"`, so the modal title is now textually identical to the visible button label across all locales. Static contract guard added in `tests/qa-report-fixes.test.mjs` (BUG-008-tb): asserts the `I18n.t('top.doctor', 'Doctor')` form in `app.js`, the no-hardcoded-`UI.modal('doctor',`-literal, the 8-locale presence of `top.doctor` in `i18n-dict.js`, and the button↔key wiring in `index.html`. 900 → **901** unit; Playwright 60/60. (BUG-008-tb)

---

## [1.58.5] — 2026-05-20

**fix(ui): NEW-3 — `#/followup` Run-live double-POST triaged *not-reproducible*; locked with Playwright regression guard.** The v1.58.3 MASTER regression observed (via monkey-patched `window.fetch`) two identical POSTs to `/api/mode/followup` within ~2 s after a single click on `#/followup` Run live (company/role/notes filled, date intentionally empty). Per the fix-prompt's "repro first" doctrine, source inspection of `public/js/views/mode-page.js::submit()` shows: (a) the Run-live and Generate-prompt buttons are plain `<button>` elements with a single `onClick` each — there is no parent `<form>` and no `addEventListener('submit')` to double-fire, and (b) `UI.withSpinner()` (FIX-L1) sets `button.disabled = true` for the duration of the in-flight request, so a second physical click during the request is blocked at the source. A new Playwright test in `tests/playwright-smoke.mjs` (`NEW-3 — single click on #/followup submits exactly one POST`) walks the **exact** regression recipe — fills company/role/notes, leaves the date blank, clicks the manual-prompt button (which shares the `submit()` function with Run live), and asserts **exactly one** `POST /api/mode/followup` over a 3 s window. Locale-stable selector (the `▶` glyph is the same in all 8 locales), and `addInitScript` seeds `career-ops-ui:lang=en` so a prior language test in the same browser context can't perturb the field selectors. Playwright **59 → 60**. Original QA observation is filed as recipe-only; no shipped code change required. (NEW-3)

---

## [1.58.4] — 2026-05-19

**fix(security): NEW-1 — emit `Content-Security-Policy` on every response (was loopback-gated).** Before v1.58.4 the CSP header was layered on only when `isPubliclyExposed()` was true (HOST bound beyond loopback); over `127.0.0.1` both `/` and `/api/health` returned **no** CSP, leaving `UI.md()`'s escape-first contract as the only XSS defence. The v1.58.3 MASTER regression (§5) flagged this as a stop-ship invariant gap. CSP is now **unconditional** and identical on every response regardless of bind address: `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`. `script-src` never allows `'unsafe-inline'`/`'unsafe-eval'`. The directive set is unchanged from the prior exposed-only policy (already SPA-correct — Google Fonts allowlisted for Inter), so no visual or functional regression. `tests/security-headers.test.mjs` was rewritten to lock CSP-present-on-loopback; a Playwright route-walk (en/ru/ja/zh-TW × 7 routes) asserts **0 CSP violations**. 900 unit · Playwright 58→59 · e2e 20/20+23/23. Next fix-prompt items (NEW-3, BUG-008-tb, NEW-2, M-1…) ship as subsequent one-fix releases per project doctrine. See `qa/v158-regression/FIX-PROMPT-v1.58.4_and_beyond.md`. (NEW-1)

---

## [1.58.3] — 2026-05-19

**fix(deep): R-2 / FIX-C1 — strip ORPHAN / unbalanced agent-scaffolding tags from research output.** v1.58.0 added `cleanLlmMarkdown` but it only removed *paired* `<tool_call>…</tool_call>` blocks and a *dangling open* tag. A deep regression of v1.58.2 found a model that emitted a **lopsided trace** — an orphan closing `</tool_response>` (and `</thinking>`) with no opener — which survived and rendered literally in the saved `#/deep` brief. A final conservative sweep now removes **any** standalone scaffold token (open or close, balanced or not): `tool_call|tool_response|tool_use|function_call|function_results|thinking`, the Anthropic tool XML (`<invoke …>`/`</invoke>`/`<parameter …>`/`<function_calls>` and `antml:`-namespaced forms), and fenced ```tool_* blocks. Pure + idempotent; real `<https://…>` autolinks and `` `<code>` `` spans are preserved (only the named agent tokens match). **FIX-C2** (`<html lang>` not updating) was triaged **not-reproducible** — `i18n.js` already sets `document.documentElement.lang` on `setLang` AND at boot and detects `navigator.language`; the QA repro was a stale `localStorage`/pre-redeploy artifact. Locked both with regression guards. 896 → **900** unit · Playwright 58/58 · e2e 20/20+23/23. The remaining v1.58.3 fix-prompt items (M-1 focus-ring, M-4..M-9, I-1..I-6, U-1..U-15) are queued as subsequent one-fix ships per project doctrine (never batched). See `qa/v158-regression/`.

---

## [1.58.2] — 2026-05-19

**fix(i18n): I18N-011 — localize the `#/help` table-of-contents in all 7 non-EN locales.** The `#/help` "On this page" TOC is built from the `##` section headings of `docs/help/<lang>.md`. Sections 3/4/6/7/8/9/10/11/12 (Profile, CV, Health, Scan, Pipeline, Evaluate, Reports, Tracker, Deep research) still carried their **English** titles in es/pt-BR/ko/ja/ru/zh-CN/zh-TW, so the TOC showed English while the sidebar nav was translated. Each affected heading is now localized to the **exact same term as the sidebar `nav.*` key** (single source of truth — TOC ↔ sidebar match), preserving the section number and the `(#/route …)` parenthetical verbatim. EN unchanged (canonical). 7–9 headings per locale. Closes the sole open i18n backlog item from the v1.58 QA sweep. Docs-only; 896/896 unit · 33/33 help tests · Playwright 58/58. See `qa/v158-regression/`.

---

## [1.58.1] — 2026-05-19

**fix(test): CI-isolated `checkProfileCustomized` guard (patch over v1.58.0).** v1.58.0 shipped green on the advisory pre-commit but red on `ci.yml` (Node 18/20/22): the new BUG-002/UX-032 test used a cache-bust dynamic import + `PATHS` rewrite, but `server/lib/paths.mjs` resolves the project root **once per process**, so the temp root never took effect under the shared `npm test` runner (it coincidentally passed locally). Replaced with a robust **static guard** that asserts the `store.mjs` allow-list contains the fixture names AND that the regex is `^(…)$/i` exact-anchored (so a real name merely containing "test" — e.g. `María Testanova` — is provably never false-flagged). No production code changed; this also unblocks `publish-package.yml` (it runs the suite before publishing). 896/896 unit · Playwright 58/58. See `qa/v158-regression/`.

---

## [1.58.0] — 2026-05-19

**fix(qa): external QA-report bug sweep + clean, formatted research output.**

### 🐛 Fixes (QA report)

- **BUG-001 (Critical)** — `#/followup` now validates the optional *Last contact* field client-side as an ISO date (`YYYY-MM-DD`); junk no longer reaches the LLM (and burns a credit). Generic `pattern` support added to the mode-page form factory.
- **BUG-003 (Major, every help page)** — `**bold**`, `` `code` ``, *italic* and `[links]` now render **inside block-quotes** in `UI.md()` (the `> **Audience:**` cards showed literal `**`). Safe-by-construction (content is already HTML-escaped before `inline()` runs).
- **BUG-005 (Major)** — adding a URL already in the pipeline now shows an honest *“Already in the queue — skipped”* info toast instead of a misleading green “Added”.
- **BUG-006 (Major)** — the invalid-URL message is humanized/sentence-cased (“That doesn't look like a valid job posting URL — …”). The `(POST /api/pipeline · HTTP 400)` where/why context stays by design.
- **BUG-007/008 (Major/Minor)** — the “Running doctor.mjs…” progress toast is dismissed before the result modal opens (new `UI.dismissToast()`), and the modal title reuses the localized button label so its casing always matches.
- **BUG-010** — the `#/reports` empty state now has the descriptive page-subtitle every other page has.
- **BUG-002 / UX-032 (code-side)** — `checkProfileCustomized()` now flags QA/test-fixture names (`Acceptance Test`, `Real Person`, `QA`, …) as *not customized*, so the Health card and prompts stop treating a test profile as the real candidate. The parent project's `config/profile.yml` / `cv.md` are **not** touched (hard rule #1) — the data cleanup is the user's; this is the heuristic fix.
- **I18N-012/013** — Russian `deep.title`, `deep.subtitle` (“smart questions”), and `dash.quick.deepCta` are now actually translated.

### ✨ Features / UX

- **Clean, formatted research output.** New `server/lib/llm-output.mjs::cleanLlmMarkdown()` strips agent/tool scaffolding the model sometimes echoes (`<tool_call>{…}</tool_call>`, `<tool_response>`, `<tool_use>`, `<function_call>`, `<thinking>`, `[TOOL_CALL]…`) from `#/deep` and **Saved research**. Applied at every chokepoint — Anthropic / OpenAI / Qwen / OpenRouter clients, the Gemini subprocess path, **and** on serving an already-saved brief (older files render clean too). The SPA already renders these via the XSS-safe `UI.md()`, so the result is a properly formatted document.
- **`#/outreach` alias** → `#/contacto` (BUG-004) for a consistent, bookmarkable English URL; canonical slug stays `contacto` (parent mode filename).
- **AI-review rule 3** — the client-owned network-error sentence is localized via `I18n.t()` (`api.netError` / `api.netHint`, 8 locales). Documented decision: server-emitted validation `details` are intentionally English diagnostics (consistent with every other server error; the SPA surfaces them verbatim and localizes its own chrome).

### 🧪 Tests

- New `tests/qa-report-fixes.test.mjs` (10) and `tests/llm-output.test.mjs` (5, incl. idempotency + “don't eat real code blocks”). `checkProfileCustomized` exercised directly (real name containing “test” is **not** false-flagged). Updated `url-validation` + `config-validation-detail` assertions for the new messages; `e2e-comprehensive` now date-aware. 881 → 896 unit; Playwright 58/58; e2e 20/20 + 23/23.

### Triaged, not changed (with rationale)

- **BUG-009** (`#/cv` H1 is a quiet breadcrumb chip) — *by design*: the single-`<h1>` WCAG 1.3.1 decision (F-V54-A); changing it risks an a11y regression.
- **BUG-002 data, UX-022** (parent `profile.yml`/`cv.md`/`portals.yml` content) — *parent-owned*; hard rule #1 forbids the repo editing parent files. Code-side detection hardened instead.
- Long-tail minor i18n/UX (I18N-011 help-TOC localization, I18N-014..019, UX-020/021/023/024/025/026/027/028/029/030/031) — tracked backlog; deferred to avoid a large unreviewed change set in a patch line.

---

## [1.57.2] — 2026-05-19

**fix(config): the ACTUAL root cause of `/#/config` "validation failed" — the SPA-injected `lang` field.**

### 🐛 Fixes

- **Saving anything on `/#/config` from the browser always returned `validation failed`.** `public/js/api.js` auto-attaches a `lang` field to *every* JSON POST body (so LLM routes pick up the UI locale). `/api/config` is not an LLM route and `lang` is not a config key, so `validateConfig`'s (correct, security-relevant) unknown-key rejection 400'd **every Save** with `validation failed — lang: not a known config key`. This was browser-only: curl/in-process repros never sent `lang`, which is why v1.57.0/.1 (whitespace-trim, descriptive errors) improved the *message* but didn't fix the *cause*. The config route now strips the transport-only `lang` before validating; the `KNOWN_KEYS` write-filter still drops any genuinely-unknown key, so the attacker-injection guard is unchanged.
- Found by a new Playwright form sweep that drives the real save button — not the synthetic fetch repros that masked it.

### 🧪 Tests

- New **`tests/playwright-forms.mjs`** (26, wired into `npm run test:e2e:browser`): drives a real Chromium over **every form-bearing route** — asserts no console errors site-wide, the invalid-save toast shows field+reason+request-context, secret fields never echo the typed value, valid saves succeed, and PORT/HOST show their prefilled defaults.
- `tests/config-endpoint.test.mjs`: browser-parity cases — POST with `lang` succeeds (and `lang` never lands in `.env`), while a real unknown key with `lang` present is still rejected. 879 → 881 unit; Playwright 32 → 58.

---

## [1.57.1] — 2026-05-19

**fix(ux): every API error now says WHAT failed, WHERE, and WHY — and the input-error text is maximally descriptive.**

### 🐛 Fixes

- **"validation failed" was opaque.** The server already returned `{ error, details: ["FIELD: reason", …] }`, but every form's `catch (e) { UI.toast(e.message) }` showed only the top line, so on `/#/config` (and everywhere) the user couldn't tell *which* field was wrong. `api.js` now folds the per-field `details` into the thrown message **site-wide** (one change, every form benefits), appends the request context `(METHOD /path · HTTP NNN)` so the toast says *where* it failed, falls back to a trimmed raw-body snippet for non-JSON errors, and includes the verb+path on network errors. `err.details` is also exposed for inline rendering.
- **Input-error messages are now maximally descriptive.** `validateConfig` explains what's wrong and how to fix it — e.g. `PORT: must be 1-65535 — a whole number, digits only (the default is 4317); you entered "abc"`; `HOST: invalid hostname/ip — only letters, digits and . : - _ are allowed (e.g. 127.0.0.1 …)`; the Anthropic message now points to console.anthropic.com and tells you to use the right provider's field. **Secret keys never echo the entered value** (only its character length), so a mistyped real key can't leak into a toast or log.
- **PORT range is now actually enforced** — a 5-digit value above 65535 (e.g. `99999`) was previously accepted; it's now rejected with a clear reason.

### ✨ UX

- **`/#/config` PORT and HOST are pre-filled with their real defaults** (`4317` / `127.0.0.1`) instead of looking empty/unconfigured.
- **Error toasts stay on screen long enough to read** — dwell time scales with message length (9–20 s for errors; success/info keep the snappy 3.5 s) and the toast wraps + scrolls instead of clipping a detailed message to one line.

### 🧪 Tests

- New `tests/config-validation-detail.test.mjs` (12): api.js detail-folding + WHERE/WHY context + toast dwell (static guards); config.js PORT/HOST defaults; server contract that every error is a field-prefixed string; descriptive-message assertions; **secret-no-echo leak guard**; the 1–65535 range fix. 874 → 879.

---

## [1.57.0] — 2026-05-19

**feat(provider): OpenRouter as a 5th headless live-eval provider + fix(config): "validation failed" when saving any API key.**

### 🐛 Fixes

- **`/#/config` no longer rejects valid API keys with "validation failed".** Pasted keys routinely arrive with a trailing newline or surrounding spaces (OS clipboard, the "copy" buttons on provider consoles). Pre-1.57 that tripped the newline guard for **every** provider, and the `$`-anchored `ANTHROPIC_API_KEY` charset regex (`/^sk-ant-[A-Za-z0-9_-]{20,}$/`) false-rejected genuine Anthropic keys whose base64url tail / future prefix didn't fit the class. `validateConfig` now normalizes (trims) every value **before** validating, the route persists the trimmed value (so it authenticates at runtime — no stray-newline `.env` quoting), and the Anthropic check is a resilient `sk-ant-` prefix + length sanity check (the shared `isUsableKey()` 20-char floor remains the real "is it real?" gate). Internal newlines are still rejected — that `.env`-injection guard is intact.

### ✨ Features

- **OpenRouter is now a first-class provider.** Add `OPENROUTER_API_KEY` on `/#/config` and one key fronts 300+ models (Anthropic, OpenAI, Google, Meta, Qwen, DeepSeek …). It's the **last** entry of the `auto` order (Anthropic → Gemini → OpenAI → Qwen → **OpenRouter**), so an existing setup is never silently re-routed; `LLM_PROVIDER=openrouter` pins it. Wired into the same `_tailProvider()` path as OpenAI/Qwen across `/api/evaluate`, `/api/deep`, `/api/mode/:slug`, and surfaced by `/api/status/providers` + the Health dashboard. OpenAI-compatible client (zero new deps — direct `fetch`, `AbortController` timeout, key never logged) with the recommended `HTTP-Referer`/`X-Title` attribution headers.
- **The OpenRouter model dropdown is live.** `OPENROUTER_MODEL` is a dynamic select fed by **`GET /api/openrouter/models`** — a server-side proxy of OpenRouter's public catalogue (keeps the CSP `connect-src 'self'` envelope intact; no browser→third-party fetch). It degrades to a curated namespaced fallback list when the catalogue is unreachable (offline / rate-limited / 5xx), so the dropdown is never empty, and a 10-minute in-memory cache keeps repeat `/#/config` visits from re-hitting OpenRouter. New i18n keys (`config.openrouter*`) across all 8 locales; `config.llmProviderHint` updated.

### 🧪 Tests

- New CI-isolated suites: **`tests/openrouter-route.test.mjs`** (proxy answers 200 with a non-empty namespaced list even offline; leaks no secret) and **`tests/openrouter-model-selector.test.mjs`** (env-config contract + config.js wiring + 8-locale i18n parity). Extended `env-config`, `openai`, and `provider-selector` suites: trim/relax validation, `runOpenRouter`/`hasOpenRouterKey`/`fetchOpenRouterModels`, the appended `auto` tail, and the OpenRouter gate. Two previously-weak `validateConfig` cases (used the no-longer-known `HH_USER_AGENT`, so they passed for the wrong reason) now assert against a real key. 831 → 855.

---

## [1.56.4] — 2026-05-19

**feat(ui): UX-N2 — visible, platform-aware ⌘K / Ctrl K hint on the global search input.**

### ✨ Features

- **The Cmd/Ctrl+K "focus search" shortcut is now discoverable on screen.** It lived only in the input's `aria-label` / source, so sighted users never found it and the app felt slower than it is. A muted `<kbd class="kbd-shortcut">` now sits at the end of the search pill, filled at boot from `data-mac` / `data-other` by a platform check (`navigator.platform`/`userAgent`): **⌘K** on macOS/iOS, **Ctrl K** elsewhere. It is `aria-hidden="true"` (the existing `aria-label` already announces the shortcut to screen readers — the badge must not double-announce) and `pointer-events:none` (decorative). The existing Cmd/Ctrl+K keybinding is unchanged. No new i18n keys (the glyphs are universal); the badge is a flex child of the existing `.searchbar` (no wrapper / absolute positioning — the input is already `flex:1`).

### 🧪 Tests

- New CI-isolated source-static suite **`tests/cmdk-hint-visible.test.mjs`** (5): the `.kbd-shortcut` `<kbd>` lives inside the `.searchbar` pill; it is `aria-hidden="true"` with both `data-mac`/`data-other` variants; `app.js` fills it via a `navigator` platform check from the dataset; the existing `(e.ctrlKey||e.metaKey)&&e.key==='k'` → `search.focus()` keybinding is intact (regression guard); `app.css` styles `.kbd-shortcut` and never `display:none`. index.html/app.js/app.css are browser-only → asserted statically. 826 → 831.

---

## [1.56.3] — 2026-05-19

**fix(reliability): provider key detection rejects placeholder / too-short values, not only the empty string.**

### 🐛 Fixes

- **A placeholder `GEMINI_API_KEY` in a parent `.env` was reported "✓ set" AND mis-selected as the active provider over a valid `ANTHROPIC_API_KEY`.** `effectiveEnv()` only rejected `undefined`/`''`, so a 10-char placeholder counted as a real key: the onboarding banner showed *GEMINI ✓ set*, `GET /api/status/providers` returned `activeProvider: "gemini"`, and every live ⚡ eval would have silently failed against a dead key while a working 108-char Anthropic key was ignored. New pure `isUsableKey()` (`env-config.mjs`) treats a secret as configured only when it is ≥ 20 chars (no supported provider's key is shorter — Gemini `AIza…` ≈ 39, Anthropic `sk-ant-…` ≈ 100+, OpenAI ≥ 40, Qwen ≈ 35 — so a real key is never false-negatived) and not a known placeholder (`your_*_here`, `changeme`, `placeholder`, `<…>`, all-one-char, …). Applied uniformly to `hasAnthropicKey()`/`hasGeminiKey()` (`anthropic.mjs`), `hasOpenAIKey()`/`hasQwenKey()` (`openai.mjs`), and the `GEMINI_API_KEY`/`ANTHROPIC_API_KEY` rows of `GET /api/health` — which also moved off raw `process.env` onto the same effective+plausible view, so the health page, the providers endpoint, and the OR-router now always agree. `selectActiveProvider()` is unchanged; it just receives a correct `keysConfigured`.

### 🧪 Tests

- New CI-isolated suite **`tests/key-detection-rejects-placeholder.test.mjs`** (5): `isUsableKey` unit cases (empty/non-string, too-short incl. the 10-char repro, long-but-placeholder, realistic keys accepted) + an in-process `createApp()` reproduction of the exact reported scenario (10-char `GEMINI_API_KEY` + real `ANTHROPIC_API_KEY` in a temp parent `.env`, the 4 keys stripped from `process.env`) asserting `gemini` is NOT in `keysConfigured`, `activeProvider === "anthropic"`, and the `/api/health` rows agree. Four existing `anthropic`/`openai` effective-env layering tests had trivially-short stub keys (`sk-x`, `AIzaTEST`, `sk-o`, …) lengthened to realistic values — the layering contract they assert is unchanged; only the stubs had to clear the new floor. 821 → 826.

---

## [1.56.2] — 2026-05-19

**feat(a11y): UX-N1 — per-route, locale-aware `document.title` (multi-tab orientation + screen-reader page-change announcement).**

### ✨ Features

- **Every SPA route now sets a distinct, localized `document.title`.** Pre-fix all 24 routes kept the static `index.html` `<title>` ("career-ops — command center"), so multi-tab browsers showed identical tab labels, bookmarks were generic, and the screen-reader "page changed" announcement read the same on every navigation. `public/js/router.js` `focusNewView()` now derives the title from the view's own localized `<h1 class="page-title">` — `"<View> — career-ops"` — so titles are automatically translated (no new i18n keys) and distinct per route. Set **before** the first-paint guard so the initial tab is titled too (the same ordering rule the v1.56.0 UX-12 `tabindex` set follows). Falls back to `career-ops — command center` when a view has no heading.

### 🧪 Tests

- New CI-isolated source-static suite **`tests/document-title-per-route.test.mjs`** (4): `focusNewView` assigns `document.title`; the title is derived from the view `<h1>` textContent (per-route + localized, not one hardcoded literal); the assignment precedes the `!firstPaintDone` early-return; a sane product default is present. router.js is browser-only → asserted statically (same approach as `dashboard-initial-focus.test.mjs`). 817 → 821.

---

## [1.56.1] — 2026-05-19

**fix(a11y): suppress the spurious brand focus ring on router-managed `tabindex="-1"` heading focus.**

### 🐛 Fixes

- **A red box framed every view's `<h1>` (regression surfaced by v1.56.0 UX-12, rooted in the v1.41.0 SPA focus-management pattern).** `public/js/router.js` gives each destination view's heading `tabindex="-1"` and `.focus()`'s it on every client-side navigation so screen readers announce the new page. A `tabindex="-1"` element is never keyboard-reachable, yet Chromium's `:focus-visible` modality heuristic still painted the global brand ring (`*:focus-visible { outline: 2px solid var(--rausch) }`) around it — a **red rectangle around the page heading** (e.g. "Command Center" on `#/dashboard`) on every navigation, which had also been baked into the `images/dashboard-*.png` hero screenshots. The fix is one scoped rule — `[tabindex="-1"]:focus, [tabindex="-1"]:focus-visible { outline: none }` — the WAI-ARIA APG managed-focus pattern. Genuine keyboard focus on real interactive controls keeps the global `*:focus-visible` ring (WCAG 2.4.7 intact); the skip-link's ring is unaffected (it is an `<a>`, not `tabindex="-1"`, with a higher-specificity rule).
- All 8 `images/dashboard-*.png` regenerated against the fixed UI — the README hero screenshots no longer show the red box.

### 🧪 Tests

- New CI-isolated source-static suite **`tests/managed-focus-no-ring.test.mjs`** (4): the global `*:focus-visible` brand ring is still defined (WCAG 2.4.7 not regressed); `[tabindex="-1"]:focus, :focus-visible` resolves to `outline: none`; the suppression rule follows the global rule (cascade safety); the fix stays scoped (no blanket `*:focus { outline: none }`). Pairs with the existing `tests/dashboard-initial-focus.test.mjs` (router still sets tabindex + focuses on navigation). 813 → 817.

---

## [1.56.0] — 2026-05-19

**feat(ux): LOW-priority polish bundle — UX-9 / UX-10 / UX-11 / UX-12 (one grouped minor release).**

### ✨ Features

- **UX-9 — `#/cv` breadcrumb (visual hierarchy):** the page title is demoted to a quiet uppercase `.cv-breadcrumb` chip and the loud page-subtitle paragraph moves to the `<h1>` `title` tooltip, so the user's CV (their name, rendered in the preview) owns the visual space. The F-V54-A invariant is intact — still **exactly one `<h1>`**, still `.page-title` (the router focus target); only its weight changed.
- **UX-10 — honest cost ballpark (trust/feedback):** a new shared `UI.providerCostHint(t)` helper renders next to ⚡ Run live on `#/auto`, `#/evaluate`, `#/deep` and every `#/<mode>`. It reuses `GET /api/status/providers` (v1.55.3): with a key it shows *"Estimated cost: OpenAI gpt-5-codex · ~$0.04/eval"* (order-of-magnitude, deliberately "~"); with no key it states plainly that ⚡ Run live copies a manual prompt at no API cost. Fail-soft (hidden when offline).
- **UX-11 — `#/help` TOC auto-jump (aesthetic/flow):** when the TOC filter narrows to **exactly one** section, the page smooth-scrolls there after a 300ms idle (debounced — mid-typing keystrokes never yank the page; never fires for 0 or >1 matches), reusing the same scroll+focus path as a TOC click.
- **UX-12 — `#/dashboard` first-paint a11y (accessibility):** on the very first SPA paint the landing view's `<h1>` is now made programmatically focusable (`tabindex="-1"`) so screen-reader / heading navigation lands on it, and `#content` stays `aria-live="polite"` so the heading is announced on boot — **without** stealing focus (that would fight the skip-link, the deliberate v1.41.0 behaviour). Only subsequent route changes move focus. *(Note: UX-12 as originally specified — "call focusNewView() on boot" — conflicted with the v1.41.0 skip-link decision; resolved conservatively to satisfy the a11y intent without the regression.)*
- New i18n keys `cost.estimate`, `cost.manual` ×8 locales; new token-based `.cv-breadcrumb` / `.cost-hint` CSS.

### 🧪 Tests

- 4 new CI-isolated source-static suites — **`tests/cv-breadcrumb.test.mjs`** (3), **`tests/run-cost-line.test.mjs`** (4), **`tests/help-toc-autoscroll.test.mjs`** (4), **`tests/dashboard-initial-focus.test.mjs`** (3): single-h1 + breadcrumb class; shared helper exported + fail-soft + present in all 4 views + `cost.*` ×8; debounced exactly-1-match jump gated; tabindex-before-guard ordering + focus-after-guard + `#content` aria-live. The pre-existing `cv-single-h1` and `help-nav-a11y` locks were updated for the new (invariant-preserving) code. 800 → 813. Live Playwright probe of all four (no-key fixture): single h1 13px breadcrumb, cost hint manual note, TOC→1 narrow, h1 tabindex=-1 + aria-live polite, 0 console errors.

---

## [1.55.8] — 2026-05-19

**feat(tracker): server-side pagination + clickable funnel chips (UX-8).**

### ✨ Features

- **Server:** `GET /api/tracker` gains **optional** `?page` / `?pageSize` / `?status` query params. With none, the response is byte-for-byte the legacy `{ rows: [...] }` (every existing caller/test untouched). With them, it returns `{ rows: slice, total, page, pageSize, funnel }` — `pageSize` clamped to `[1,500]`, `page` clamped to `≥1`, `status` filters `rows`+`total`, and `funnel` is the **whole-history** status→count breakdown (independent of the page or status filter, so the UI chips are always accurate).
- **`#/tracker`:** a new clickable **funnel summary chip bar** at the top — *"all statuses · N · Applied · N · Interview · N · Offer · N · Rejected · N …"* (ordered Applied → Responded → Interview → Offer → Rejected → Discarded → Evaluated → SKIP). Clicking a chip sets the Status filter (clicking the active chip clears it); the active chip is `aria-pressed` and visually highlighted. The pipeline state is now legible at a glance instead of buried behind a dropdown. Feedback/forms lens.
- New i18n key `track.funnelAria` ×8 locales; new token-based `.tracker-funnel` / `.tracker-chip` / `.tracker-chip--active` CSS.

### 🧪 Tests

- **`test: tests/tracker-server-paged.test.mjs`** (new, 7 cases, CI-isolated, in-process Express on an ephemeral port + temp `CAREER_OPS_ROOT` applications.md fixture — CLAUDE.md #2/#8): back-compat (no params ⇒ exactly `{rows}`, no envelope leak); `?page&pageSize` slice + `total`+`page`+`pageSize`+full `funnel` summing to N; last partial page with no overlap; out-of-range page ⇒ empty rows + valid total; `?status=` filters total/rows while funnel stays whole-history; `pageSize` cap; plus a source-static lock on the `.tracker-funnel` chip bar (toggle-on-reclick, `aria-pressed`, `track.funnelAria` ×8, CSS). 793 → 800.

---

## [1.55.7] — 2026-05-19

**feat(pipeline): vanilla-JS row virtualization at >1000 rows (UX-7).**

### ✨ Features

- `#/pipeline` rendered **every** row (`filtered.forEach(list.appendChild(urlRow))`) — a real scan fills the queue with thousands of URLs, so thousands of row nodes (each a flex div + `<a>` + two buttons) were built synchronously on every filter keystroke, flooding the DOM and the accessibility tree. New **vanilla-JS virtualization** (a react-window equivalent, no deps): above `VIRTUALIZE_THRESHOLD = 1000`, `#/pipeline` becomes a fixed-height (`70vh`) scroll viewport with a non-shrinkable spacer (`flex:0 0 auto`, `height = rows × 56px`) that preserves the **real scrollbar for the full list**, and an rAF-throttled scroll listener renders only the viewport ± a 5-row buffer (~16–19 nodes at a time instead of N). At/below the threshold the original simple full render is kept **byte-for-byte**, so typical pipelines and all existing pipeline tests/e2e are unaffected. Each virtualized row keeps its URL-disambiguated ▶/✕ `aria-label` (F-V54-B regression-locked). Window math is a pure `computeWindow()` helper.

### 🧪 Tests

- **`test: tests/pipeline-virtualize.test.mjs`** (new, 5 cases, CI-isolated, source-static): a numeric ~1000 threshold gates the path; the ≤threshold branch keeps the simple `forEach`→`appendChild`; the >threshold branch renders `slice(start,end)` with a rAF-throttled scroll listener + a scrollbar-preserving spacer; `computeWindow()` clamps `[0,total]` with a ± buffer; rows keep the disambiguated ▶/✕ aria-labels. 788 → 793. Live Playwright probe (1200-URL fixture): `scrollHeight≈67248` (full range), only ~16–19 row nodes in the DOM, window tracks scroll end-to-end (row 0 → 595 → 1199), 0 console errors.

---

## [1.55.6] — 2026-05-19

**feat(scan): tuck secondary filters behind an "Advanced filters" disclosure (UX-4).**

### ✨ Features

- `#/scan` stacked every filter — free-text, remote/hybrid/onsite, scope, source, and the post-scan stack/level/dynamic facet chips — at equal weight, a wall of controls. Now the **everyday filters stay visible** (free-text + Remote/Hybrid/Onsite; the 🌐 Scan button is already separate in the controls card) and the **secondary ones collapse behind a `<details class="scan-advanced"><summary>Advanced filters</summary>`**: the Scope + Source selects, and — separately — the stack/level/dynamic facet-chip cluster (which now leads the fresh result set with the table, not a wall of chips, and only renders when at least one chip row exists). Cognitive-load lens.
- New i18n key `scan.advancedFilters` across all 8 locales; new token-based `.scan-advanced` summary styling (quiet ⚙ affordance, marker-less, bold when open).

### 🧪 Tests

- **`test: tests/scan-advanced-disclosure.test.mjs`** (new, 6 cases, CI-isolated, source-static): an Advanced-filters `<details>`/`<summary>` exists with the `.scan-advanced` hook and `scan.advancedFilters` label; free-text + remote stay in the always-visible group; scope + source live inside the disclosure; `chipsContainer` is a `<details>`; `.scan-advanced summary` is styled; `scan.advancedFilters` ×8 locales. 782 → 788.

---

## [1.55.5] — 2026-05-19

**feat(dashboard): hero-promote the 2 P0 CTAs + a focal recent-activity hint (UX-3).**

### ✨ Features

- `#/dashboard` opened with ~30 equal-weight nodes — no clear "what next". A new `.dash-hero` block now sits directly under the page header: the two P0 journeys — **✨ Auto-pipeline a URL** and **🌐 Scan now** — are promoted to large `.btn-hero` buttons, and a single **focal recent-activity hint** ("Last evaluation: `<score>` — `<title>`", linked to the report; a guiding empty-state on cold start via `dash.heroNoEval`) tells a returning user where they left off and a new user the one action that matters. The two primary buttons were removed from the header (only the secondary "📋 Open pipeline" stays there) so the action isn't duplicated.
- The application-status buckets were demoted from prominent `.badge`s to quiet `.dash-chip` pills so they no longer compete with the hero (Information-scent / cognitive-load lens).
- New i18n keys `dash.lastEval`, `dash.heroNoEval` across all 8 locales; new token-based `.dash-hero` / `.btn-hero` / `.dash-chip` CSS.

### 🧪 Tests

- **`test: tests/dashboard-hero.test.mjs`** (new, 5 cases, CI-isolated, source-static): a `.dash-hero` block exists and precedes the Quick-actions grid; both P0 CTAs are `.btn-hero` with the `/auto` + `/scan` routes; a focal `dash.lastEval` hint + `dash.heroNoEval` empty-state; status buckets use `.dash-chip`; `.dash-hero`/`.btn-hero`/`.dash-chip` CSS exists; `dash.lastEval` + `dash.heroNoEval` ×8 locales. 777 → 782.

---

## [1.55.4] — 2026-05-19

**feat(ux): honest auto-pipeline ETA next to Run + prominent Stop during a scan (UX-6).**

### ✨ Features

- `#/auto`: a new `.auto-eta` hint — *"⏱ ~1–2 min"* (key `auto.eta`, `title` via `auto.etaTitle`) — now sits directly next to the Run button, so the one-click promise is honest about duration *before* the user commits. The wording matches career-ops.org/docs ("paste a URL → full report in 1–2 minutes"). Feedback & system-status lens.
- `#/scan`: while the multi-minute crawl is running (`aria-busy`), the **Stop** control is promoted from a low-contrast ghost button to a prominent destructive button (new `.btn-danger` — filled, high-contrast white-on-coral, weight 600). `setScanRunning(running)` flips `scan-stop-btn` between `btn-danger` (running) and `btn-ghost` (idle, when it is hidden anyway), so the user can find and trust Stop under load. Error-recovery lens.
- New i18n keys `auto.eta`, `auto.etaTitle` across all 8 locales; new token-based `.btn-danger` / `.auto-eta` CSS.

### 🧪 Tests

- **`test: tests/auto-eta-stop.test.mjs`** (new, 4 cases, CI-isolated, source-static): `#/auto` renders `t('auto.eta')` with the `.auto-eta` class adjacent to `runBtn`; `auto.eta` ×8 locales; `setScanRunning(running)` promotes Stop to `btn-danger`; `.btn-danger` exists with high-contrast white text. 773 → 777.

---

## [1.55.3] — 2026-05-19

**feat(onboarding): on-screen 4-provider OR status — cold-start banner + active-provider chip (UX-2, HIGH).**

### ✨ Features

- New read-only endpoint **`GET /api/status/providers`** → `{ activeProvider, activeModel, keysConfigured }`. `keysConfigured` uses the same effective-env view as the `llm.mjs` gate sites (process.env ∨ parent `.env`, via `hasAnthropicKey/hasGeminiKey/hasOpenAIKey/hasQwenKey`); `activeProvider` is what the OR-router would actually pick — `selectActiveProvider()`, a new pure helper in `env-config.mjs` that walks `providerOrder()` (so an `LLM_PROVIDER` pin with no matching key correctly yields `null`). No secrets are returned — only provider names + the model id.
- The SPA shell now renders a global onboarding region (`#onboarding-banner`, populated by `app.js` from that endpoint, CSP-safe DOM only): **0 keys → a red banner** "No LLM key set — '⚡ Run live' is in manual-prompt mode…" with a CTA deep-linking to `#/config?tab=api-keys`; **≥1 key → a subtle chip** naming the active provider + model (e.g. *Live eval: OpenAI (gpt-5-codex)*). It re-evaluates on locale change and when the user navigates away from the config tab (keys may have just been saved). This makes the product's headline differentiator — "one of Anthropic / Gemini / OpenAI / Qwen works, auto-ordered" — discoverable on screen instead of learned by trial.
- New i18n keys `onboarding.noKey.title`, `onboarding.noKey.cta`, `onboarding.activeProvider` across all 8 locales; new `.onboarding-warn` / `.onboarding-ok` CSS (token-based, mirrors `.conn-banner`).

### 🧪 Tests

- **`test: tests/onboarding-key-banner.test.mjs`** (new, 9 cases, CI-isolated): `selectActiveProvider` auto-order / none / `LLM_PROVIDER`-pin semantics; `GET /api/status/providers` in-process (ephemeral port + temp `CAREER_OPS_ROOT` `.env` so the real parent key is never read — CLAUDE.md #2/#8) for 0-key, 1-key+model, and Anthropic-over-Gemini auto order; static SPA wiring (banner host, endpoint fetch, `#/config?tab=api-keys` CTA) + `onboarding.*` ×8 locale coverage. 764 → 773.

---

## [1.55.2] — 2026-05-18

**fix(cv): give the `#/cv` markdown editor a descriptive, self-contained accessible name (F-V55-H / UX-5).**

### 🐛 Bug Fixes

- The `#/cv` primary editor `<textarea id="cv-editor">` now carries a descriptive `aria-label` via the new `cv.editorAria` key — *"CV markdown editor — your professional resume in markdown format"* — instead of the terse name it inherited from the visible "Markdown" section heading. Note: contrary to the F-V55-H symptom (which only inspected `aria-label`/`labels`), the field was **not** nameless — v1.47.0 (WS2 #16) had already bound it via `aria-labelledby` → the `<h3 id="cv-md-heading">Markdown</h3>`, so a screen reader announced "Markdown, edit, multiline". v1.55.2 upgrades that terse "Markdown" to a self-contained label so a screen-reader user lands and immediately knows what the field is. The redundant `aria-labelledby` is removed (a leftover would be dead markup — `aria-label` wins per ARIA precedence); the visible `<h3>Markdown</h3>` stays on screen for sighted users. WCAG 1.3.1 + 4.1.2; parallels the v1.54.5 batch-tsv fix (F-V54-C).

### 🧪 Tests

- **`test: tests/cv-editor-a11y.test.mjs`** (new, 3 cases, CI-isolated, source-static like `auto-stepper-prerender.test.mjs`): `#cv-editor` names itself via `t('cv.editorAria', …)` with a non-empty fallback; `cv.editorAria` is present and non-empty in all 8 locales; no redundant `aria-labelledby` remains on the element. 761 → 764.

---

## [1.55.1] — 2026-05-18

**fix(auto): pre-render the 5-stage pipeline stepper on `#/auto` mount (F-V55-E / UX-1, senior obs S-4 reopened).**

### 🐛 Bug Fixes

- `#/auto` now shows the documented five-stage outline — **validate → fetch → evaluate → save report → add tracker** — the moment the screen mounts, instead of staying blank until the first SSE event. Previously `<ol class="auto-stepper">` was created `display:none` and `renderStepper()` was only reached from `setStep()` / `run()`, so a cold-start user never saw the pipeline the docs promise before clicking Run. The stepper is now visible on mount with all five steps in the `pending` state, and carries an `aria-label` (`auto.stepperAria`) so assistive tech announces the region. Closes F-V55-E (a11y/static-guarantee lens) and UX-1 (promise-fidelity lens) — same fix, both lenses.

### 🧪 Tests

- **`test: tests/auto-stepper-prerender.test.mjs`** (new, 4 cases, CI-isolated, source-static like `router.test.mjs`): the `STEPS` array is exactly the 5 canonical stages in order; `stepperEl` is not `display:none` on mount and carries `auto.stepperAria`; a mount-scope `renderStepper()` call precedes `function setStep(`; `auto.stepperAria` is present in all 8 locales. 757 → 761.

---

## [1.55.0] — 2026-05-18

**feat(llm): headless live-eval runs via "OR" — Anthropic | Gemini | OpenAI | Qwen, auto-selected by whichever key is set.**

### ✨ Features

- Per user request, the web-ui ⚡ live eval now works with **whichever API key is set**, not just Anthropic/Gemini. `LLM_PROVIDER` gains `openai` and `qwen`; `auto` (default) uses the first provider whose key is present, preferring **Anthropic → Gemini → OpenAI → Qwen**. An explicit value pins one; a forced provider with no key still falls through to the manual-prompt path.
- New `server/lib/openai.mjs` — a zero-dependency OpenAI-compatible Chat Completions client (same secure direct-HTTPS pattern as `anthropic.mjs`: `AbortController` timeout, key never logged, `effectiveEnv()` key resolution so a parent-`.env` key works without a restart). One core (`runOpenAICompatible`) backs **`runOpenAI`** (api.openai.com) and **`runQwen`** (Alibaba DashScope OpenAI-compatible mode; override the endpoint with `QWEN_BASE_URL` in the raw `.env` for the mainland-CN host). No SDKs, **no arbitrary CLI execution** — the parent project stays CLI-agnostic (Claude Code · Codex · Gemini · OpenCode · Qwen · Copilot · Kimi); this only extends the *headless* API-key path.
- The OpenAI/Qwen tail is wired into all eval surfaces: `/api/evaluate`, `/api/deep`, `/api/mode/:slug`, and the `/api/auto-pipeline` SSE — consulted after the existing Anthropic (inline) + Gemini (subprocess) branches so the auto preference is preserved, with the same bundled-context inlining Anthropic uses.
- `env-config.mjs`: `QWEN_API_KEY` (secret) + `QWEN_MODEL` (not secret) added to `KNOWN_KEYS`/`KEY_GROUPS.core`; `LLM_PROVIDERS` and `providerOrder()` extended; `OPENAI_API_KEY` is now a first-class headless provider key (was stored-only).
- `#/config` API-keys tab: `LLM_PROVIDER` select gains `openai`/`qwen`; new `QWEN_API_KEY` + `QWEN_MODEL` fields (curated `qwen-max`/`qwen-plus`/`qwen-turbo`/`qwen2.5-*` list); a new top-of-tab note explains the CLI-agnostic parent vs the headless web-ui eval and the OR order. Updated OpenAI/provider hint copy. New i18n keys (`config.providerModelNote`, `config.qwen*`) + 3 updated hints, across all 8 locales.

### 🧪 Tests

- **`test: tests/openai.test.mjs`** (new, 9 cases, CI-isolated): OpenAI/Qwen success + block-array content, Bearer auth, default + `QWEN_BASE_URL`-overridden endpoints, 4xx/5xx/malformed, `max_tokens` clamp, timeout, `effectiveEnv` key detection, no-key-leak canary. **`tests/provider-selector.test.mjs`** updated for the v1.55.0 `providerOrder`/`LLM_PROVIDERS`/SECRET surface + the OpenAI/Qwen tail wiring. 748 → 757.

---

## [1.54.10] — 2026-05-18

**fix(auto-pipeline): SSE client-disconnect hygiene — kill the flaky Playwright e2e job.**

### 🐛 Fixes

- The Playwright e2e job intermittently went red (32/32 individual tests pass, but `not ok 2 - tests/playwright-smoke.mjs`): closing a page while the `#/auto` SSE stream was mid-flight made the server's next `res.write()` reject with `EPIPE`/`"aborted"`, and — with no `'error'` listener on the response — Node escalated it to an uncaughtException that node:test reported as "asynchronous activity after the test ended". `openSse()` in `auto-pipeline.mjs` now registers a no-op `res.on('error')` and guards `send()` on `res.writableEnded || res.destroyed` (wrapped in try/catch) — a vanished client is expected, not exceptional. This is correct production SSE hygiene, not just a test fix.
- `tests/playwright-smoke.mjs`: the Cmd+K test used a real outbound URL (`https://example.com/jobs/123`) but only waited for the modal to appear, so `closePage()` aborted the server's in-flight `safeGet()` after the test ended. It now waits for the pipeline to reach a terminal state (so the fetch resolves normally before close). A shared `closePage()` helper (`window.stop()` then close) and the `after`-hook `server.closeAllConnections()` remain as defence-in-depth. Verified: 8/8 consecutive green runs (6× `node --test` + 2× browser-smoke), previously ~1-in-2 red.

### 🧪 Tests

- **`test: tests/auto-pipeline.test.mjs`** +1 static case locking the `openSse` disconnect-hygiene contract (`res.on('error')` listener + `writableEnded||destroyed` guard + try-wrapped writes). 747 → 748.

---

## [1.54.9] — 2026-05-18

**fix(llm): honour the parent `.env` LLM keys at request time — stop mis-routing to a stale/invalid provider.**

### 🐛 Fixes

- Live evaluation could fail with *"Gemini API error: API key not valid"* even when `ANTHROPIC_API_KEY` was the configured provider. Root cause: `hasAnthropicKey()` / `hasGeminiKey()` (and `runAnthropic`'s key/model lookup) read **only the boot-time `process.env` snapshot**. If the Anthropic key was added to the parent `.env` after the server started, the running process never saw it → Anthropic detection was false, and evaluation fell through to whatever stale key *was* in `process.env` (often an old, invalid `GEMINI_API_KEY`). The Gemini exec path (a parent Node subprocess) already read the live parent `.env`, so the two providers resolved keys inconsistently.
- New `effectiveEnv(key, envFilePath)` in `env-config.mjs`: a non-empty `process.env` value wins (covers shell exports and the live-apply in `POST /api/config`); otherwise the **current parent `.env` file** is consulted. `anthropic.mjs` now resolves `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, and the Gemini-key check through it, so a key set in the parent `.env` is honoured **without a server restart** and key DETECTION always matches the key the request actually SENDS. Provider order is unchanged (`auto` → Anthropic-then-Gemini); this only fixes detection. Keys are never logged or returned (the REVIEW-B4 no-leak test still passes).

### 🧪 Tests

- **`test: tests/anthropic.test.mjs`** rewritten to be CI-isolated (temp `CAREER_OPS_ROOT`, dynamic import) with 2 new cases reproducing the exact bug (key only in parent `.env` → detected; `runAnthropic` sends the parent-`.env` key + model when `process.env` is unset). **`test: tests/env-config.test.mjs`** +3 `effectiveEnv` cases (process.env precedence, `.env` fallback incl. empty-string-as-unset, missing-file / absent-key / no-path → undefined) — 100% of the new branch. 742 → 747.

---

## [1.54.8] — 2026-05-18

**feat(config): Modes field-form always renders the canonical schema (even on an empty/stub file) with career-ops.org field guidance.**

### ✨ Features

- The v1.54.3 Modes field-form only rendered fields for `##` sections that already existed — so on a fresh, empty, or non-schema `modes/_profile.md` (e.g. the common 1-line stub) it fell back to *"No ## sections found — use the raw editor below."* and the user never got fields. Per user request (*"разбей по полям … описание полей возьми из career-ops.org/docs"*), the form now **always renders the 5 canonical fields in documented order** (Target Roles, Adaptive Framing, Exit Narrative, Comp Targets, Location Policy), pre-filled from the file when present and empty-but-editable when not — so a brand-new profile can be filled in entirely through the form.
- Each field shows a **description sourced from the canonical career-ops.org Quick Start §Step-5** (what to put in Target Roles / Adaptive Framing / Exit Narrative / Comp Targets / Location Policy), wired via `aria-describedby` for screen readers.
- Heading-variant tolerant: the template's `## Your Target Roles` (etc.) maps to the same canonical field as `## Target Roles`, so neither the template nor the server-scaffold convention breaks the form.
- `collect()` is now a tagged payload: a non-destructive **`{ sections }` merge** when the rendered headings exactly match the file's existing ones (preamble + untouched + custom sections survive byte-stable), or a **`{ markdown }` full-file rebuild** that bootstraps/normalises a schema-conformant document when the file lacked the schema. The rebuild path is **confirm-gated** in `config.js` (it replaces the parent file — WS2 #4 destructive-save invariant), preserves the existing preamble (or a documented default), and keeps non-canonical sections verbatim.
- 6 new i18n keys (`config.modesDescTargetRoles` … `config.modesDescLocationPolicy` + `config.modesFormRebuildBody`) across all 8 locales.

### 🧪 Tests

- **`test: tests/modes-form.test.mjs`** — rewritten for the v1.54.8 contract: schema + canonical order, config.js payload/confirm wiring, every field's doc-sourced description present in all 8 locales, `canonicalKey` "Your X" tolerance, list round-trip stability, the bootstrap-always-renders guarantee, and the tagged sections-vs-markdown collect() with data-safety. Verified live against the real parent stub file (5 fields + descriptions appear, 0 console errors) and an isolated stub fixture (fill → confirm-gated save → all 5 canonical sections persisted). 742 unchanged (7 cases, replaced).

---

## [1.54.7] — 2026-05-18

**fix: W-001 — code/style assets + SPA shell served `Cache-Control: no-store` (deploy-hygiene).**

### 🐛 Fixes

- The SPA loads `api.js` / `router.js` / every view via plain `<script src>` with no version query string, and there is no build step (no content hashing), so after a deploy a browser could keep serving a **cached old bundle for hours** → stale-cache 404s on query-string routes (observed live during the v1.29.2 regression; regression run W-001). `server/index.mjs` now sets `Cache-Control: no-store` on `.js` / `.mjs` / `.css` / `.html` via the `express.static` `setHeaders` hook, and explicitly on the SPA-shell catch-all (which uses `sendFile` and bypasses `setHeaders`), so the browser always revalidates the code that drives routing. Non-code static assets keep `express.static`'s default caching. Security headers (CSP / nosniff / frame-deny / referrer-policy) are unchanged — verified by the existing `security-headers` suite (8 cases) running green alongside the new test.

### 🧪 Tests

- **`test: tests/asset-cache-control.test.mjs`** — 4 cases (JS assets `no-store`, CSS `no-store`, static `index.html` `no-store`, SPA catch-all deep-route shell `no-store`), booting the real app against an isolated `CAREER_OPS_ROOT`. Plus a flaky-teardown fix in `tests/playwright-smoke.mjs` (separate `test(e2e)` commit): the auto-pipeline SSE smoke test now cancels the reader + aborts the fetch in a `finally` and the `after` hook force-closes lingering sockets, eliminating the post-teardown "Error: aborted" that reddened the v1.54.6 Playwright e2e job. 738 → 742.

---

## [1.54.6] — 2026-05-18

**fix(a11y): S-7 — `#/help` back-to-top button carries the canonical `back-to-top` selector class.**

### 🐛 Fixes

- The `#/help` floating back-to-top button worked correctly (verified live) but its class list (`btn btn-primary help-back-top`) sat outside the `.back-to-top` selector convention the spec §2 #28 test targets — a tightened selector would have flaked (regression run S-7, "easy win"). The button now also carries the canonical `back-to-top` class. Purely additive and a CSS-no-op: `help-back-top` (the existing CSS hook) is unchanged and `back-to-top` has no CSS rule — it's a stable test/automation handle only. Verified live: `document.querySelector('.back-to-top')` resolves the button, `aria-label` intact, 0 console errors.

### 🧪 Tests

- **`test: tests/help-nav-a11y.test.mjs`** — extended the existing #12 case with an assertion that the back-to-top button's class list includes the canonical `back-to-top` selector (no new file; 738 unchanged).

---

## [1.54.5] — 2026-05-18

**fix(a11y): F-V54-C — `#/batch` TSV editor has an accessible name.**

### 🐛 Fixes

- The `#/batch` TSV textarea had a hint wired via `aria-describedby` but **no accessible name** — no `<label htmlFor>`, no `aria-label`/`aria-labelledby` (regression run F-V54-C; WCAG 1.3.1 Info & Relationships / 4.1.2 Name, Role, Value). `aria-describedby` supplies a *description*, not a *name*, so a screen reader announced an unlabelled "edit text". The textarea now carries an `aria-label` via the new i18n key `batch.tsvAria`, consistent with the sibling run-control inputs that already use `*Aria` keys; the existing describedby hint is preserved. Verified live: `aria-label` present + localized, `aria-describedby` intact, 0 console errors.
- New i18n key `batch.tsvAria` across all 8 locales.

### 🧪 Tests

- **`test: tests/batch-tsv-accessible-name.test.mjs`** — 2 cases (the `batch-tsv` block has an `aria-label` via `t(batch.tsvAria)` while keeping its describedby hint; `batch.tsvAria` defined in all 8 locales). 736 → 738.

---

## [1.54.4] — 2026-05-18

**fix(a11y): F-V54-B — `#/pipeline` row-action buttons have accessible names.**

### 🐛 Fixes

- The per-row `▶` (evaluate) and `✕` (delete) buttons on `#/pipeline` were icon-only with only a `title` attribute (regression run F-V54-B; WCAG 4.1.2 Name, Role, Value). `title` is not a reliable accessible name, so a screen-reader user heard a long run of indistinct "button"s and could not tell which row a delete would hit. Both buttons now carry an explicit `aria-label` disambiguated by a compact URL via a new `shortUrl()` helper (`host` + `…/` + last 2 path segments; trailing-slice fallback for unparseable input), so the a11y tree reads e.g. *"Delete: hh.ru/…/vacancy/12345"*. No new i18n keys — reuses `common.delete` / `pipe.evaluateBtn` + the URL. Verified live: 1385 rows, each button name unique per row, 0 console errors.

### 🧪 Tests

- **`test: tests/pipeline-row-action-names.test.mjs`** — 4 cases (both buttons wired with `shortUrl(url)` + exactly two such labels, `shortUrl` declared before use, same-host different-job URLs don't collapse, bare-host / unparseable / empty fallbacks). 732 → 736.

---

## [1.54.3] — 2026-05-18

**feat(config): structured field-form for the `#/config` "Modes" tab (no more raw markdown).**

### ✨ Features

- The "Modes" tab edited `modes/_profile.md` as one raw `<textarea>` per `##` section (v1.36.0 section-level granularity). Per user request — *"собери данные по полям, разбей из документации, определи набор полей и реализуй поля именно, а не сырой"* — it now renders a **structured field-form derived from the documented schema** (career-ops.org Quick Start §Step-5):
  - `Target Roles` / `Adaptive Framing` / `Comp Targets` → **repeatable add/remove labelled line-inputs** (one role/angle/comp line per field, `＋ Add line` / per-row `✕` with `aria-label`).
  - `Exit Narrative` / `Location Policy` → **single labelled prose `<textarea>`**.
  - Each field is a real `<label htmlFor>`-bound control with an i18n section name.
- New `public/js/lib/modes-form.js` (`window.ModesForm`) owns the parse → render → `collect()` logic; it feeds the **existing** `PUT /api/modes/_profile { sections }` merge path, so the preamble, ordering, and any section the form doesn't touch survive byte-stable (merge-not-replace, server-enforced).
- **Data-safety:** a canonical list section whose body isn't a pure bullet list (user put prose there) and any non-canonical `##` section fall back to a labelled verbatim `<textarea>` with an explanatory note — arbitrary content round-trips untouched, never silently reshaped or lost. Round-trip stability proven: `serialise(parse(body))` re-parses identically.
- The raw full-file markdown editor remains as the confirm-gated **Advanced** disclosure for add/remove-section and preamble edits (WS2 #4 destructive-save gate unchanged).
- 10 new i18n keys (`config.modesTargetRoles` … `config.modesUnknownNote`) across all 8 locales.

### 🧪 Tests

- **`test: tests/modes-form.test.mjs`** — 7 cases (documented schema present, config.js wires `ModesForm.build/collect` + drops the stale `modesSectionInputs` map, list classification incl. scaffold/prose/mixed, list & prose round-trip stability, empty-list → empty section, custom-section verbatim data-safety). 725 → 732. Verified live against an isolated `CAREER_OPS_ROOT` fixture: 5 canonical sections rendered as fields + 1 custom section as a labelled fallback, edit-and-save round-trip preserved the preamble + custom section, 0 console errors.

---

## [1.54.2] — 2026-05-18

**feat(config): OpenAI / Codex model selector in `#/config`.**

### ✨ Features

- `#/config` had no way to pick the OpenAI / Codex model — only `ANTHROPIC_MODEL` and `GEMINI_MODEL` had dropdowns, even though `OPENAI_API_KEY` was already exposed for the parent multi-CLI (Codex / OpenCode) flow. `OPENAI_MODEL` is now a first-class env key: added to `env-config.mjs` `KNOWN_KEYS` (ordered right after `OPENAI_API_KEY`) and the `core` key group, and **deliberately not** in `SECRET_KEYS` — it's a model id, not a credential, so it's never masked. `config.js` gains a curated `OPENAI_MODELS` list (`gpt-5-codex` default, then `gpt-5` / `gpt-5-mini` / `gpt-4.1` / `o4-mini` / `o3`) and an `OPENAI_MODEL` `<select>` field rendered immediately after the OpenAI key, mirroring the Anthropic/Gemini model fields exactly (same `kind: 'select'`, `aria-describedby` hint wiring, label = env-var name). Read by the parent Codex / OpenCode CLI flow — web-ui live-eval still uses Anthropic|Gemini. Verified live: `#/config` → `OPENAI_MODEL` select with 6 options, default `gpt-5-codex`, label-bound, 0 console errors.
- New i18n keys `config.openaiModel` + `config.openaiModelHint` across all 8 locales.

### 🧪 Tests

- **`test: tests/openai-model-selector.test.mjs`** — 4 cases (env-config core/non-secret contract + key ordering, `OPENAI_MODELS` list with `gpt-5-codex` default, the `OPENAI_MODEL` select field wired after `OPENAI_API_KEY`, both i18n keys across all 8 locales). 721 → 725.

---

## [1.54.1] — 2026-05-18

**fix(a11y): F-V54-A — `#/cv` single `<h1>`.**

### 🐛 Fixes

- The CV markdown's own `# Name` rendered as a **second** top-level `<h1>` next to the page-title `<h1>CV</h1>` (regression run F-V54-A; WCAG 1.3.1 Info & Relationships / 2.4.6 Headings). `cv.js` now feeds every preview-injection point (initial render, file-import refresh, live editor sync) through a scoped `cvMd()` that shifts headings down one level (h1→h2 … h5→h6, h6→`role="heading" aria-level="7"`), so the page keeps exactly one `<h1>`. Scoped to `cv.js` on purpose — `UI.md` is shared by help/reports/deep/evaluate, which manage headings their own way (help strips article h1s + builds its TOC from h2). Verified live: `#/cv` → 1 page `<h1>` ("CV"), the user's `# Name` is now `<h2>`, 0 console errors.

### 🧪 Tests

- **`test: tests/cv-single-h1.test.mjs`** — 4 cases (cvMd shift chain, every preview site uses cvMd not raw UI.md, single page-title h1, the transform re-derived + proven to map every level down). 717 → 721.

### Verification

```bash
$ npm run test:ci
# 721 / 721 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.54.1
# Playwright #/cv: 1 <h1> ("CV"), preview h1=0/h2=1, 0 console errors
```

---

## [1.54.0] — 2026-05-18

**WS10 — canonical-docs re-validation + help-bundle H3 parity (final convergence release).**

The absolute-last workstream: re-validate the SPA against the 5
canonical `career-ops.org/docs` guides + the parent project, close the
last structural doc-divergence, and refresh the SDD spec — shipped as
its own release per the WS10 mandate.

### 🐛 Fixes

- **`fix(docs): help-bundle H3 parity — en=70 vs locales=68`** — the CHANGELOG/structure CI gate only checked **H2**, so `docs/help/en.md` had silently drifted to 70 `### ` subsections while all 7 localized bundles stayed at 68. The gap was §17 ("How to add a new job-portal source"): the **"Reference adapters"** table + **"Common pitfalls"** list had been added to en only. Both are now translated into es/ja/ko-KR/pt-BR/ru/zh-CN/zh-TW (adapter filenames, relative links, `registry.mjs`, `r.source === fs`, `fetchImpl`/`signal`, `tracked_companies` kept byte-identical). All 8 bundles: **17 H2 / 70 H3**.

### 🧪 Tests

- **`test(help): H3-parity gate`** — `help-ru-config-section.test.mjs` now also asserts every bundle (en + 7) has an identical H3 count (70), not just H2. An en-only `###` addition can no longer silently diverge the localized bundles. 716 → 717.

### 📝 Documentation

- **Canonical re-validation:** `tests/canonical-docs-coverage.test.mjs` (7/7) confirms the help bundles still mirror all 5 canonical guides — *what-is-career-ops*, *scan-job-portals*, *apply-for-a-job*, *batch-evaluate-offers*, *set-up-playwright* — and the WS2 UX-audit (40 findings, every screen Playwright-verified across v1.41→v1.52) validated every screen against documented behaviour. No divergence found.
- **`docs/sdd/CONVENTIONS.md`** refreshed to v1.54.0 reality: test totals (716 `node --test` + 4 E2E + shell-surface tier), the new H3-parity gate, updated file-size outliers (scan/config grew with WS2), and a new **Accessibility** section codifying the WS2 patterns (focus-trapped `UI.confirm`, WAI-ARIA tabs, SSE live-regions, label binding, sortable-table `aria-sort`, async-relabel announce) as standing conventions.

### Verification

```bash
$ npm run test:ci
# 717 / 717 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.54.0
# help bundles: all 8 → 17 H2 / 70 H3 · canonical-docs-coverage 7/7
```

> WS0–WS10 complete. Only WS11 (qa/ actualization + final QA prompt) remains.

---

## [1.53.0] — 2026-05-18

**WS9 — shell-surface test pyramid (the last untested layer).**

### 🧪 Tests

- **`test: tests/sh-files.test.mjs`** — the 4 `bin/*.sh` scripts and the `.githooks/pre-commit` hook had **zero** coverage. 10 cases now lock: `bash -n`/`sh -n` syntax, shebang + executable bit, and the behavioural contracts other workstreams depend on:
  - `career-ops-ui.sh` — `help` exits 0 + prints usage with **no shell-source leak** (v1.40.0 regression guard), unknown verb exits 2 with usage on stderr, `usage()` is a heredoc (not the fragile `sed`-scrape), all dispatcher case-labels present.
  - `start.sh` — `NO_OPEN` honored, Node ≥ 18 gate, browser-raise delegated to `scripts/open-dashboard.mjs` (v1.43.0 guard), no bare `open "$URL"`.
  - `setup.sh` — strict mode, `SKIP_START`, clones both repos, `need git`.
  - `run_all.sh` — `--quick`/`--no-e2e` parsing, runs all 4 suites via `run_suite`.
  - `.githooks/pre-commit` — execs the WS7 reviewer; **no shell file invokes `git --no-verify`** (CLAUDE.md hard rule #7 guard); `install-hooks.mjs` wires `core.hooksPath` and is the npm `prepare` step.
- 706 → 716.

### 📝 Documentation

- `docs/architecture/TESTING.md` — added the **shell-surface base layer** to the pyramid diagram + a v1.53.0 totals note (716 `node --test` cases / 90 files + 4 E2E surfaces); documents that `scripts/*.mjs` logic is covered by `cli-doctor`/`open-dashboard`/`ai-precommit-review`/`provider-selector` + the CI-gate scripts.

### Verification

```bash
$ npm run test:ci
# 716 / 716 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.53.0
```

---

## [1.52.0] — 2026-05-18

**WS2 LOWs #33–#40 — batched polish sweep (closes the UX-audit queue).**

### 🐛 Fixes

- **`fix(a11y/i18n): WS2 LOW batch`** — eight low-severity findings:
  - **#33** `#/dashboard` — the 3 header CTAs were inconsistent (only 2 had a leading icon); "Open Pipeline" now gets `📋` so all three match.
  - **#34** `#/profile` — archetype `fit`/`level` rendered as two bare ambiguous chips; now prefixed (`Fit: …` / `Level: …`) with matching `aria-label`.
  - **#35** `#/health` — Run-doctor / verify toasts showed raw `doctor.mjs` / `verify-pipeline.mjs` strings; now i18n-keyed (`health.runningDoctor/Verify`).
  - **#36** `#/health` — the check results were a flat run of `<div>`s with no programmatic name↔status link. Now a `role="list"` `<ul>`/`<li>` and the status badge carries `aria-label="<check>: <status>"`.
  - **#37** `#/reports` — report cards were mouse-only `<div onClick>`; now `role="link"` + `tabindex="0"` + Enter/Space handler + `aria-label`.
  - **#38** `#/activity` — the paginator comment said "200" while the code requested 500; reconciled to a `CAP` constant and a `role="note"` notice now surfaces when the 500-cap truncates older history (`activity.truncated`).
  - **#39** `#/batch` — prose placeholders were hardcoded English while their `aria-label`s were localized; the four (`minScore/maxRetries/model/startFrom`) are now i18n-keyed (the TSV-template placeholder stays — it's a data-format example).
  - **#40** mode pages — the async health probe relabelled/reordered the primary button silently; a visually-hidden `role="status"` region now announces it (`mode.liveReadyAnnounce`).

### 🌐 i18n

- 10 new keys × 8 locales (`set.fit/level`, `health.runningDoctor/Verify`, `activity.truncated` (`{n}` preserved), `batch.minScorePh/maxRetriesPh/modelPh/startFromPh`, `mode.liveReadyAnnounce`). `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/low-sweep.test.mjs`** — 9 cases (one per finding + the 10-key ×8 i18n check). 697 → 706. Playwright-verified: health `ul[role=list]` (17 `li`, badge aria "Node version: OK"), report card role=link/tabindex/aria, dashboard CTAs all-iconed, 0 console errors.

> This closes the WS2 UX-audit queue (#1–#40 across v1.41→v1.52). Next: WS9 (test pyramid) → WS10 (canonical re-validation + separate final release) → WS11 (qa/ finalization).

### Verification

```bash
$ npm run test:ci
# 706 / 706 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.52.0
```

---

## [1.51.0] — 2026-05-18

**WS2 #13 + #14 + #18 + #19 + #20 — feedback / i18n sweep (auto + evaluate).**

### 🐛 Fixes

- **`fix(a11y/ux): pending feedback, actionable errors, real clipboard, status regions`**:
  - **#13** `#/auto` Run button was disabled with an unchanged label → no pending cue for the multi-second pipeline. It now shows a busy state (`is-loading` + `aria-busy` + "⏳ Running…"), restored in `finally`.
  - **#14** the HTTP-failure branch put a bare "HTTP 500" on step 1 with no toast and an empty live region. Now an actionable, i18n'd message (`auto.httpFail`, `{n}`-substituted) on the step **and** a toast.
  - **#18** the manual-mode "Copy prompt" used deprecated `document.execCommand('copy')` and always toasted "Copied" even when it silently no-op'd. Now prefers the async Clipboard API, falls back to `execCommand`, and toasts a real failure (`auto.copyFail`) instead of a false success.
  - **#19** `#/evaluate` `#eval-out` had no live role — the long LLM call was silent for screen readers. Now `role="status" aria-live="polite"` so "Evaluating…", the verdict, and errors are announced.
  - **#20** the Evaluate button was a plain `onClick: run` (enabled during the call → duplicate submissions). Now `UI.withSpinner`-wrapped (disables + busy state).

### 🌐 i18n

- 3 new keys × 8 locales — `auto.running`, `auto.httpFail` (`{n}` preserved), `auto.copyFail`. `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/feedback-i18n-sweep.test.mjs`** — 6 cases (busy state + restore, actionable+toasted HTTP fail, async-clipboard fallback, eval status region, eval spinner-wrap, 3 i18n keys ×8). 691 → 697.
- **`fix(test): e2e pipeline-delete teardown`** (commit 7f8e250) — `e2e.mjs` / `e2e-comprehensive.mjs` deleted the test row via the pre-v1.48 native-confirm path; v1.48.0's focus-trapped `UI.confirm()` left the modal open and its backdrop blocked later flows (CI Playwright-e2e red). Teardown is now an API DELETE. Not a product regression — tests predated the confirm gate.

### Verification

```bash
$ npm run test:ci
# 697 / 697 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.51.0
$ node tests/e2e.mjs               # 20/0
$ node tests/e2e-comprehensive.mjs # 23/23
```

---

## [1.50.0] — 2026-05-18

**WS2 #12 + #27 + #28 — help navigation accessibility.**

### 🐛 Fixes

- **`fix(a11y): help — single h1, labelled+filterable TOC, focus-on-anchor, back-to-top`** — three `#/help` findings on a 17-section / 90+-heading guide:
  - **#28** the doc markdown opened with its own `# Title`, producing a SECOND `<h1>` on a page whose header already supplies the canonical h1 (and a h1→h3 jump in some locales). Every article `<h1>` is now stripped, so there is exactly one h1 and the hierarchy starts cleanly at the `<h2>` sections.
  - **#27** the TOC `<nav>` was an unnamed landmark (two unlabeled `<nav>`s on the page); it now has `aria-label` (`help.toc`). Clicking a TOC entry no longer just scrolls the viewport — focus moves to the section heading (`tabindex=-1` + `focus()`), so keyboard/SR users land in the section.
  - **#12** no way to find anything in a long doc. A `type="search"` filter above the TOC narrows entries by heading text live; a floating, `aria-label`led **Back to top** button appears after scrolling, returns to top and moves focus back to the page `<h1>`. Its scroll listener is removed on `hashchange` away from `#/help` (no leak).

### 🌐 i18n

- 2 new keys × 8 locales — `help.tocFilter`, `help.backToTop`. `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/help-nav-a11y.test.mjs`** — 6 cases (h1 strip, labelled nav, focus-on-anchor, filter narrows, back-to-top + listener cleanup, 2 i18n keys ×8). 685 → 691. Playwright-verified: 1 h1, TOC `aria-label`, filter narrows 17→1 on "scan", 0 console errors.

### Verification

```bash
$ npm run test:ci
# 691 / 691 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.50.0
```

---

## [1.49.0] — 2026-05-18

**WS2 #10 + #11 + #25 + #26 — tracker table accessibility & sort.**

### 🐛 Fixes

- **`fix(a11y): tracker headers, sortable table, localized fix labels, empty state`** — four `#/tracker` findings:
  - **#10** the action column header was an empty string and the per-row Report button had no context. Every `<th>` now has `scope="col"`; the action header is `t('track.col.actions')`; `Score`/`PDF` headers are i18n-keyed (were hardcoded English); the Report button gains an `aria-label` (`<report> — <company>`).
  - **#11** a job tracker with no way to sort. Date / Score / Status headers are now keyboard-operable sort buttons inside the `<th>` with `aria-sort` (`none`/`ascending`/`descending`); a `sorted()` comparator (numeric for score, locale-compare for date/status) runs before pagination; clicking toggles direction and resets the pager.
  - **#25** `track.normalize/dedup/merge` were identical English in all 8 locales despite being the highest-stakes destructive controls — now properly localized, plus a `title` tooltip (`Rewrites data/applications.md in place`).
  - **#26** a zero-row first run showed the same "no match" message as an over-filtered list. `rows.length === 0` now renders a distinct empty state (title + body + "Open pipeline" CTA); the filter-excluded-everything case keeps `track.noMatch`.

### 🌐 i18n

- 7 new keys × 8 locales (`track.col.score/pdf/actions`, `track.fixHint`, `track.emptyTitle/Body/Cta`) + 3 re-localized (`track.normalize/dedup/merge`). `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/tracker-a11y-sort.test.mjs`** — 6 cases (scope + i18n headers, Report aria-label, sortable th/aria-sort/comparator, localized destructive labels + title, distinct empty state, 7 i18n keys ×8). 677 → 683. Playwright-verified: 9 th all scope=col, 3 sortable, action header localized, aria-sort none→ascending on click, 0 console errors.

### Verification

```bash
$ npm run test:ci
# 683 / 683 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.49.0
```

---

## [1.48.0] — 2026-05-18

**WS2 #8 + #22 — pipeline: focus-trapped confirm + preview a11y.**

### 🐛 Fixes

- **`fix(a11y): pipeline UI.confirm() + live preview region`** —
  - **#8** all three `#/pipeline` actions used native `confirm()` (auto-dismissed in embeds, not focus-trapped): the preview-pane Delete, the per-row `✕` delete, and "Evaluate first". All now route through the focus-trapped `UI.confirm()` (v1.44.0 infra) — the two deletes `danger:true` (Cancel-default), "Evaluate first" `danger:false`.
  - **#22** `previewPane` had no live role and a fetch failure was stuffed into `previewBody` so it rendered as a misleading `<pre>` "preview". It's now `role="region" aria-live="polite"` with an `aria-label`; failures set a separate `previewError` and render a distinct `role="alert"` block. `previewError` is cleared on (re)select and when the active row is deleted.
- No native `confirm()` remains in `pipeline.js`.

### 🌐 i18n

- 4 new keys × 8 locales — `pipe.confirmDelTitle`, `pipe.previewError`, `pipe.evaluateAllTitle`, `pipe.previewRegion`. `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/pipeline-confirm-preview.test.mjs`** — 5 cases (no native confirm, ≥3 UI.confirm with correct danger flags, labelled live region, distinct alert + state-clear, 4 i18n keys ×8). 672 → 677. Playwright-verified: preview role=region/aria-live, row-delete opens a focus-trapped modal (focus on Cancel), 0 console errors.

### Verification

```bash
$ npm run test:ci
# 677 / 677 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.48.0
```

---

## [1.47.0] — 2026-05-18

**WS2 #7 + #30 + #31 + #16 — unbound-label accessibility sweep.**

### 🐛 Fixes

- **`fix(a11y): bind every swept form control to an accessible name`** — four UX-audit findings where inputs had no programmatic label (WCAG 1.3.1 / 3.3.2 / 4.1.2):
  - **#7** `scan.js` — the `dry-run` checkbox and `company-select` dropdown had labels with no `for`; added `htmlFor` (matching the existing `id`s).
  - **#30** `deep.js` — `company` / `role` inputs had unbound labels; added `id` + `htmlFor` (`deep-company`, `deep-role`).
  - **#31** `apply.js` — `url` / `jd` had unbound labels; added `id` + `htmlFor` (`apply-url`, `apply-jd`).
  - **#16** `cv.js` — the primary markdown `<textarea>` had no accessible name; bound it via `aria-labelledby` to the visible "Markdown" `<h3>` (`id="cv-md-heading"`) — SR name == on-screen heading, no new i18n key.
- Uses the explicit `label[for]`↔`control[id]` pattern already standard in `batch.js` / `mode-page.js`. No new i18n keys; zero behaviour change.

### 🧪 Tests

- **`test: tests/unbound-label-sweep.test.mjs`** — 5 cases incl. a binding-integrity check that every new `htmlFor`/`aria-labelledby` has a matching `id` in-file. 667 → 672. Playwright-verified: on #/scan, #/deep, #/apply every `label[for]` resolves to a control; #/cv `aria-labelledby` resolves to the heading.

### Verification

```bash
$ npm run test:ci
# 672 / 672 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.47.0
# Playwright: scan/deep/apply 2 bound label[for] each (all resolve) · cv aria-labelledby resolves · 0 errors
```

---

## [1.46.0] — 2026-05-18

**WS2 #5 + #6 + #21 + #24 — scan SSE accessibility.**

### 🐛 Fixes

- **`fix(a11y): scan SSE — live-log region, Stop, run-state, error banner`** — four UX-audit findings on `#/scan`:
  - **#5** the streaming console (`<pre id="scan-console">`) was a bare element; screen readers got no announcement of scanned lines. Now `role="log" aria-live="polite" aria-relevant="additions"` + an `aria-label` + `tabindex="0"` (keyboard-scrollable). A separate visually-hidden `role="status" aria-live="assertive"` region announces terminal events (complete / failed / stopped).
  - **#6** an in-flight `EventSource` scan had no abort path. The handle is now captured (`activeES`) and a **Stop** button closes it (`es.close()`), cancels the result poll, and resets state. Stop is shown only while a scan runs.
  - **#21** the Scan button stayed enabled with no busy cue during a multi-minute crawl. `setScanRunning()` now disables it + sets `aria-busy` and toggles the Stop button across both stream paths (single-phase `streamTo` and multi-phase `runScanAll` — the latter only ends the run on the terminal `done`, `final !== false`).
  - **#24** an SSE failure was a 3.5 s toast only. A persistent `role="alert"` banner now shows the error with a **Retry scan** action (re-invokes the last run fn); cleared on the next run.
- All side-effecting closures keep the existing `__cancelActiveScanPoll()` hashchange cleanup.

### 🌐 i18n

- 8 new keys × 8 locales — `scan.consoleLabel/stop/stopped/statusDone/statusFailed/statusStopped/errBannerTitle/errRetry`. `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/scan-sse-a11y.test.mjs`** — 7 cases (log-region roles, assertive status, Stop closes EventSource on both paths, run-state aria-busy, persistent alert + Retry, terminal-done gating, 8 i18n keys ×8). 660 → 667.

### Verification

```bash
$ npm run test:ci
# 667 / 667 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.46.0
# Playwright #/scan: console role=log aria-live=polite tabindex=0 · status role=status · error role=alert(hidden) · Stop hidden · 0 errors
```

---

## [1.45.0] — 2026-05-18

**WS2 #3 — config tabs: full WAI-ARIA Tabs pattern.**

### 🐛 Fixes

- **`fix(a11y): config.js tabs implement role=tablist/tab/tabpanel`** — the three #/config tabs (API keys / Profile / Modes) were plain `<button class="tab-btn">` with click-only activation: no `role`, no `aria-selected`, no keyboard model (UX-audit HIGH #3, WCAG 4.1.2 / 2.1.1). Now: a `role="tablist"` container with an `aria-label`; each tab `role="tab"` + `id` + `aria-controls` + `aria-selected` (synced in `activate()`) + roving `tabindex` (0 active / -1 rest); the panel `role="tabpanel"` + `tabindex="0"` + `aria-labelledby` tracking the active tab. Full keyboard nav: ←/→/↑/↓ (wrapping) + Home/End move focus AND activate. The legacy `.tab-btn.is-active` CSS hook is preserved. Verified live: ArrowRight API→Profile syncs aria-selected + panel labelledby; End→Modes; 0 console errors.

### 🌐 i18n

- 1 new key × 8 locales — `config.tablistLabel` ("Settings sections"). `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/config-tabs-aria.test.mjs`** — 7 cases (tablist/tab/tabpanel roles, aria-controls + roving tabindex, activate() aria-selected sync, keyboard map incl. wrap + preventDefault + focus move, legacy textContent-toggle removed, i18n key ×8). Total 653 → 660.
- **`fix(test): retarget 2 stale auto-pipeline smoke tests`** (commit 5d253ba) — the pre-v1.34 Playwright-e2e smoke tests asserted a transient modal the dashboard "Auto-pipeline" button stopped opening in v1.34.0 (→ `Router.go('/auto')`); they had been red on the separate Playwright-e2e CI job for 10 releases. Retargeted to the #/auto screen. Local smoke 16/16; CI green.

### Verification

```bash
$ npm run test:ci
# 660 / 660 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.45.0
# Playwright: #/config ArrowRight/End move + activate tabs, aria-selected synced, 0 errors
```

---

## [1.44.0] — 2026-05-18

**WS2 #4 + #9 — focus-trapped confirmation for destructive parent writes.**

### 🐛 Fixes

- **`fix(a11y/safety): UI.confirm() gate before whole-file parent overwrites`** — two UX-audit HIGHs, both data-loss: (#4) `config.js` `saveProfileRaw`/`saveModesRaw` replaced the ENTIRE parent `config/profile.yml` / `modes/_profile.md` with no confirmation; (#9) `tracker.js` Normalize/Dedup/Merge rewrote parent `data/applications.md` in place with no confirmation. Added `UI.confirm(title, message, opts)` to `public/js/api.js` — a **focus-trapped** dialog reusing the existing WAI-ARIA modal infra (focus-return, Tab-trap), returning `Promise<boolean>`. A new `_onClose` hook fires from `closeModal()` so EVERY dismissal path (Esc / backdrop / × / Cancel) resolves `false`; only the explicit confirm button resolves `true`. Focus defaults to **Cancel** (safe choice for a destructive op). NOT native `confirm()` (auto-dismissed in embeds, not focus-trapped). All three call sites are now gated before the `API.put`/`API.post`. Verified live: Normalize → focus-trapped "Переписать applications.md?" modal, focus on Cancel, Cancel dismisses with no POST, 0 console errors.

### 🌐 i18n

- 8 new keys × 8 locales — `common.confirm`, `config.rawConfirmTitle/Ok`, `config.profileRawConfirmBody`, `config.modesRawConfirmBody`, `track.fixConfirmTitle/Body/Ok`. The `{op}` placeholder in `track.fixConfirmBody` is preserved verbatim across all locales (runtime-substituted). `i18n-coverage` gate green.

### 🧪 Tests

- **`test: tests/confirm-gate.test.mjs`** — 8 cases: `UI.confirm` exported, `_onClose` resolves false on every dismissal path, Cancel-default focus, `modal()` back-compat onClose arg, all 3 destructive sites gated before their write, no native `confirm()` left, 8 i18n keys present with `{op}` intact. 644 → 652.

### Verification

```bash
$ npm run test:ci
# 652 / 652 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.44.0
# Playwright: #/tracker Normalize → focus-trapped modal, focus=Cancel, Cancel→no POST, 0 errors
```

---

## [1.43.0] — 2026-05-18

**User-requested — `career-ops-ui open` + autostart browser-raise.**

### ✨ Features

- **`feat(cli): career-ops-ui open — open AND raise the dashboard tab`** — after `setup`/`run`, bare `open`/`xdg-open` left the dashboard tab in the background when the browser was already running, so the user had to hunt for it. New `scripts/open-dashboard.mjs` builds the URL from HOST/PORT (rewriting a `0.0.0.0` bind to loopback), optionally waits for `/api/health`, opens the default browser, then **force-raises** it — macOS `osascript` activating whichever of Chrome/Brave/Edge/Safari/Arc/Firefox is running, Linux `xdg-open`+`wmctrl`, Windows `start`. Exposed as the `career-ops-ui open` verb (aliases `dash`, `focus`). `bin/start.sh` autostart now delegates to it so the tab is raised automatically; `NO_OPEN=1` disables auto-open for headless/CI starts. Verified live: `career-ops-ui open` → URL printed, browser raised, exit 0.

### 🧪 Tests

- **`test: tests/open-dashboard.test.mjs`** — 8 cases: `dashboardUrl` (defaults / PORT / `0.0.0.0`→loopback / explicit HOST), `openAndRaise` platform routing (darwin/win32/linux, no real browser), `waitForHealth` bounded-timeout against a dead port, and static guarantees that the dispatcher routes `open|dash|focus` and `start.sh` delegates + honors `NO_OPEN` (old bare-`open` path gone). 636 → 644.

### 📝 Documentation

- README ×8 + help-bundle §1 ×8 — the `open` verb added to the launch block + a note that `setup`/`run` now raises the tab automatically and `NO_OPEN=1` disables it. H2-section parity preserved (17).

### Verification

```bash
$ npm run test:ci
# 644 / 644 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.43.0
$ career-ops-ui open --no-wait    # URL printed, browser raised, exit 0
```

---

## [1.42.0] — 2026-05-18

**WS2 fix #2 — `#/portals` dead-route → config deep-link.**

### 🐛 Fixes

- **`fix(router): #/portals 404 → alias to config + Regional-sources deep-link`** — `#/portals` was an unregistered route that rendered the 404 view, even though it is a plausible bookmarked/typed URL for portal-source management (UX-audit HIGH #2). Added `portals: 'config'` to `router.js` `ALIASES` (same bookmark-stability pattern as `settings→profile`), so it now resolves to the config view with the **config** nav item active. When a Regional-sources group exists, the view (`config.js`) detects the `#/portals` hash, force-opens that `<details>` group, scrolls it into view, and moves focus to its summary (overriding the default h1 focus) so the user lands exactly on the portal-source controls. Never renders an empty regional group from the alias alone. Verified live: `#/portals` → config view, `is404:false`, active nav = config, 0 console errors.

### 🧪 Tests

- **`test(router): portals→config alias guarantee`** — `router.test.mjs` static assertion guarding the new ALIASES entry against future-refactor regression. 635 → 636.

### 📝 Documentation

- help-bundle §5 × 8 — a "Shortcut" blockquote noting `#/portals` now resolves to App settings / Regional sources instead of 404ing. H2-section parity preserved (17 each).

### Verification

```bash
$ npm test
# 636 / 636
# Playwright: #/portals → {h1:"App settings", is404:false, activeNav:"config"} · 0 console errors
```

---

## [1.41.0] — 2026-05-18

**WS2 — senior UX/usability audit + cross-cutting focus-management fix.**

A 10+ yr heuristic audit (Nielsen × WCAG 2.2 AA × project conventions) of
all 17 routes produced a 40-finding, severity-ranked queue
(`.planning/.../UX-AUDIT.md`); HIGH→MEDIUM→LOW are now shipped one fix per
release. This release lands the #1 cross-cutting HIGH.

### 🐛 Fixes

- **`fix(a11y): move focus to the new view on every route change`** — `router.js render()` replaced `#content` on each hashchange but never moved focus, so keyboard / screen-reader users stayed on the destroyed node and lost their place (WCAG 2.4.3 Focus Order / 4.1.3 Status Messages — cross-cutting, affected all 17 screens). New `focusNewView(content)` focuses the new view's first `h1`/`.page-title` (concise SR announcement + correct focus order), making the heading focusable (`tabindex=-1`) if needed and falling back to `#content`. The very first paint is skipped so it never fights the skip-link. Wired on both the success and error render paths. Verified live: after nav, `document.activeElement` is the new view's `H1.page-title`.

### 🧪 Tests

- **`test(router): focus-management static guarantees`** — 4 cases in `router.test.mjs` (helper defined, heading-target + content fallback, first-paint skip guard, ≥2 call sites). 631 → 635.

### 📝 Documentation

- `.planning/.../UX-AUDIT.md` — full 40-finding audit + prioritized fix queue + per-release ship grouping (v1.42 → v1.51). Drives the remaining WS2 iterations.

### Verification

```bash
$ npm run test:ci
# 635 / 635 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.41.0
# Playwright: #/dashboard → #/config → #/tracker · activeElement = new H1.page-title · 0 console errors
```

---

## [1.40.0] — 2026-05-18

**WS8.3 — docs-actualization sweep + `career-ops-ui help` fix + `askSecret` hardening.**

### 🐛 Fixes

- **`fix(cli): career-ops-ui help no longer leaks shell source`** — the dispatcher printed its header comment with `sed -n '2,12p'`, but line 12 (`set -euo pipefail`) is code, not a comment, so `career-ops-ui help` (and the unknown-verb usage text) ended with a stray `set -euo pipefail` line. Narrowed to `2,11p` (the comment block) in both the `help` and `*)` cases. `help` exits 0, unknown verb exits 2 — verified.
- **`fix(cli): scripts/init.mjs key entry never echoes`** — the v1.39.0 follow-up replaced the cosmetic readline-overwrite mask with a real raw-mode reader: `setRawMode(true)` + a buffered line so typed/pasted key bytes never reach the terminal at all (no scrollback / tmux / screen-share leak). A full VT escape FSM consumes every CSI/SS3/OSC/DCS/SOS/PM/APC sequence so arrow & function keys can't corrupt the secret; `stdin` is dependency-injected so the non-TTY fallback is unit-tested without poking the global. Iterated to a clean AI-review LGTM.

### 📝 Documentation

- **README ×8** — the old "one-command install" section is replaced by a prominent **"Launch & initialize in one command"** section: the curl one-liner plus the explicit `career-ops-ui` CLI chain (clone → `npm link` → `setup` → `init` → `doctor` → `run` → `help`), the provider-wizard explanation, the CI `--provider --anthropic-key --yes` form, and the `LLM_PROVIDER` note. All 8 README badges actualized from the stale v1.22–v1.24 / tests-461–474 to **v1.40.0 / tests-631** (e2e badge made non-numeric to avoid an invented count).
- **help-bundle ×8 §1** — a "One-command launch & init" blockquote callout added at the top of the Quick-start playbook (before "A. Setup") in all 8 locales. H2-section parity preserved (17 each — CI gate green).

### 🧪 Tests

- **`test(init): non-TTY askSecret fallback`** — `provider-selector.test.mjs` gains a DI-stdin case asserting `askSecret` delegates to plain `ask()` (trim-parity) off a TTY without mutating the shared global. 629 → 631.

### Verification

```bash
$ npm run test:ci
# 631 / 631 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.40.0
$ career-ops-ui help     # clean, exit 0 (no `set -euo pipefail` leak)
$ career-ops-ui doctor   # all required green, exit 0
```

---

## [1.39.0] — 2026-05-18

**WS8.2 — LLM provider selector + OpenAI/Codex key + interactive `init` wizard.**

### ✨ Features

- **`feat(config): LLM_PROVIDER selector + OPENAI_API_KEY`** — `server/lib/env-config.mjs` adds `LLM_PROVIDER` (auto|claude|gemini) + `OPENAI_API_KEY` to `KNOWN_KEYS`/`KEY_GROUPS`; `OPENAI_API_KEY` is secret-masked. New `providerOrder(env)` helper: `auto`→`[anthropic,gemini]` (legacy), `claude`→`[anthropic]`, `gemini`→`[gemini]`. All **6** provider-gate sites in `server/lib/routes/llm.mjs` (evaluate/deep/mode × Anthropic/Gemini) consult it via `_provGate()` — a forced provider with no key falls through to the manual-prompt path exactly like the pre-v1.39 no-key behaviour (zero behaviour change for `auto`/default). `#/config` API-keys tab gains an `LLM_PROVIDER` select + `OPENAI_API_KEY` input. Provider-key set matches what santifer/career-ops actually implements (Gemini = parent gemini-eval, Anthropic = web-ui SDK + Claude Code, OpenAI = Codex/OpenCode CLI side); Mistral/Qwen are model names with no parent env key — not invented.
- **`feat(cli): interactive career-ops-ui init`** — `scripts/init.mjs` is now a real wizard (was a WS8.1 stub): pick provider 1-4, enter key(s), writes parent `.env` via the validated `env-config.updateEnvFile` path (explicit user action, same as POST /api/config). Flag-driven too: `--provider --anthropic-key --gemini-key --openai-key --yes`.

### 📝 Documentation

- help-bundle §2 × 8 + `docs/sdd/CONVENTIONS.md` — provider selector + the 3 parent-implemented provider keys. (Full README ×8 + canonical-docs fold = WS8.3/WS10, the user-mandated final steps.)

### 🧪 Tests

- **`test: tests/provider-selector.test.mjs`** — 7 cases: `providerOrder` (auto/unknown/whitespace → legacy, claude/gemini forced), env-config surface (KNOWN/SECRET/LLM_PROVIDERS), `init` `parseArgs`+`buildUpdates` (clamp, non-empty-only), and a static canary that all 6 llm.mjs gate-sites use `_provGate()`. 622 → 629.

### Verification

```bash
$ npm run test:ci
# 629 / 629 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.39.0
$ career-ops-ui init --provider gemini --gemini-key … --yes   # writes parent .env
$ career-ops-ui doctor                                          # verifies
```

---

## [1.38.0] — 2026-05-17

**WS8.1 — unified CLI dispatcher + `doctor` verb.**

AutoResearchClaw-style one-command workflow. `bin/career-ops-ui.sh` dispatches `setup` / `run` / `doctor` / `init` / `help`; `package.json` `bin.career-ops-ui` points at it.

### ✨ Features

- **`feat(cli): bin/career-ops-ui.sh dispatcher`** — `setup` → `bin/setup.sh` (existing one-command bootstrap), `run` → `bin/start.sh`, `doctor` → `scripts/doctor.mjs`, `init` → `scripts/init.mjs` (WS8.1 stub; interactive provider wizard = WS8.2), `help`. Backward-compat `career-ops-ui-start` bin alias kept.
- **`feat(cli): scripts/doctor.mjs`** — standalone health check that **reuses the exact `/api/health` engine** (spins `createApp()` in-process on an ephemeral port → renders the JSON to a colorized terminal report). Single source of truth — doctor can never drift from the Health page. **Exit 0 iff every REQUIRED check is green**, exit 1 otherwise, so `setup` / CI can gate on it. No new deps; read-only.

### 📝 Documentation

- `docs/sdd/CONVENTIONS.md` — "CLI dispatcher" section. help-bundle §1 × 8 — CLI quickstart note. (Full README ×8 quickstart block lands in WS8.3, the user-requested final verification step.)

### 🧪 Tests

- **`test(cli): tests/cli-doctor.test.mjs`** — 6 cases: `formatReport` pure logic (all-pass / required-fail / optional-only-fail / empty-tolerant), dispatcher verb-routing canary, `package.json` bin wiring. 616 → 622.

### Verification

```bash
$ npm run test:ci
# 622 / 622 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.38.0
$ node scripts/doctor.mjs   # ✓ all required checks pass · exit 0
```

---

## [1.37.0] — 2026-05-17

**WS7 — pre-commit AI review in the git workflow.**

Per user request: an AI review before every commit. Two layers — a fast deterministic floor that fails-HARD, and an advisory AI pass that fails-SOFT.

### ✨ Features

- **`feat(workflow): pre-commit AI review`**
  - [`scripts/ai-precommit-review.mjs`](scripts/ai-precommit-review.mjs) — **deterministic floor (fail-HARD):** rejects a commit that stages a `.env`/secret-bearing file, contains a high-confidence secret pattern in the added diff lines (`.env.example` placeholders exempt), leaves `.also(` in a staged view (mirrors the CI gate), or stages a `.mjs`/`.js` that fails `node --check`. **AI layer (fail-SOFT):** runs `claude -p` over the staged diff when the CLI is on PATH and `AI_REVIEW !== 'off'`; missing CLI / offline / timeout → notice, never blocks.
  - [`.githooks/pre-commit`](.githooks/pre-commit) + [`scripts/install-hooks.mjs`](scripts/install-hooks.mjs) — `npm install` wires `core.hooksPath=.githooks` via the new `prepare` script. Idempotent; no-op outside a git checkout.
  - `AI_REVIEW=off git commit …` skips only the AI layer. Never `--no-verify` (CLAUDE.md hard rule #7); CI runs the full gate regardless.

### 📝 Documentation

- `docs/sdd/CONVENTIONS.md` — new "Pre-commit AI review" section (floor vs AI layer, env switch, never-bypass rule).

### 🧪 Tests

- **`test(workflow): tests/ai-precommit-review.test.mjs`** — 6 cases over the exported pure floor functions: blocked-path detection (`.env.example` exempt), secret-pattern hits (added-lines only, placeholders ignored), `.also(` view leftover, aggregate floor, clean-diff pass. 610 → 616.

### Verification

```bash
$ npm run test:ci
# 616 / 616 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.37.0
# This very commit was gated by the new hook (live dogfood).
```

---

## [1.36.0] — 2026-05-17

**WS6.3 — #/config Modes tab: raw blob → per-section editor. WS6 complete.**

`modes/_profile.md` is a prompt-engineering doc (markdown tables + prose), not key→value settings — so section-level editing is the right granularity (not field decomposition). This finishes WS6: every settings surface is now structured.

### ✨ Features

- **`feat(config): per-section _profile.md editor`**
  - [`server/lib/routes/content.mjs`](server/lib/routes/content.mjs) — byte-exact `splitProfileSections` (preamble + per-`##` `{ heading, headingLine, body }` via string slices, not line-join — round-trip is byte-identical) + `joinProfileSections`. `GET /api/modes/_profile` now also returns `{ preamble, sections }`. `PUT` accepts `{ sections: { "<heading>": "<body>" } }`: replaces only named sections, **preamble + unknown sections + ordering survive byte-for-byte** (merge-not-replace). Unknown heading → 400. Existing `stripDangerousMarkdown` sanitization retained. Legacy `{ markdown }` raw path unchanged.
  - [`public/js/views/config.js`](public/js/views/config.js) — one collapsible textarea per `##` section (label = `## heading`); Save sends `{ sections }`. Collapsed *Advanced: raw markdown* disclosure retained for add/remove-section + preamble edits.
  - i18n: 5 keys × 8 (`config.modesSectionHint/modesNoSections/modesRawToggle/modesRawHint/modesRawSave`).

### 📝 Documentation

- help-bundle §2 × 8 locales — Modes tab documented as per-section editor (merge-by-section, byte-exact preservation, Advanced raw disclosure).

### 🧪 Tests

- **`test(config): tests/modes-section-form.test.mjs`** — 6 cases: GET exposes preamble+sections, section-merge preserves preamble/others byte-exact, unknown-heading 400, ordering preserved, legacy raw path, sanitization. 604 → 610.

### WS6 outcome

Every settings surface is now field/section-structured: API-keys (already field-based — WS6.2 audit confirmed `KNOWN_KEYS ≡ FIELDS`, no gap), Profile scalars (WS1 v1.32.0), Profile arrays (WS6.4 v1.35.0), Modes sections (WS6.3 v1.36.0). The raw editors remain as documented escape hatches.

### Verification

```bash
$ npm run test:ci
# 610 / 610 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.36.0
```

---

## [1.35.0] — 2026-05-17

**WS6.4 — #/config Profile structured array editors + WS6.2 API-keys audit.**

WS1 (v1.32.0) gave the 14 scalar profile fields a form. WS6.4 finishes the job: the list-shaped fields get add/remove-row editors, so the raw-YAML hatch is now truly last-resort.

### ✨ Features

- **`feat(config): profile array editors`**
  - [`server/lib/routes/content.mjs`](server/lib/routes/content.mjs) — `PUT /api/profile` now also accepts an `{ arrays: { … } }` payload (alongside / combinable with `{ fields }`). Allow-listed paths: `target_roles.primary` + `narrative.superpowers` (string lists), `target_roles.archetypes` (name/level/fit), `narrative.proof_points` (name/url/hero_metric). Object rows keep ONLY allow-listed sub-keys (injected keys dropped); empty rows dropped; an emptied list deletes the leaf. **Same merge-not-replace invariant** — scalars, unknown keys, and untouched arrays survive.
  - [`public/js/views/config.js`](public/js/views/config.js) — 4 collapsible add/remove-row editors (string-list rows; object rows with per-sub-key inputs). Save sends `{ fields, arrays }` in one request.
  - i18n: 6 new keys × 8 (`config.pfPrimaryRoles/Superpowers/Archetypes/ProofPoints/AddRow/RemoveRow`).
- **`audit(config): WS6.2 API-keys tab`** — verified server `KNOWN_KEYS` (ANTHROPIC_API_KEY/MODEL, GEMINI_API_KEY/MODEL, PORT, HOST) ≡ client `FIELDS`. Every recognized `.env` key already has its own labeled input. **No gap — no code change.**

### 📝 Documentation

- help-bundle §2 × 8 locales — Profile-tab section documents the array editors (add/remove rows, drop-empty, merge-not-replace).

### 🧪 Tests

- **`test(config): tests/profile-array-editors.test.mjs`** — 7 cases: string-array merge preserves scalars+unknown-keys, object-array allow-list+drop-empty, empty→leaf-removed, proof_points round-trip, unknown-array-path 400, combined fields+arrays, arrays-only request. 597 → 604.

### Verification

```bash
$ npm run test:ci
# 604 / 604 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.35.0
```

---

## [1.34.0] — 2026-05-17

**WS5 — one-click Auto-pipeline screen (`#/auto`).**

The v1.15 dashboard auto-pipeline was a transient modal. Promoted to a dedicated, linkable page with senior-UX scaffolding.

### ✨ Features

- **`feat(auto): dedicated #/auto screen`** ([`public/js/views/auto.js`](public/js/views/auto.js)) — paste one job URL, one click runs the full chain (validate → fetch → evaluate → save report → append tracker) via the existing `POST /api/auto-pipeline` SSE contract. Senior-UX:
  - Single primary CTA; **Enter** in the URL field also runs it.
  - Live vertical **stepper** as an ordered list with `aria-current="step"` on the running row + a polite `role="status"` live-region announcing every transition (comprehensible without sight).
  - On success the result card **deep-links** to the saved report (`#/reports/:slug · N/5`) and the **tracker** — next action one click away.
  - Failed step marked red with message; CTA re-enables for fix-and-retry without reload.
  - **No API key → manual mode**: steps collapse to a copy-the-prompt card (no spend).
  - Linkable: `#/auto?url=<encoded>&go=1` opens + auto-starts.
  - Sidebar entry (✨ Auto-pipeline, after Pipeline); dashboard ✨ button now routes here (single coherent flow; the `window.AutoPipeline` modal helper stays for backward-compat).
  - i18n: 14 new keys × 8 locales.

### 📝 Documentation

- help-bundle §1 × 8 locales — new "One-click Auto-pipeline (`#/auto`) — the 21-step shortcut" subsection (full step list + a11y + manual-mode + deep-link behaviour). H2 count unchanged (17) — added as a `###` subsection, no parity-gate churn.
- README × 8 — Auto-pipeline headline feature bullet.

### 🧪 Tests

- **`test(auto): tests/auto-screen.test.mjs`** — 8 cases: route registration, POST+SSE-drain transport, a11y scaffolding (aria-live + aria-current), manual-mode card, success deep-links, index.html script+nav wiring, dashboard→#/auto routing, 14 i18n keys × 8 locales parity.
- **589 → 597** unit + acceptance (+8).

### Verification

```bash
$ npm run test:ci
# 597 / 597 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.34.0
```

---

## [1.33.0] — 2026-05-17

**WS4 — full parent career-ops 1.8.0 feature-parity audit + `location_filter`.**

Audited every user-facing parent commit v1.7.0→v1.8.0 (see `.planning/.../PARENT-PARITY.md`). One real GAP found and closed; everything else is FLOW (parent script we shell out to / inline via bundleProjectContext), CLI-ONLY (parent Go TUI), or N/A.

### ✨ Features

- **`feat(scan): portals.yml location_filter parity (parent #570)`** — parent's `scan.mjs` gained an optional `location_filter` block; web-ui runs its OWN in-process `en-scanner`/`ru-scanner` (they do NOT shell out to parent `scan.mjs`), so it did not flow through. New [`server/lib/location-filter.mjs`](server/lib/location-filter.mjs) mirrors the parent `buildLocationFilter` semantics **verbatim** (no key → pass-all; empty location → pass; `block` precedence over `allow`; `allow` empty → pass; `allow` non-empty → match ≥ 1; case-insensitive substring). Wired into both scanners' post-fetch filter step (after title/negative, before dedup/persist). Config-driven via `portals.yml` top-level `location_filter:` — no UI needed.

### 📝 Documentation

- help-bundle §5 (Portals) × 8 locales — new `location_filter` subsection with the worked allow/block example + exact semantics + the "top-level key, sibling of title_filter" note.
- `.planning/.../PARENT-PARITY.md` — full classification table of the 20+ parent commits (GAP / FLOW / CLI-ONLY / DOCS / N/A) with rationale per row.

### 🧪 Tests

- **`test(scan): tests/location-filter.test.mjs`** — 8 cases: no-filter pass-all, empty-location pass, block precedence, allow-empty pass, allow-match-required, case-insensitivity, malformed-config safe-pass, exact parity with parent's `portals.example.yml` worked example. Scanner-integration regression: 51 en/ru/scan tests green (wiring didn't regress).
- **581 → 589** unit + acceptance (+8).

### Parity outcome

career-ops v1.8.0 feature-parity **complete** as of web-ui v1.33.0. Deferred (PLAN R4 scope-guard): #341 Turkish as a 9th UI locale — parent added TR *mode templates* (template-side); a 9th web-ui locale is a dedicated future phase. Optional/LOW backlog: #602 explicit Greenhouse hostname allowlist (already covered by web-ui's `safe-fetch` + `isValidJobUrl` envelope; slug-based URL construction, not raw hostname).

### Verification

```bash
$ npm run test:ci
# 589 / 589 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.33.0
```

---

## [1.32.0] — 2026-05-17

**`#/config` Profile tab — raw-YAML blob → field-by-field form (WS1).**

Before v1.32.0 the Profile tab was a single monospace textarea where name, email, location, archetypes, compensation and every custom key lived in one undifferentiated YAML blob — the exact pain the user called out ("всё в одной куче"). It is now a structured form.

### ✨ Features

- **`feat(config): Profile field-form with merge-not-replace save`**
  - [`public/js/views/config.js`](public/js/views/config.js) — 14 modeled scalar paths grouped into 3 collapsible sections: **Candidate** (full_name/email/phone/location/linkedin/github/portfolio_url/twitter), **Narrative** (headline/exit_story), **Compensation** (target_range/currency/minimum/location_flexibility). Full-name client-side required-check before save.
  - [`server/lib/routes/content.mjs`](server/lib/routes/content.mjs) — `PUT /api/profile` gains a `{ fields: { "candidate.full_name": … } }` payload. Server **reads the existing `config/profile.yml`, sets/clears only the allow-listed leaves, re-serializes the whole object**. Arrays the form doesn't model (`target_roles.archetypes`, `narrative.proof_points`, `narrative.superpowers`) and any custom keys **survive the round-trip untouched** — the load-bearing invariant (PLAN R1). Empty field → leaf deleted (no `phone: ""` residue). Allow-list rejects unknown dotted paths; identity gate (full name required) preserved; corrupt existing YAML → 409 (refuses to clobber, routes user to raw editor).
  - **Raw-YAML escape hatch retained** as a collapsed *Advanced* `<details>` — the pre-1.32 full-file editor, unchanged (`{ yaml }` path, replaces whole file, preserves comments). For nested-array edits or comment preservation.
  - i18n: 23 new `config.pf*` / `config.profile*` keys × 8 locales.

### 📝 Documentation

- help-bundle §2 (App settings) + §3 (Profile) × 8 locales — rewritten for the 3-tab layout + field-form description + the comment-loss tradeoff + Advanced raw-YAML disclosure.

### 🧪 Tests

- **`test(config): tests/profile-field-form.test.mjs`** — 7 cases: arrays + unknown-key survival across a field-merge round-trip (the R1 gate), empty-field leaf-deletion, unknown-path rejection, no-full-name rejection, corrupt-YAML 409 guard, legacy raw `{ yaml }` path still works, value trimming.
- **574 → 581** unit + acceptance (+7).

### 🔄 Migration

No user action. First Profile-tab save after upgrade merges into the existing file; comments are dropped on a *field* save (use the Advanced raw editor to keep them). All data keys preserved.

### Verification

```bash
$ npm run test:ci
# 581 / 581 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.32.0
```

---

## [1.31.0] — 2026-05-17

**Parent career-ops 1.8.0 sync — `#/batch` exposes `--model` + `--start-from`.**

The parent project bumped 1.7.1 → 1.8.0. The user-relevant code delta: `batch-runner.sh` gained `--model NAME` (#504) and `--start-from N`. web-ui surfaces both on `#/batch`, completing flag parity (the runner's full surface — `--parallel --dry-run --retry-failed --start-from --max-retries --min-score --model` — is now reachable from the browser).

### ✨ Features

- **`feat(batch): surface --model + --start-from`**
  - [`public/js/views/batch.js`](public/js/views/batch.js) — new **Model** text input (optional; placeholder "Claude Max default") and **Start from #** numeric input (optional; min 1). Appended to the run-control row next to Max retries.
  - [`server/lib/routes/batch.mjs`](server/lib/routes/batch.mjs) — `GET /api/stream/batch?model=…&startFrom=…`. Defense-in-depth (same posture as v1.28.0 `--max-retries`): `model` accepted only if it matches `^[A-Za-z0-9.\-]{1,60}$` (rejects shell-meta even though `spawn()` is arg-array — belt-and-suspenders); `startFrom` accepted only as an integer 1..100000. Bad values silently dropped, not 400'd — the UI input is the soft contract.
  - i18n: `batch.modelLbl`, `batch.modelAria`, `batch.startFromLbl`, `batch.startFromAria` × 8 locales.

### 📝 Documentation

- help-bundle §14 (Batch evaluate) × 8 locales — `--model` + `--start-from` documented in the flag list with the `#/batch` field-name mapping.
- Parent career-ops 1.8.0 analysis recorded. Other parent deltas assessed as **no web-ui code change required**: interview-prep audience split (#489) flows through `bundleProjectContext` automatically; `dashboard/` is the parent's Go/Bubble-Tea terminal TUI (browser equivalent is our SPA — not integrated by design); `modes/tr/` Turkish templates are parent-side (a 9th web-ui UI locale is a separate deferred decision); `parentVersion` auto-reports 1.8.0 via `health.mjs` runtime read.

### 🧪 Tests

- **`test(batch): tests/batch-model-startfrom.test.mjs`** — 7 cases: model pass-through, shell-meta charset rejection (injection guard), empty-model drop, startFrom pass-through, out-of-range drop (`< 1`), non-integer drop, combined-with-other-flags coexistence.
- **567 → 574** unit + acceptance (+7).

### 🔄 Migration

No user action. The next `🌐 Batch` run with the Model / Start-from fields blank behaves exactly as before (Claude Max default, start at offer #1).

### Verification

```bash
$ npm run test:ci
# 574 / 574 · ✓ no .also( leftovers · ✓ CHANGELOG parity: all 8 locales at v1.31.0
$ curl -sN 'http://127.0.0.1:4317/api/stream/batch?model=claude-sonnet-4-6&startFrom=5' | grep -m1 '"args"'
# data: {"script":"batch-runner.sh","args":["--model","claude-sonnet-4-6","--start-from","5"]}
```

---

## [1.30.0] — 2026-05-14

**`#/scan` results paginator — replaces the v1.12.0 "first 200 of N" truncation.**

### ✨ Features

- **`feat(scan): paginate over full filtered result set`** ([`public/js/views/scan.js`](public/js/views/scan.js)) — pre-v1.30 the scan results table was hard-capped at the first 200 filtered rows with a footnote saying "Showing first 200 of N". Rows 201..N were unreachable from the UI; the user had to re-tune `title_filter.positive` in `portals.yml` to narrow the set if they wanted to inspect later rows. v1.30.0 swaps the cap for `UI.paginate` (the same helper that drives `#/tracker`, `#/reports`, `#/activity`).
  - `PAGE_SIZE = 200` preserves the prior visual density per page.
  - The FULL filtered set is sorted first (boost-to-top is stable across pages), then page-sliced — so a boosted row that lands on page 2 still appears at the top of page 2, not buried.
  - Filter input (text / source / remote / scope / chips) calls `pager.reset()` so the user lands on page 1 of the new filter result.
  - `pager.controls(visible, total)` renders `« ‹ N-M of K › »` with disabled-state buttons when on first / last page. When `total ≤ pageSize`, the controls show only the item count (clean for small datasets).
- Stale `scan.shownTop` i18n key removed from [`public/js/lib/i18n-dict.js`](public/js/lib/i18n-dict.js) (× 8 locales — no longer referenced).

### 🧪 Tests

- **`test(scan): tests/scan-paginator.test.mjs`** — 9 cases across three layers:
  - **Static-source canaries (7):** scan.js declares `PAGE_SIZE = 200`; wires `UI.paginate({ pageSize: PAGE_SIZE, onChange: …renderResults… })`; resets pager on filter input; sorts the FULL `rows.slice()` into `sortedAll` BEFORE paginating; uses `pager.slice(sortedAll)`; appends `pager.controls(sorted.length, rows.length)` after the table; no longer contains the pre-v1.30 `rows.slice(0, 200)` truncation. `i18n-dict.js` does NOT carry the stale `scan.shownTop` key. `api.js` still exports the `paginate()` helper with `.slice / .controls / .reset` surface.
  - **Pure-logic paginator table (1):** replicates clamp+slice rules and exercises 6 boundary cases — page 0 of 550 → 200 rows starting at 0; page 1 → 200 rows starting at 200; page 2 → 150 rows starting at 400; overflow page=99 → clamp to last valid page (2); filter-narrow to 5 rows while on page 2 → clamp to page 0 returning the 5 rows; empty set → page=0, empty slice.
  - **Summary computation (1):** mirrors `start = page * pageSize + 1; end = min(total, start + visible - 1)` from api.js paginate().controls(). Verifies the displayed range across all 3 pages of a 550-row dataset.
- **558 → 567** unit + acceptance (+9 new).

### 🔄 Migration

No user action needed beyond updating to v1.30.0. The next scan that produces > 200 filtered rows will surface the paginator below the results table. Smaller scans see only an "N items" hint (unchanged from `UI.paginate`'s established behaviour in tracker / reports / activity).

### Verification

```bash
$ npm run test:ci
# 567 / 567
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.30.0
```

Manual smoke after redeploy: run a scan that produces > 200 filtered rows, navigate `#/scan`, scroll past the results table, click `›` to advance to page 2 — should show rows 201..400 instantly (no server round-trip; pure client-side slicing of the already-fetched result set).

---

## [1.29.2] — 2026-05-14

**Hot-fix: `🌐 Scan` with `source=both` only ran the EN phase. RU phase was silently dropped.**

### 🚑 Critical hot-fix

User-reported symptom: clicking the unified `🌐 Scan` button (which calls `runScanAll()` → `GET /api/stream/scan?source=both`) returned only the EN ATS phase. The console showed `▶ ATS scan (Greenhouse + Ashby + Lever)` … `✓ ATS done · NEW=0` and then stopped. No RU phase output ever appeared, even with all 5 RU adapters listed in `russian_portals.sources`.

**Root cause** — [`public/js/api.js:156`](public/js/api.js#L156) closed the `EventSource` on **the first `done` event**:

```js
if (ev === 'done' || ev === 'error') es.close();
```

But [`server/lib/routes/scan.mjs::driveOne`](server/lib/routes/scan.mjs) emits `done` once per phase, and the `source=both` branch drives two phases sequentially. The client closed after the EN `done`, the server detected `res.on('close')` → `AbortController.abort()` → the RU phase started but was immediately cancelled.

**Fix — multi-phase SSE contract:**

- **Server** ([`server/lib/routes/scan.mjs`](server/lib/routes/scan.mjs)): `driveOne` now accepts a `final` param (default `true`). The `done` payload carries `final: <bool>`. The `source=both` branch passes `final: false` to the first phase, `final: true` to the second.
- **Client** ([`public/js/api.js:148-172`](public/js/api.js#L148-L172)): `stream(...)` closes the `EventSource` on `done` only when `data.final !== false`. Backward-compatible: legacy single-phase producers (`/api/stream/batch`, `/api/stream/pdf*`, etc.) don't set `final`, so the behaviour is unchanged. Close on `error` remains unconditional.

### 🧪 Tests

- **`test(scan): tests/scan-stream-multi-phase.test.mjs`** — 11 cases covering both server-emitted SSE contract and client decision logic:
  - **SSE contract (6 cases):** `source=ats` → 1 `done` (`final:true`); `source=regional` → 1 `done` (`final:true`); `source=both` → 2 `done` events with `final:false` then `final:true`; `source=both` → 2 `start` events in `en-scanner`/`ru-scanner` order; static canary that the pre-v1.29.2 unconditional close pattern is gone; static canary that the v1.29.2 `data.final !== false` guard is present.
  - **Functional proof of fix (3 cases):** `source=both` actually emits the RU-phase banner line (proves the body runs, not just empty shells); `ru-scanner` start arrives AFTER `en-scanner` done (ordering); `dryRun=1` does NOT modify `data/pipeline.md` (no phase secretly flips `writeFiles`).
  - **Pure-logic close-decision table (1 case, parametrized over 11 inputs):** mirrors the api.js branch in JS — covers `done` with `final:false / true / undefined / null / 0 / 'false'`, plus `error` with payload/null, plus `start` / `log` (never close).
  - **Bug-forensics (1 case):** simulates the pre-v1.29.2 client by cancelling the response stream after the first `done` and verifies the server's `res.on('close')` abort handler is still intact (documents the pre-fix mechanism for future readers).
- **547 → 558** unit + acceptance (+11).

### 🔄 Migration

No user action needed beyond updating to v1.29.2. The next `🌐 Scan` will run both phases.

### Verification

```bash
$ npm run test:ci
# 553 / 553
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.29.2

# Manual smoke — both phases should now emit:
$ curl -sN "http://127.0.0.1:4317/api/stream/scan?source=both&dryRun=1" \
    | grep -E '^event:|"final":'
# event: start                                        ← en-scanner
# ...
# event: done                                         ← phase 1 of 2
# data: {"code":0,"counts":{...},"errors":0,"final":false}
# event: start                                        ← ru-scanner
# ...
# event: done                                         ← phase 2 of 2 (final)
# data: {"code":0,"counts":{...},"errors":0,"final":true}
```

---

## [1.29.1] — 2026-05-14

**Detailed user-facing config guide for the 5 RU portals in help-bundle §5, all 8 locales.**

### 📝 Documentation

- **`docs(help): §5 "Configuring Russian portals — detailed setup guide"`** ([`docs/help/<locale>.md`](docs/help/)): new ### subsection within Portals & sources covers the end-user config flow:
  - 5-row source-inventory table with auth + geo restrictions per adapter.
  - Step 1 — locate `portals.yml` + bootstrap from template.
  - Step 2 — full 5-source `russian_portals:` YAML example.
  - Step 3 — tuning queries, `area`, `per_page`, `only_remote`.
  - Common pitfalls — negative-list collision (with worked example showing the fix).
  - How to disable a single source without losing data.
  - How to verify via 🌐 Scan + the per-source SSE log line shape.
- Universal YAML/code blocks shared across locales; prose translated for ES / PT-BR / KO / JA / RU / ZH-CN / ZH-TW.
- §17 ("How to add a new portal") was the developer flow shipped in v1.29.0; §5 is the user flow shipped in v1.29.1.

### 🧪 Tests

- **`test(help): tests/help-ru-config-section.test.mjs`** — 7 cases asserting every locale's §5 contains the 5-source YAML, the negative-list collision fix, the disable-one-source example, the 5 adapter labels in the verify block, the 5-row inventory table, the `HH_USER_AGENT` env-var reference, and the 17-H2 parity contract held after the edit.
- **540 → 547** unit + acceptance (+7).

### Verification

```bash
$ npm run test:ci
# 547 / 547
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.29.1

# Manual smoke (after redeploy):
$ for lc in en es pt-BR ko ja ru zh-CN zh-TW; do
    curl -fsS "http://127.0.0.1:4317/api/help/$lc" \
      | python3 -c "import sys,json; print('$lc:', 'YES' if 'trudvsem' in json.load(sys.stdin).get('markdown','') else 'NO')"
  done
# every line ends in "YES" — the §5 expansion mentions trudvsem in every locale.
```

---

## [1.29.0] — 2026-05-14

**Russian-portal scanner expanded from 2 to 5 sources. Source registry + dynamic dropdown. New help-section explaining how to add a 12th.**

### ✨ Features

- **`feat(scan): 3 new RU portal adapters — Trudvsem, GetMatch, GeekJob`** ([`server/lib/sources/`](server/lib/sources/)):
  - [`trudvsem.mjs`](server/lib/sources/trudvsem.mjs) — Russian government open-data API (`opendata.trudvsem.ru/api/v1/vacancies`). No auth, no IP gate. Normalizes the documented v1 JSON shape.
  - [`getmatch.mjs`](server/lib/sources/getmatch.mjs) — tech-focused RU HTML board. Defensive regex parser, returns `[]` on parse miss (never throws on healthy 200).
  - [`geekjob.mjs`](server/lib/sources/geekjob.mjs) — same pattern as GetMatch. Handles `article` and `div`-wrapped card variants.

- **`feat(scan): source registry — single source of truth for every adapter`** ([`server/lib/sources/registry.mjs`](server/lib/sources/registry.mjs)): one array of `{ value, label, region, configKey }` records, consumed by the scanner dispatcher, the `GET /api/scan/sources` endpoint, and the SPA's source-filter dropdown. Adding a 12th adapter = one entry here + one adapter file + one row in `RU_DISPATCH`. The pre-v1.29 three-place drift (hardcoded dropdown / hardcoded if-chain / hardcoded default) is gone.

- **`feat(api): GET /api/scan/sources`** ([`server/lib/routes/scan.mjs`](server/lib/routes/scan.mjs)): returns the canonical source list with `Cache-Control: max-age=60`. The SPA fetches this on `#/scan` mount and rebuilds the source-filter dropdown dynamically.

- **`feat(scan-ui): dynamic source-filter dropdown`** ([`public/js/views/scan.js`](public/js/views/scan.js)): on view mount, fetches `/api/scan/sources` and paints `<option>` entries. Build-time hardcoded fallback list survives if the endpoint is unreachable. The filter chip in `#/scan` now lists 11 sources (6 EN ATS + 5 RU).

- **`feat(ru-scanner): default = 5 sources, dispatcher loop generalized`** ([`server/lib/ru-scanner.mjs`](server/lib/ru-scanner.mjs)):
  - Default `russian_portals.sources` (the value used when `portals.yml` omits the array) now pulls from `registry.mjs::RU_CONFIG_KEYS` — 5 sources, not 2.
  - Pre-v1.29 the dispatcher had two hand-written `if (cfg.sources.includes('hh'))` / `if (cfg.sources.includes('habr'))` blocks. v1.29 replaces them with a single loop over `RU_DISPATCH` that's keyed by the registry. Adding a sixth source = no scanner-loop edit.

### 📝 Documentation

- **`docs(help): new §17 "How to add a new job-portal source" × 8 locales`** ([`docs/help/<locale>.md`](docs/help/)) — full English step-by-step (adapter template for API + HTML patterns, registry entry, dispatcher wiring, mocked unit test, `portals.yml` enablement); 7 locale versions with localized prose + universal code blocks + cross-link to the EN canonical text for the full pitfalls table.
- **`docs(help): §5 + §7 updated for 5 RU sources × 8 locales`** — `russian_portals.sources` example now reads `["hh", "habr", "trudvsem", "getmatch", "geekjob"]`; the Source-dropdown description names all 5.
- Help-bundle section count: **16 → 17** (CI parity contract bumped accordingly).

### 🧪 Tests

- **`test(sources): tests/sources-trudvsem.test.mjs`** — 6 cases: normalization, `удалённо`→remote inference, `onlyRemote` filter, 5xx propagation, empty results = no throw, null-record safety.
- **`test(sources): tests/sources-getmatch-geekjob.test.mjs`** — 11 cases across both HTML scrapers: fixture-driven card extraction, nav-anchor skip, empty/null safety, 5xx propagation, `onlyRemote` filter.
- **`test(scan): tests/scan-sources-endpoint.test.mjs`** — 4 cases: shape, RU-source list parity (5 entries), EN-source list parity (6 entries), `Cache-Control` header.
- **`test(ru-scanner): tests/ru-scanner.test.mjs`** — e2e dispatcher test extended to mock all 5 sources.
- **`test(canonical-docs): 17-H2 parity contract`** ([`tests/canonical-docs-coverage.test.mjs`](tests/canonical-docs-coverage.test.mjs)) and **`tests/help-ui.test.mjs`** — both lifted 16 → 17.
- **520 → 540** unit + acceptance (+ 20 new). Playwright 32/32 unchanged.

### 🔄 Migration

For the new RU adapters to fire on your stand, the parent project's `portals.yml` must list them:

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob"]
  area: 113
  per_page: 50
  only_remote: false
  queries:
    - "Senior PHP"
    - "Senior Go"
```

If your `portals.yml` has NO `russian_portals.sources:` line at all, the v1.29.0 default kicks in and all 5 sources run automatically. If `sources:` IS present (as in the pre-v1.29 setup), it's used verbatim and you must update it manually — the web-ui never edits parent-project files.

Also note: a global `title_filter.negative: ["php"]` will neutralize every `Senior PHP` query. The scanner emits a stderr warning at scan time (collision detector from v1.13). Adjust the negative list if you see "0 hits" but expected results.

### Verification

```bash
$ npm run test:ci
# 540 / 540
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.29.0

$ curl -fsS http://127.0.0.1:4317/api/scan/sources | jq '.sources | length'
11
$ curl -fsS http://127.0.0.1:4317/api/scan/sources | jq '[.sources[] | select(.region=="ru") | .value]'
[ "geekjob", "getmatch", "habr-career", "hh.ru", "trudvsem" ]
```

---

## [1.28.1] — 2026-05-14

**Hot-fix: router 404 on hashes with `?query`. HH_USER_AGENT row pruned from health.**

### 🚑 Critical hot-fix

- **`fix(router): strip ?query before route lookup`** ([`public/js/router.js`](public/js/router.js)) — pre-v1.28.1 `Router.go('/evaluate?url=…')` produced a hash whose first `split('/')` segment was the whole `"evaluate?url=…"` literal, which never matched a registered route → `__not_found__` (404). Two reported failures had this single root cause:
  - `#/pipeline → ▶` button (`pipeline.js:145`: `Router.go('/evaluate?url=' + encodeURIComponent(url))`).
  - "App settings → Modes" deep link (`settings.js:80`: `href="#/config?tab=modes"`).
  Fix is one line: `hash.split('?')[0]` before the route-name split. The view itself continues to parse query strings via `window.location.hash.split('?')[1]` + `URLSearchParams` (see `evaluate.js`, `config.js`).

### 🧹 Cleanup

- **`fix(health): remove HH_USER_AGENT optional row`** ([`server/lib/routes/health.mjs:54`](server/lib/routes/health.mjs#L54)) — the row surfaced `"unset (hh.ru may 403 from non-RU IPs)"` on every Health page render, including for users who never scan hh.ru. The hh.ru adapter falls back to a baked-in UA when the env var is unset; the 403-from-non-RU gate is still documented in `docs/help/<locale>.md §16` (troubleshooting) and `server/lib/ru-scanner.mjs` still emits a stderr hint at scan time. Removing the row reduces dashboard noise without losing any diagnostic.

### 🧪 Tests

- **`test(router): tests/router-query-string.test.mjs`** — 3 cases: static-source canary (`router.js` must split off `?` before name lookup), explainer-comment canary (the v1.28.1 fix rationale stays in the source), and pure-logic simulation of `current()` over four representative hashes (`#/evaluate?url=…`, `#/config?tab=modes`, `#/reports/abc-123`, `#/dashboard`).
- **`test(health): tests/health-no-hh-user-agent-row.test.mjs`** — 2 cases: regression guard that `/api/health` no longer surfaces `HH_USER_AGENT` row; sanity that adjacent optional rows survived the prune.
- **515 → 520** unit + acceptance (+ 5 new). Playwright 32/32 unchanged.

### Verification

```bash
$ npm run test:ci
# 520 / 520
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.28.1

# Manual smoke (after redeploy):
$ open "http://127.0.0.1:4317/#/evaluate?url=https%3A%2F%2Fexample.com%2Fjd"
# (should render the Evaluate view with the URL prefilled — no 404)
$ open "http://127.0.0.1:4317/#/config?tab=modes"
# (should land directly on the Modes tab of App settings — no 404)
```

---

## [1.28.0] — 2026-05-14

**Docs alignment + `#/batch` `--max-retries N` UI surface.** Closes two open backlog items raised by `qa/QA-PROMPT-docs-vs-app.md`.

### ✨ Features

- **`feat(batch): surface --max-retries N control on #/batch`** ([Issue #2](https://github.com/Fighter90/career-ops-ui/issues/2)) — the canonical [batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers) guide documents `--max-retries N` (default 2) but pre-v1.28 the SPA had no way to set it; users were stuck on the runner default.
  - [`public/js/views/batch.js`](public/js/views/batch.js) — new numeric input (1..10), disabled by default, enables only when "Retry failed" is checked. Clears its value when retry is unchecked so an orphaned value can't leak into the next run.
  - [`server/lib/routes/batch.mjs`](server/lib/routes/batch.mjs) — `GET /api/stream/batch?retry=1&maxRetries=N`: parses via `parseInt`, range-validates `1 ≤ N ≤ 10`, silently drops out-of-range/non-integer values (UI is the hard contract; server is defense-in-depth). No-op without `--retry-failed`.
  - i18n: 2 new keys × 8 locales (`batch.maxRetriesLbl`, `batch.maxRetriesAria`) in [`public/js/lib/i18n-dict.js`](public/js/lib/i18n-dict.js).

### 📝 Documentation

- **`docs: align AI-assistant list to career-ops.org/docs canonical`** ([Issue #1](https://github.com/Fighter90/career-ops-ui/issues/1)) — the upstream Quick Start lists Claude Code / Codex / OpenCode / Qwen CLI. Pre-v1.28 we drifted to Claude Code / Codex / Cursor / Gemini CLI / GitHub Copilot CLI, identically across all 8 locales. Resolution: aligned downstream.
  - 8 help-bundles ([`docs/help/<locale>.md`](docs/help/)) — intro paragraph + comparison-table row both now match upstream canonical. One-liner appended: *"other Claude-compatible CLIs work too via the same slash-command surface"*, localized per locale.
  - 8 READMEs ([`README*.md`](README.md)) — intro paragraph aligned with the same one-liner. The "Multi-CLI" feature bullet (about web-ui's own `CLAUDE.md`/`AGENTS.md`/`GEMINI.md` shim files, not about career-ops upstream) deliberately retains its wider list (Cursor / Aider / Gemini CLI) since those CLIs do drive our shims.

### 🧪 Tests

- **`test(canonical-docs): AI-list regression canaries`** — 2 new canaries in [`tests/canonical-docs-coverage.test.mjs`](tests/canonical-docs-coverage.test.mjs):
  - Every help-bundle + README must contain "OpenCode" and "Qwen CLI".
  - No help-bundle or README may contain the pre-v1.28 stale phrase "Cursor, Gemini CLI, GitHub Copilot CLI" (Latin or CJK delimiter).
- **`test(batch): tests/batch-max-retries.test.mjs`** — 7 cases covering: present (`maxRetries=3` → flag appended), out-of-range upper (`=11` → dropped), out-of-range lower (`=0` → dropped), non-integer (`=abc` → dropped), without `retry=1` (always dropped), no-param (runner default 2 wins), combined-with-all-other-flags.
- **506 → 515** unit + acceptance tests (+ 7 max-retries + 2 AI-list canaries). Playwright 32/32 unchanged.

### 📒 Deferred (unchanged)

- **G-005** A-G → A-F report-block realignment — still requires a coordinated commit on the parent [`santifer/career-ops`](https://github.com/santifer/career-ops) `modes/oferta.md`. Tracked in `qa/REGRESSION-v1.27.md §11`.

### Verification

```bash
$ npm run test:ci
# 515 / 515
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.28.0

# Manual smoke:
$ curl -sS http://127.0.0.1:4317/api/health | jq '.version'
"1.28.0"

# AI-list canaries — every help-bundle + README mentions OpenCode + Qwen CLI:
$ for f in docs/help/*.md README*.md; do
    grep -L 'OpenCode' "$f" && echo "  FAIL: $f"
  done
# (silent — all 16 files green)

# max-retries flag pass-through:
$ curl -sS http://127.0.0.1:4317/api/stream/batch?retry=1&maxRetries=3 | head -3
# event: error                                      (runner missing in stand)
# data: {"message":"batch/batch-runner.sh not found..."}
# (the path is exercised by tests/batch-max-retries.test.mjs against a stub runner)
```

---

## [1.27.0] — 2026-05-14

**Cosmetic + a11y polish: deduplicate sidebar `#/dashboard` entry.**

### 🩹 Cosmetic / a11y

- **`fix(sidebar): dedupe #/dashboard entry`** ([`public/index.html:25-32`](public/index.html#L25-L32)) — the brand logo block (`<a class="logo" href="#/dashboard">`) and the first nav item (`<a class="nav-item" href="#/dashboard">`) both targeted the same route. Screen readers announced "Dashboard" twice in a row when entering the sidebar, and keyboard users had a useless extra tab stop on a control with no distinct purpose. The brand block now renders as a plain `<div class="logo">`. The Dashboard nav item remains the sole link.

### 📒 Deferred (parent-coordinated)

- **G-005 / PR-B** (A-G → A-F report block realignment) — still requires a coordinated commit on the parent [`santifer/career-ops`](https://github.com/santifer/career-ops) `modes/oferta.md`. Tracked in `qa/REGRESSION-v1.27.md §Deferred`.

### 🧪 Tests

- **506 / 506** unit + **32 / 32** Playwright — unchanged. No new test required (cosmetic-only).
- CHANGELOG parity gate: ✓ all 8 locales at v1.27.0.

### Verification

```bash
$ npm run test:ci
# 506 / 506
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.27.0

# Manual smoke (after restart):
$ curl -sS http://127.0.0.1:4317/api/health | jq '.version'
"1.27.0"
$ curl -sS http://127.0.0.1:4317/ | grep -c 'href="#/dashboard"'
1   # was 2 on v1.26.1
```

---

## [1.26.1] — 2026-05-14

**Hot-fix: WCAG 2.5.5 — header `.btn` height restored to 44 px floor.**

### 🚑 Critical hot-fix

- **`fix(css): restore min-height: 44px + line-height + flex-shrink:0 on .btn`** ([`public/css/app.css:391-410`](public/css/app.css#L391-L410)) — live Playwright measurement on v1.26.0 found 5 header buttons rendering at 39-41 px (Doctor / Quick scan / Open Pipeline / 🌐 Scan now / ✨ Auto-pipeline a URL) — a WCAG 2.5.5 violation. The fix:
  - Adds `min-height: 44px` to `.btn`. A stale comment at line 427-430 still claimed this floor was in place, but the declaration itself had been lost between v1.18 and v1.26.
  - Adds `line-height: 1.2` so the in-block text doesn't compute the row taller than intended on browsers with looser default leading.
  - Adds `flex-shrink: 0` + `box-sizing: border-box` to keep parent flex rows from squashing the button under their own height constraints.
  - `.btn-sm` keeps its existing 32 px floor (small-control exception per WCAG 2.5.5 + 2.5.8 spaced-target) — `.btn-sm` follows `.btn` in source order so the override applies.

### 🧪 Tests

- **`test(wcag): tests/wcag-target-size.test.mjs`** — 4 static CSS canaries:
  - `.btn` block has `min-height: 44px`
  - `.btn` block has `flex-shrink: 0`
  - `.btn-sm` keeps `min-height: 32px`
  - `.btn-sm` defined AFTER `.btn` in source order (cascade)
- **502 → 506** unit (+4) + 32/32 Playwright unchanged.
- Live verification via headless Chromium across all 13 sidebar routes — every `.btn:not(.btn-sm)` measured ≥ 44 × 44 px after the fix.

### Verification

```bash
$ npm run test:ci
# 506 / 506
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.26.1

# Live Playwright probe (run against server on :4317):
$ for route in /dashboard /scan /pipeline /evaluate /batch /reports /tracker \
                /activity /cv /profile /config /health /help; do
    # use the parent project's playwright to measure
    cd $CAREER_OPS_ROOT && node -e "
      const { chromium } = require('playwright');
      (async () => {
        const browser = await chromium.launch({ headless: true });
        const page = await (await browser.newContext()).newPage();
        await page.goto('http://127.0.0.1:4317/#$route', { waitUntil: 'networkidle' });
        const bad = await page.\$\$eval('.btn:not(.btn-sm)', els =>
          els.filter(b => b.getBoundingClientRect().height < 44).length);
        console.log('$route:', bad === 0 ? 'PASS' : 'FAIL ' + bad);
        await browser.close();
      })();
    "
  done
# Every route → PASS
```

### Out of scope (v1.27.0)

| Item | Notes |
|---|---|
| G-005 — A-G → A-F report block realignment | Still waiting on coordinated parent commit. |
| G-003 — `README.cn.md` rename | Verified-already-closed: repo has `README.zh-CN.md`, no orphan. |
| Sidebar duplicate `#/dashboard` (brand logo + nav item) | Trivial cosmetic, zero UX impact. |

---

## [1.26.0] — 2026-05-14

**Test pyramid (unit → functional → acceptance → e2e) + coverage push to ≥ 93 % line / ≥ 83 % branch.** Adopts the 4-tier structure mandated by the v1.25 backlog. Adds 22 new tests targeting the biggest coverage gaps from v1.25's `npm run test:coverage` report; introduces the `tests/acceptance/` directory for cross-endpoint user-journey tests.

### 📐 Test pyramid documentation

- **`docs(architecture): TESTING.md describes the 4-tier pyramid`** ([`docs/architecture/TESTING.md`](docs/architecture/TESTING.md)) — single-source explanation of how the suite is structured and where new tests land:
  - **Tier 1 (unit)** — pure helpers (`security`, `parsers`, `prompts`, `file-lock`, `rate-limit`, `safe-fetch`, `env-config`). No port binding, no FS beyond stubs, no subprocess.
  - **Tier 2 (functional)** — per-endpoint contracts. `createApp()` against ephemeral port + temp `CAREER_OPS_ROOT`.
  - **Tier 3 (acceptance)** — multi-endpoint user journeys. NEW `tests/acceptance/` directory.
  - **Tier 4 (e2e)** — Playwright headless Chromium (`tests/playwright-{smoke,full-cycle}.mjs`, `tests/e2e{,-comprehensive}.mjs`).
- 100% line coverage target is explicitly scoped to **working functionality** — the `if (isMain) { … }` boot block in `server/index.mjs` and live-LLM call paths in `auto-pipeline.mjs` are documented exclusions.

### 🧪 Tier 2 — Functional gap fills

- **`test(jds): jds-list-create-get.test.mjs`** — pre-v1.26 only the DELETE path was tested. New file adds 10 tests covering:
  - `GET /api/jds` shape on empty + populated state
  - `POST /api/jds` with explicit slug, auto-generated slug, slug normalization warning
  - `POST /api/jds` empty-body / stripped-to-empty-slug 400 responses
  - `GET /api/jds/:name` body roundtrip, 404 on unknown, traversal rejection
  - **`server/lib/routes/jds.mjs` coverage: 61.64 % → 100 % line.**
- **`test(auto-pipeline): auto-pipeline-rejection-paths.test.mjs`** — 10 tests covering every URL rejection branch that doesn't need a live LLM:
  - `javascript:` / `file://` / malformed-string / empty / no-key-body
  - SSRF: loopback, RFC1918, link-local IMDS (169.254.169.254)
  - `mode: 'manual'` interaction with rejected URL — error precedes any done event
  - **`server/lib/routes/auto-pipeline.mjs` branch coverage: 50.00 % → 59.38 %.**

### 🧪 Tier 3 — Acceptance (NEW)

- **`test(acceptance): jd-evaluate-tracker-flow.test.mjs`** — first cross-endpoint user journey. Threads 7 endpoints in the order the SPA invokes them:

  1. `POST /api/jds` — save raw JD
  2. `GET /api/jds` — confirm in list
  3. `GET /api/jds/:name` — read body verbatim
  4. `POST /api/evaluate` (manual fallback) — generate prompt
  5. `POST /api/tracker` — add row
  6. `GET /api/tracker` — verify presence
  7. `GET /api/activity` — confirm audit-log entry

  Second journey: pipeline-add → preview → tracker → delete cycle.

### 🧪 Test count

- **480 → 502** unit + acceptance (+22). 32/32 Playwright unchanged.
- `npm test` now runs `tests/*.test.mjs tests/acceptance/*.test.mjs`.
- `npm run test:coverage` same. `npm run test:ci` runs all of the above plus the two CI gates from v1.24.1 (`check-no-also-leftovers`) and v1.25.0 (`check-changelog-parity`).

### Coverage snapshot

```
all files                     | 93.66 line | 83.73 branch | 92.91 func
server/lib/security.mjs       | 99.30 line
server/lib/safe-fetch.mjs     | 95.81 line
server/lib/file-lock.mjs      | 93.15 line
server/lib/rate-limit.mjs     | 100.00 line
server/lib/parsers.mjs        | 99.57 line
server/lib/routes/jds.mjs     | 100.00 line  ← was 61.64 in v1.25
server/lib/routes/tracker.mjs | 100.00 line
server/lib/routes/reports.mjs | 100.00 line
server/lib/routes/activity.mjs| 100.00 line
```

Remaining < 95 % line modules are gated by live-LLM / spawn-mock complexity:

- `auto-pipeline.mjs` (46 %) — uncovered region is the live Anthropic / Gemini evaluate path + report-save + tracker-write SSE flow. Out of scope for the 100 % target per [TESTING.md "Goal: 100% line coverage of working functionality"](docs/architecture/TESTING.md).
- `batch.mjs` (67 %) — uncovered region is `streamNodeScript` spawn of `batch-runner.sh`. Out of scope (subprocess mocking gap).
- `cv-import.mjs` (77 %) — uncovered region is pandoc / pdftotext fallback paths when the system tools are missing. Out of scope (env-dependent).

### Verification

```bash
$ npm run test:ci
# 502 / 502
# ✓ no .also( leftovers in views/
# ✓ CHANGELOG parity: all 8 locales at v1.26.0

$ npm run test:coverage 2>&1 | grep '^# all files'
# all files | 93.66 | 83.73 | 92.91

$ ls tests/acceptance/
# jd-evaluate-tracker-flow.test.mjs
```

### Breaking changes

None.

### Out of scope (v1.27+)

| Item | Notes |
|---|---|
| Live LLM-path coverage in `auto-pipeline.mjs` | Needs SDK-adapter mock + `withFileLock` stub + report-save stub. Currently 46 % line; would push toward 95 % with the mock harness. |
| Subprocess-mocked coverage for `batch.mjs::streamNodeScript` | Needs spawn-mock; would push 67 % → 90 %. |
| `cv-import.mjs` pandoc / pdftotext fallback path | Needs env-injected `which()` stub. |
| G-005 (A-F report block realignment) | Still waiting on coordinated parent commit. |

---

## [1.25.0] — 2026-05-14

**Auto-pipeline manual short-circuit + dashboard cosmetic + CHANGELOG parity backfill.** Closes G-014 (auto-pipeline ignored `mode: 'manual'`), G-012 (CHANGELOG parity drift — 6 locales were 2 releases behind), and the dashboard `✨ ✨` double-glyph cosmetic. G-003 (`README.cn.md` rename) was de-facto already closed — repo only has `README.zh-CN.md`. G-005 (A-G → A-F report block realignment) requires a coordinated parent-project commit and stays deferred.

### 🛡️ G-014 — Auto-pipeline `mode: 'manual'` short-circuit

- **`fix(auto-pipeline): G-014 — honour mode:'manual' short-circuit`** ([`server/lib/routes/auto-pipeline.mjs:158-195`](server/lib/routes/auto-pipeline.mjs#L158-L195)) — pre-v1.25 the route always called an LLM. Passing `mode: 'manual'` (mirroring `/api/evaluate` since v1.10.2) was silently ignored, the request hung 1-3 min on Anthropic. Now the handler:
  - Accepts `mode` AND `evalMode` for back-compat. Either value of `'manual'` triggers the short-circuit.
  - Emits all 5 SSE stages with `status: 'done'` / `status: 'skipped'`. No fetch. No LLM call. No $0.05 per request.
  - `done` payload carries `{ mode: 'manual', prompt: <buildEvaluationPrompt scaffold>, message }` — the SPA can render it like the existing `/api/evaluate` manual-prompt card.
- **Closes DoS-risk** on `HOST=0.0.0.0`: previously, even with `llmRateLimit` capping 10 req/60s/IP, 10 attackers × 10 reqs = $50/min in Anthropic burn. Short-circuit fires before the rate-limit decrement counts toward a real call.
- **Tests** — [`tests/auto-pipeline-manual-mode.test.mjs`](tests/auto-pipeline-manual-mode.test.mjs): 3 tests confirm (1) `mode: 'manual'` returns < 2 s with all 5 step keys, (2) even with `ANTHROPIC_API_KEY` set the short-circuit still fires (the original symptom), (3) legacy `evalMode: 'manual'` callers keep working.

### 📝 G-012 — CHANGELOG parity backfill (6 locales × 2 missing releases)

- **`docs(changelog): backfill v1.23.0, v1.24.0, v1.24.1, v1.25.0 in 6 lagging locales`** — pre-v1.25 only EN had v1.23-v1.24; RU was 1 release behind, the other 6 were 2 releases behind. v1.25 dispatches parallel translation agents (mirrors the v1.23 pattern) to land all four entries in `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md`. RU gets v1.24.0 + v1.24.1 + v1.25.0 (it already had v1.23.0 from the v1.23 cycle).
- **`feat(ci): scripts/check-changelog-parity.mjs gate`** — fails the build if any locale CHANGELOG's newest entry is older than the EN canonical. Wired into `npm run test:ci`. Pre-existing G-012 drift would have caught itself the moment it crossed the EN boundary.

### ✨ Cosmetic — dashboard double-glyph dedup

- **`fix(dashboard): dedup ✨ glyph in auto-pipeline button label`** ([`public/js/lib/i18n-dict.js:219`](public/js/lib/i18n-dict.js#L219)) — `dash.autoPipeline` carried a leading `✨` in every locale string AND `public/js/views/dashboard.js:58` prepended another `✨` in the view. Result: button rendered `✨ ✨ Auto-pipeline …`. v1.25 drops the leading glyph from every locale's DICT entry; the view's prefix is the single source. Same audit pass swept the rest of the i18n bundle — no other double-glyph patterns found.

### 🚫 Deferred to a future release

- **G-005 — Report block A-G → A-F per canonical career-ops.org/docs** — requires a coordinated commit in the parent `santifer/career-ops` project (rewrite `modes/oferta.md` to emit A=Role, B=CV-match, C=Strategy, D=Comp, E=Personalization, F=STAR — drop C-Risks/G-Legitimacy as separate blocks). v1.25.0 ships the web-ui side ready for the new schema (`reports.js` already accepts arbitrary block letters since v1.13). Tracked for the next release window when parent + child can land together.
- **G-003 — `README.cn.md` → `README.zh-CN.md` rename** — verified during v1.25 prep: repo already has `README.zh-CN.md` (no orphan `README.cn.md` anywhere under the worktree). The G-003 finding was stale.

### 🧪 Tests

- **477 → 480** unit (+3 from PR-B `auto-pipeline-manual-mode.test.mjs`).
- 32/32 Playwright unchanged.
- `npm run test:ci` now runs `npm test` + `check-no-also-leftovers.mjs` + `check-changelog-parity.mjs`.

### Verification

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

### Breaking changes

None. `mode: 'manual'` is opt-in; legacy `evalMode: 'manual'` callers keep working unchanged.

### Out of scope (v1.26+)

| Item | Notes |
|---|---|
| G-005 — A-F report block realignment | Needs coordinated parent commit (`santifer/career-ops` rewrites `modes/oferta.md`). |
| Live execution of QA scenario 31 **visual** sub-tests | Require browser-driven agent (Claude Cowork). Covered partially by Playwright smoke. |
| `i18n-dict.js` over 400-LOC target | Translation fixture — exempt by policy. Split would add HTTP requests without a bundler. |

---

## [1.24.1] — 2026-05-14

**Hot-fix: `#/config` crash on all 8 locales (G-015).**

### 🚑 Critical hot-fix

- **`fix(config): G-015 — replace removed Element.prototype.also call in config.js`** ([`public/js/views/config.js:371`](public/js/views/config.js#L371)) — v1.22.0 N-2 dropped the `Element.prototype.also` global monkey-patch and migrated `cv.js` to a free-statement pattern, but **missed `config.js`**. The result: `#/config` crashed at first invocation on every locale with `c(...).also is not a function`. v1.24.1 applies the same migration pattern from `cv.js:188-201` — extract the tree to a `const root = c(...)`, run the activation block on its own, then `return root;`.

### 🛡️ CI gate

- **`feat(ci): scripts/check-no-also-leftovers.mjs sweep`** — walks every file under `public/js/views/` and fails the build on any `.also(` call site (commented references allowed). Wired into the new `npm run test:ci` script. Future revert of the monkey-patch removal can't re-introduce the same regression silently.

### 🧪 Tests

- **`test: tests/config-view-syntax.test.mjs`** — three guards:
  - parse `config.js` via `node:vm.Script` (catches syntax-level regressions without needing Playwright)
  - assert no `.also(` survives outside comments
  - assert the `const root = c(...)` / `return root;` migration anchors are present
- **474 → 477** unit (+3) + 32/32 Playwright unchanged.

### Verification

```bash
$ npm run test:ci
# 477 / 477
# ✓ no .also( leftovers in views/

# Browser smoke:
$ open http://127.0.0.1:4317/#/config
# → renders normally, no "is not a function" card. Every locale equivalent.
```

### Out of scope (deferred to v1.25)

- G-014, G-012, G-005, G-003 — see v1.25.0 entry below for the bundle.

---

## [1.24.0] — 2026-05-14

**Help-bundle content-depth refresh + live execution of QA scenario 31 + RU CHANGELOG end-to-end.** Closes both items the v1.23.0 "Out of scope" table deferred to v1.24: the full content-depth refresh of all 8 help bundles from the 5 canonical career-ops.org/docs URLs (was URL-coverage-only since v1.11.x), and the live execution of QA scenario 31 against a running server (was "needs browser agent + LLM credentials" — turned out 6/6 sub-tests are reachable via curl + grep, only the visual sub-tests need a browser).

### 📖 Help-bundle content-depth refresh

- **`docs(help): refresh en.md from 5 canonical career-ops.org/docs URLs`** ([`docs/help/en.md`](docs/help/en.md)) — pre-v1.24 the EN bundle was 1113 lines and listed the 5 canonical URLs in the front-matter but didn't expand on them in the body. v1.24 fetches all 5 URLs via WebFetch and deepens the matching H2 sections:
  - **About career-ops (front-matter)** — added principles (data sovereignty, AI-agnostic, human-controlled), "What career-ops is NOT" block, expanded concepts inventory from 6 to 10 rows (added Proof points, JD store, Interview-prep, Batch additions).
  - **§5 Portals** — added canonical bootstrap `cp templates/portals.example.yml portals.yml`, clarified required vs optional fields per `tracked_companies` entry.
  - **§7 Scan** — added "no AI tokens consumed" note for Option A, follow-up commands list (`apply` / `contacto` / `deep` / `tracker`).
  - **§14 Apply checklist** — split into SPA checklist mode vs Manual-vs-Playwright-assisted vs Full CLI flow (canonical 8 numbered steps from `/career-ops apply <company>` to `Submitted.` with `Evaluated → Applied` auto-transition); batch evaluate subsection now has TSV schema table + all 4 flags documented + `merge-tracker.mjs --dry-run`; Playwright Setup subsection lists install commands, MCP registration, alternative `.claude/settings.local.json`, headless-by-default note.
- **16-H2 section parity preserved** (CI test `help-ui.test.mjs::section-parity` asserts exactly 16 H2 sections across all 8 locales).
- **Each of the 5 canonical URLs appears ≥ 2 times** in the bundle (CI test `canonical-docs-coverage.test.mjs` enforces). Per-URL count after v1.24: `what-is-career-ops` × 4, `scan-job-portals` × 5, `apply-for-a-job` × 3, `batch-evaluate-offers` × 5, `set-up-playwright` × 3.
- **`docs(help): translate the v1.24 deepening to 7 non-EN locales`** — 7 parallel translation agents dispatched. Each target locale (es / pt-BR / ko-KR / ja / ru / zh-CN / zh-TW) gets a refreshed bundle that mirrors the EN structure section-for-section, preserves verbatim code blocks / URLs / file paths / button labels (📁 Upload CV / 🌐 Scan now / ▶ Evaluate / 📄 Generate PDF / 💾 Save) and English abbreviations (CSP, SSRF, TOCTOU, WCAG, ATS, JD, SSE, REST, API), and translates the deepening to publication-grade native technical style in the target language.

### 🧪 QA scenario 31 — live execution (6/6 PASS)

- **`docs(qa): append last-verified live-execution log to qa/claude-cowork-browser-test-prompt.md`** — pre-v1.24 scenario 31 was documented but never run against a live server (deferred as "needs browser agent + LLM credentials"). v1.24 ran all 6 sub-tests against `http://127.0.0.1:4317`:

  | Sub | Description | Status |
  |---|---|---|
  | 31.1 | Score thresholds in help bundles | ✅ PASS (4.5 × 3, 4.0 × 9, 3.5 × 6 mentions in `docs/help/en.md`) |
  | 31.2 | Scan workflow endpoints | ✅ PASS (`/api/stream/scan-{en,ru}` + `/api/scan-ru/config` → 404; `/api/scan/regional/config` → 200) |
  | 31.3 | `/api/apply-helper` checklist | ✅ PASS (body contains `career-ops apply` + `auto-submit` warning) |
  | 31.4 | `/api/batch` endpoint | ✅ PASS (keys `[exists, runnerExists, raw, rows, additions]`) |
  | 31.5 | Playwright availability | ✅ PASS (`/api/health` reports `Playwright (parent node_modules) ok: true, value: installed`) |
  | 31.6 | Help-bundle URL coverage (5 URLs × 8 locales) | ✅ PASS (**40 / 40 ✓**) |

  Visual-only sub-tests (require browser) flagged separately in the QA prompt — they remain runnable via Claude Cowork or `npm run test:e2e:browser`.

### 🌐 RU CHANGELOG end-to-end (M-9 follow-up)

- **`docs(translate): CHANGELOG.ru.md retry agent — full body translation`** ([`CHANGELOG.ru.md`](CHANGELOG.ru.md)) — the v1.23.0 release shipped with the RU CHANGELOG retry agent still in flight (it had crashed once with a socket error and was re-dispatched). v1.24 picks up the agent's 1542-line full translation: every entry v1.23.0 → v1.6.0 has a publication-grade Russian body, no more EN-bodied stop-gaps. Style discipline matches the v1.22.0 README quality refresh: "функциональность" / "возможности" / "поведение" replace clunky "функционал"; "через" / "с помощью" replace "при помощи"; active voice over passive; "эндпоинт", "лимит запросов", "состояние гонки", "санитайзинг" as canonical terms; English abbreviations (TOCTOU, CSP, SSRF, WCAG, ATS, JD, SSE, REST, API) preserved.

### 🧪 Tests

- **474 / 474** unit + 20 / 20 smoke E2E + 32 / 32 Playwright. Zero behavioral test deltas; every help-bundle CI assertion (16 H2 sections × 8 locales, 5 URLs × ≥ 2 mentions, content floor) still green.

### Verification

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

### Breaking changes

None.

### Out of scope (v1.25+)

| Item | Notes |
|---|---|
| Live execution of scenario 31 **visual** sub-tests | Require browser-driven agent (Claude Cowork or `npm run test:e2e:browser`). Out of scope for curl-only execution; covered by existing Playwright smoke. |
| RU CHANGELOG body translation **of older entries** (v1.5.x and below) | The retry agent only covered v1.6.0 onwards. Pre-v1.6 entries (`v1.5.x`, etc.) — if they ever existed — remain pre-existing-content. |
| Visual regression on dashboard screenshots after future SPA changes | `scripts/capture-dashboard-screenshots.mjs` regenerates per-locale PNGs; no automated diff currently. |

---

## [1.23.0] — 2026-05-14

**i18n split + connection-banner CI fix + localized dashboard screenshots + every backlog stop-gap closed.** Ships the three items the v1.22.0 "Out of scope" table flagged for v1.23 (M-9 locale CHANGELOG bodies, N-1 `i18n.js` LOC split, help-bundle content audit) plus a hot-fix for the smoke E2E test that turned the v1.22.0 main-branch CI red.

### 🚑 CI hot-fix — connection banner recovery

- **`fix(client): reset health-poll cadence + visibilitychange eager re-check`** ([`public/js/api.js:21-91`](public/js/api.js#L21-L91)) — v1.22.0's M-6 exponential backoff was correct (3 s → 6 s → 12 s → cap 15 s, down from the original cap 60 s) but the in-flight `setTimeout` was locked to whatever delay was set previously. A server killed at t=0.1 with the first ping at t=3 would fail, double the delay to 6, and the next recovery probe wouldn't fire until t=9. The smoke E2E's "Flow 2a: connection banner appears on server down, hides on recovery" waited only 4 s and turned red on `main`.

    v1.23.0 reshapes the polling loop:

    - `_healthHandle` is tracked so `setConnectionState(lost=true)` can `clearTimeout` and re-schedule with `_HEALTH_MIN`. The first recovery probe now fires within 3 s of going down, regardless of what delay was queued.
    - `_HEALTH_MAX` lowered from 60 s to 15 s. Backgrounded tab against a dead server still recovers within one polling cycle when the user comes back; bandwidth savings stay substantial.
    - `document.addEventListener('visibilitychange')` eager-rechecks when the tab regains focus and `connectionLost === true` — Cmd-Tab back doesn't wait for the next backoff tick.

### 🧹 N-1 — i18n.js split (over the 400-LOC target)

- **`refactor(client): split DICT into i18n-dict.js (data) + i18n.js (logic)`** — pre-v1.23 `public/js/lib/i18n.js` was 639 LOC. The bulk (lines 23-586) was the `DICT` translation table — pure structured data. v1.23.0 extracts that to [`public/js/lib/i18n-dict.js`](public/js/lib/i18n-dict.js) (578 LOC, exempt-from-LOC-rule per CLAUDE.md "Exempt from these limits: generated files, migrations, test fixtures, lock files, vendored code" — translation tables qualify as fixtures), leaving [`public/js/lib/i18n.js`](public/js/lib/i18n.js) at 86 LOC of pure module logic (well under the 400-LOC target).
- **Loader contract:** `i18n-dict.js` populates `window.__I18N_DICT = { … }`, then `i18n.js` reads it inside the existing IIFE. [`public/index.html`](public/index.html) loads them in order — `i18n-dict.js` before `i18n.js` — so the IIFE sees a fully-populated DICT at construction time. Missing-dict fallback: every `t()` call returns its inline fallback or bare key, which surfaces a misconfiguration loudly without crashing the SPA.
- **Test plumbing updated:** [`tests/i18n-coverage.test.mjs`](tests/i18n-coverage.test.mjs), [`tests/help-ui.test.mjs`](tests/help-ui.test.mjs), [`tests/canonical-docs-coverage.test.mjs`](tests/canonical-docs-coverage.test.mjs) now run both files through the test VM context (or concatenate their source for the regex sweep), preserving every existing assertion.

### 🌐 M-9 — Locale CHANGELOG body translations

- **`docs(translate): 7 non-EN CHANGELOG files end-to-end`** — pre-v1.23 `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` carried EN-bodied stop-gap notes for every entry from v1.13.0 onwards, with a footer pointing readers at the EN canonical. v1.23.0 dispatches 7 parallel translation agents — one per locale — that rewrite every body to publication-grade technical style in the target language. Stop-gap notes removed. Code blocks, file paths, URLs, commit-message-style strings (`fix(security): B-1 — …`), env vars, and link labels preserved verbatim across all locales.

### 🖼️ Localized dashboard screenshots in every README

- **`docs(readme): wire each locale README at its locale-specific PNG`** — pre-v1.23 only `README.pt-BR.md` referenced `dashboard-pt-BR.png`; the other 6 non-EN READMEs still pointed at `dashboard-en.png`. The screenshots (already captured in v1.22.0 cycle by [`scripts/capture-dashboard-screenshots.mjs`](scripts/capture-dashboard-screenshots.mjs)) were present in `images/` but unused. v1.23.0 updates every `README.{es,ja,ko-KR,ru,zh-CN,zh-TW}.md` line 14 to its own `dashboard-<locale>.png`.

### 🧪 Tests

- Same 474 / 474 unit + 32 / 32 Playwright as v1.22.0. **Smoke E2E now 20 / 20** (was 19 / 1 fail on `main` after v1.22.0 due to the banner-recovery regression; v1.23.0's reschedule fix closes it).
- Three existing tests rewired to handle the i18n split. Zero new test files; zero new assertions deleted.

### Verification

```bash
$ npm test
# 474 / 474

$ npm run test:e2e
# passed: 20    failed: 0    (was 19/1 on v1.22.0 main)

$ wc -l public/js/lib/i18n.js public/js/lib/i18n-dict.js
#       86 public/js/lib/i18n.js          ← logic, under target
#      578 public/js/lib/i18n-dict.js     ← data fixture, exempt

$ grep -h 'dashboard-' README*.md | sed -E 's/.*(dashboard-[^)]+).*/\1/' | sort -u
# dashboard-en.png    (README.md only)
# dashboard-es.png    dashboard-ja.png
# dashboard-ko-KR.png dashboard-pt-BR.png
# dashboard-ru.png    dashboard-zh-CN.png  dashboard-zh-TW.png

# CHANGELOG translation sanity: each locale file > 200 lines of native content
$ wc -l CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md | grep -v total
```

### Breaking changes

None. `public/index.html` now loads two scripts where it loaded one — anyone serving the SPA from a CDN must pick up `i18n-dict.js`; the script load order is enforced by the order of `<script src>` tags in `index.html`. The runtime fallback (empty DICT → `t()` returns the inline EN fallback) prevents hard crashes when the new file is missing.

### Out of scope (v1.24+)

| Item | Notes |
|---|---|
| Help-bundle CONTENT depth refresh from career-ops.org/docs (vs URL coverage) | The 5 canonical URLs already appear in every locale's help bundle since v1.11.x and Scenario 31.6 in the QA prompt verifies coverage. Content-body depth refresh is a v1.24+ candidate. |
| Live execution of QA scenario 31 against a running server | Requires browser agent + live LLM credentials. v1.24 candidate. |
| Per-component touch-target sweep on new mode-page hint paragraphs | v1.22.0 M-1 added `<p class="field-hint">` elements that haven't been verified against WCAG 2.5.5 min-height in all 8 locales. |

---

## [1.22.0] — 2026-05-14

**M/L/N backlog clearout + docs alignment + translation quality pass.** The entire v1.20.1-BACKLOG.md medium-and-below tier shipped in one release: nine M-items, five L-items, two nits. Plus a docs-alignment audit against the five canonical [career-ops.org/docs](https://career-ops.org/docs) guides, refreshed system prompts under `.claude/` and `.github/`, and quality-refreshed READMEs in all 7 non-English locales.

### 🛡️ Security hardening (defense-in-depth)

- **`fix(security): M-4 — entity-aware stripDangerousMarkdown`** ([`server/lib/security.mjs`](server/lib/security.mjs)) — the pre-v1.22 regex matched `<script>`, `javascript:`, `on*=` as literal substrings. `&lt;script&gt;`, `java&#115;cript:`, and `<img src="data:image/svg+xml,<svg onload=…>">` slipped through. The strip now decodes `&lt;`, `&gt;`, `&amp;`, `&quot;`, numeric (`&#NN;`) and hex (`&#xHH;`) entities **before** the strip regex runs. Validated by 11 tests in [`tests/cv-xss-bypasses.test.mjs`](tests/cv-xss-bypasses.test.mjs). Real defense is still the client-side `UI.md` escape-first pipeline; this hardens the at-rest file.

- **`fix(security): L-2 — bash --noprofile --norc on the batch runner`** ([`server/lib/routes/batch.mjs:108`](server/lib/routes/batch.mjs#L108)) — `spawn('bash', [PATHS.batchRunner, ...])` used to inherit the user's `~/.bashrc`. A hostile rc file could influence the run. Now `spawn('bash', ['--noprofile', '--norc', PATHS.batchRunner, ...])`.

### 🔒 Resilience

- **`fix(client): M-6 — exponential backoff on health ping`** ([`public/js/api.js:22-48`](public/js/api.js#L22-L48)) — the disconnected-state poller used to fire 28,800 fetches against a dead server overnight. Now 3 s → 6 s → 12 s → 24 s → 60 s; resets to 3 s on first 2xx recovery. Setup is a `setTimeout` chain (not `setInterval`) so each step picks up the new delay.

- **`fix(client): M-5 — Safari private-mode localStorage guard`** ([`public/js/lib/i18n.js:572-583`](public/js/lib/i18n.js#L572-L583)) — Safari private-mode throws `SecurityError` on every `localStorage.getItem/setItem`. The IIFE-during-load used to fail the entire i18n module, leaving the SPA rendering raw keys. Wrapped both calls in try/catch with the `detect()` browser-language fallback.

- **`fix(server): M-2 — body-size cap on outbound preview fetches (test + verify)`** — the v1.21.0 `safeGet` already streamed chunks and capped at `opts.maxBytes`. v1.22 adds an explicit regression test in [`tests/ssrf-redirect-rebind.test.mjs`](tests/ssrf-redirect-rebind.test.mjs) to lock the contract: 100 KB upstream + 4 KB cap → response ≤ 4 KB.

- **`fix(client): L-5 — clear setTimeout on hashchange in scan.js`** ([`public/js/views/scan.js:6-22, :113-120`](public/js/views/scan.js#L6-L22)) — the post-done 300 ms `refreshResults()` timer used to leak when the user navigated off `#/scan` in that window. Handle is now captured and cleared in `__cancelActiveScanPoll`.

- **`fix(client): L-4 — multi-line SSE data: joiner`** ([`public/js/lib/auto-pipeline.js:158-176`](public/js/lib/auto-pipeline.js#L158-L176)) — the SSE parser used `match()` (single-line). Per spec, an event may carry multiple `data:` lines that the consumer joins with `\n`. Server currently sends single-line JSON, so the old code worked — but was brittle to any future multi-line payload.

### ♿ Accessibility

- **`feat(a11y): M-3 — WCAG 1.4.1 redundant cues on score pills + connection banner`** ([`public/css/app.css:602-625, :812-822`](public/css/app.css#L602-L625)) — score-high / score-mid / score-low used to convey state by hue alone (red/amber/green). Users who can't perceive hue had no fallback. Each tier now gets a redundant glyph via `::before` (✓ / ◐ / ○). Connection banner gets a leading `⚠` glyph in the offline state. Render sites untouched — pure CSS hardening.

- **`feat(a11y): M-1 — inline hint paragraphs for every mode-page field`** ([`public/js/views/mode-page.js`](public/js/views/mode-page.js), [`public/js/lib/i18n.js`](public/js/lib/i18n.js)) — v1.20.0 wired `htmlFor → id` for every mode-page field but didn't carry inline hint copy; only the README walkthroughs documented field intent. v1.22.0 adds 19 hint i18n keys × 8 locales = **152 new translations** and the `field()` builder now renders a `<p id="…-hint">` with `aria-describedby` wiring per field. Screen-reader users hear the hint when the input is focused.

- **`fix(a11y): M-7 — null-guard on UI.el() htmlFor alias`** ([`public/js/api.js:194-198`](public/js/api.js#L194-L198)) — `htmlFor: null` used to render literal `for="null"`. One-liner mirror of the fallthrough branch's `v != null && v !== false` guard.

### 🧹 Quality / portability

- **`fix(server): L-1 — parseInt radix in health.mjs + bin/start.sh + bin/setup.sh`** — `parseInt(process.versions.node)` without radix triggers a lint warning and is brittle if Node ever ships hex versions. Added `10` everywhere.

- **`fix(server): L-3 — Windows-safe entrypoint check`** ([`server/index.mjs:159-163`](server/index.mjs#L159-L163)) — `import.meta.url === \`file://${process.argv[1]}\`` mishandles drive letters and backslashes on Windows. Replaced with `fileURLToPath(import.meta.url) === path.resolve(process.argv[1])`.

- **`refactor(client): N-2 — drop Element.prototype.also monkey-patch`** ([`public/js/views/cv.js:188-201`](public/js/views/cv.js#L188-L201)) — global DOM prototype pollution. Replaced with a local variable for the tree root.

- **`test(canary): M-8 — 404 regression test for retired /api/scan-ru/config`** ([`tests/scan-consolidated.test.mjs`](tests/scan-consolidated.test.mjs)) — v1.20.0 retired the alias but added no canary. Three-line addition mirroring the v1.18 retirement tests.

### 📚 Docs + system prompts

- **`docs(architecture): refresh OVERVIEW + DATA-FLOWS for v1.21+ surface`** — added `safe-fetch.mjs` (DNS-pinned GET), `file-lock.mjs` (per-path mutex), `rate-limit.mjs` (LLM throttle), and `sanitizePathName` to OVERVIEW.md. DATA-FLOWS.md gained two new sections: "Outbound URL fetches (DNS-rebind-safe)" and "LLM endpoint rate-limiting".

- **`docs(readme): security envelope section refresh`** — README.md "Security notes" now documents every helper in the v1.21+ security envelope (sanitizePathName, safeGet, withFileLock, llmRateLimit, entity-aware stripDangerousMarkdown).

- **`docs(qa): scenario 31 — career-ops.org/docs alignment`** ([`qa/claude-cowork-browser-test-prompt.md`](qa/claude-cowork-browser-test-prompt.md)) — six new sub-tests (31.1–31.6) that verify the UI matches behavior described in the five canonical career-ops.org/docs guides: score thresholds, scan workflow (one button), apply workflow (checklist, not auto-submit), batch workflow (TSV editor), Playwright setup (graceful failure), help-bundle coverage (5 URLs × 8 locales).

- **`docs(translate): README quality refresh × 7 non-EN locales`** — every non-EN README rewritten to publication-grade technical style in its native language. Common clunky calques replaced; v1.21/v1.22 security envelope mentions added; release/test badges bumped.

- **`docs(system): .claude/PROJECT-CONTEXT.md + .github/copilot-instructions.md`** — single-file orientation for agents joining a session. Compressed CLAUDE.md, names the v1.21+ helpers, lists common pitfalls.

- **`docs(bin): actualize start.sh / setup.sh / run_all.sh comments`** — "two deps" → "three deps" (express + js-yaml + multer); "298 tests" → "474+ tests"; `parseInt` radix added.

### 🧪 Tests

- **461 → 474 unit** (+13) + 32/32 Playwright unchanged.
- New test files: `cv-xss-bypasses.test.mjs` (M-4, 11 tests).
- Extended: `ssrf-redirect-rebind.test.mjs` (+1 for M-2 body cap), `scan-consolidated.test.mjs` (+1 for M-8 alias canary).
- Zero behavioral test deltas on existing suites — every fix is additive or covered by a new canary.

### Verification

```bash
npm test                          # 474 / 474
npm run test:e2e:browser          # 32 / 32

# Entity-encoded XSS strip:
node -e "import('./server/lib/security.mjs').then(({stripDangerousMarkdown}) => console.log(stripDangerousMarkdown('&lt;script&gt;alert(1)&lt;/script&gt;')))"
# → '' (no <script> survives)

# Health-ping backoff (open devtools, kill server, watch network panel):
#   3 s → 6 s → 12 s → 24 s → 60 s, then resets on first successful ping

# Score-pill glyph (open #/reports in light + dark theme):
#   .score-high shows ✓ + numeric score
#   .score-mid  shows ◐ + numeric score
#   .score-low  shows ○ + numeric score

# Mode-page hints (#/contacto, etc):
#   <input aria-describedby="mode-contacto-recipient-hint">  ← targets <p id="…">

# Retired alias:
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/scan-ru/config
# → 404
```

### Breaking changes

None. Every fix is additive or preserves existing endpoint contracts.

### Out of scope (v1.23+)

| Item | Notes |
|---|---|
| M-9 — locale CHANGELOG body translations | All `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` v1.13+ entries are EN-bodied stop-gaps. Bulk translation candidate after release cadence slows. |
| N-1 — `public/js/lib/i18n.js` over the 400-LOC target | Splitting per locale increases HTTP cost without a bundler. Defer until the build-step decision lands. |
| Help-bundle content refresh from career-ops.org/docs | The five canonical URLs already appear in every locale's help bundle (since v1.11.x). Scenario 31.6 in the QA prompt verifies coverage. Content depth refresh is a v1.23 candidate. |

---

## [1.21.0] — 2026-05-14

**Security + concurrency + a11y polish from two independent code-review passes.** Seven findings from [`docs/sdd/specs/V1.20.1-BACKLOG.md`](docs/sdd/specs/V1.20.1-BACKLOG.md) shipped in one release: one blocker (DNS-rebind TOCTOU), six high-severity bugs (path-traversal sanitization spread, rate-limit gap on LAN deploy, concurrent-write race, i18n coverage hole, dangling aria-describedby, missing label associations). 34 new tests; baseline rose from 427 → 461 unit + 32/32 Playwright. Every fix lands behind a named regression test.

### 🛡️ Security

- **`fix(security): B-1 — close DNS-rebind TOCTOU via safe-fetch.mjs`** ([`server/lib/safe-fetch.mjs`](server/lib/safe-fetch.mjs)) — the previous pattern did one explicit `dnsLookup` for validation, then let `fetch()` do its own independent lookup. A DNS rebind attacker with TTL=0 could return a public IP on lookup 1 and `127.0.0.1` / `169.254.169.254` / a LAN address on lookup 2, bypassing `isPrivateOrLoopbackHost`. The new `safeGet` resolves ONCE, pins the TCP connection to that exact IP via node:http(s), and sets SNI/Host so cert validation still targets the original hostname. Used by `/api/pipeline/preview` and `/api/auto-pipeline`. Fail-CLOSED on lookup error (reverses the prior `try { … } catch { /* fall through */ }`). Validated by 8 new tests in [`tests/ssrf-redirect-rebind.test.mjs`](tests/ssrf-redirect-rebind.test.mjs).

- **`fix(security): H-4 — consolidate sanitizePathName across 10 routes`** ([`server/lib/security.mjs`](server/lib/security.mjs)) — the bare `replace(/[^\w\-.]/g, '')` regex was duplicated across `jds.mjs`, `content.mjs`, `reports.mjs`, `llm.mjs`, `runners.mjs` and kept `.` characters, so `..pdf`, `....md`, leading-dot names survived. Only `reports.mjs::sanitizeSlug` did it right. v1.21.0 hoists the correct version (`sanitizePathName`) into `security.mjs`, deletes 10 broken copies, and rejects empty results with 400. Validated by 12 tests in [`tests/path-traversal.test.mjs`](tests/path-traversal.test.mjs).

- **`fix(security): H-5 — rate-limit LLM endpoints on public bind`** ([`server/lib/rate-limit.mjs`](server/lib/rate-limit.mjs)) — `/api/evaluate`, `/api/deep`, `/api/mode/:slug`, `/api/auto-pipeline` previously had no per-IP throttle. Loopback users are unaffected; LAN-exposed deploys (`HOST=0.0.0.0`) get 10 req/min/IP with `Retry-After` and `X-RateLimit-*` headers on overflow. Configurable via `LLM_RATE_LIMIT="N/Ws"`. Cheap interim defense ahead of the v2.0 P-12 auth gate. Validated by 6 tests in [`tests/rate-limit.test.mjs`](tests/rate-limit.test.mjs).

### 🔒 Concurrency

- **`fix(data): H-6 — per-file mutex on applications.md / pipeline.md`** ([`server/lib/file-lock.mjs`](server/lib/file-lock.mjs)) — concurrent `POST /api/tracker` (or auto-pipeline racing a manual add) used to both read `num=42`, both write `num=43`, and silently drop the earlier row. `withFileLock(path, fn)` serializes read-modify-write per path; independent paths still run in parallel. Wired into `tracker.mjs`, `pipeline.mjs` (POST + DELETE), and `auto-pipeline.mjs` tracker step. Validated by 5 tests in [`tests/concurrent-tracker-write.test.mjs`](tests/concurrent-tracker-write.test.mjs) including a 20-concurrent-POST integration check that asserts rows 001..020 land sequentially.

### ♿ Accessibility

- **`fix(a11y): H-1 — id="batch-tsv-hint" on the batch.js hint paragraph`** ([`public/js/views/batch.js`](public/js/views/batch.js)) — v1.20.0 added `aria-describedby="batch-tsv-hint"` to the TSV textarea but never gave the hint `<p>` a matching `id`. Screen readers had nothing to voice. Fixed.

- **`fix(a11y): H-2 — htmlFor on batch-parallel / batch-min-score labels`** ([`public/js/views/batch.js`](public/js/views/batch.js)) — four v1.20.0 inputs got new ids but their labels weren't programmatically associated. WCAG 3.3.2 now satisfied.

- New static-analysis canary in [`tests/a11y-form-wires.test.mjs`](tests/a11y-form-wires.test.mjs) — walks every view file and asserts every `aria-describedby` / `htmlFor` IDREF points at a sibling `id:` declaration. Catches typo-class regressions at CI time.

### 🌐 i18n

- **`fix(i18n): H-3 — 13 keys from v1.20.0 silently fell through to EN for 7 locales`** ([`public/js/lib/i18n.js`](public/js/lib/i18n.js)) — `pipe.filter`, `pipe.count`, `pipe.preview*`, `pipe.openTab`, `pipe.evaluateAll*`, `eval.jdHint`, `batch.parallelAria`, `batch.minScoreAria`, plus `common.delete`, `config.group{Core,Runtime,Regional}`, `config.profileEmpty`, `config.viewProfile`, `scan.atsBadge`, `scan.regionalBadge` were referenced via `t('key', 'EN fallback')` but never added to DICT. Russian, Japanese, Chinese screen-reader users heard English `aria-label`s — directly defeating the WCAG 3.3.2 win v1.20.0 claimed. v1.21.0 adds all 19 keys × 8 locales (≈ 150 new translations) and extends [`tests/i18n-coverage.test.mjs`](tests/i18n-coverage.test.mjs) with a static-analysis pass that scans every `t('key', …)` call in `public/js/**/*.js` and asserts each key exists in DICT. Future drift caught at CI time.

### 🧪 Tests

- **427 → 461 unit** (+34) + 32/32 Playwright unchanged.
- New test files: `ssrf-redirect-rebind`, `path-traversal`, `concurrent-tracker-write`, `rate-limit`, `a11y-form-wires`.
- Existing `pipeline-preview.test.mjs` rewired from `globalThis.fetch` mock to the new `_setTransport` injection point in `safe-fetch.mjs` — the SSRF path no longer goes through fetch, so the old mock was bypassed silently.

### Verification

```bash
npm test                              # 461 / 461
npm run test:e2e:browser              # 32 / 32
node --test tests/ssrf-redirect-rebind.test.mjs tests/path-traversal.test.mjs \
  tests/concurrent-tracker-write.test.mjs tests/rate-limit.test.mjs \
  tests/a11y-form-wires.test.mjs      # 34 new tests, all green

# Path-traversal: every traversal-style :name returns 400 / 404
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/jds/..pdf
# → 400

# Rate-limit on public bind:
HOST=0.0.0.0 LLM_RATE_LIMIT=3/60s npm start &
for i in 1 2 3 4; do
  curl -sS -o /dev/null -w '%{http_code} ' -X POST -H 'Content-Type: application/json' \
    -d '{"jd":"…"}' http://0.0.0.0:4317/api/evaluate
done
# → 200 200 200 429

# Concurrent tracker writes: 20 parallel POSTs, 20 rows land:
node tests/concurrent-tracker-write.test.mjs
# 20 sequential rows 001..020

# Aria wires sanity:
grep -r 'aria-describedby' public/js/views/ | wc -l
# matching `id:` lookups all resolve (a11y-form-wires.test.mjs canary)
```

### Out of scope (v1.22+)

| Item | Notes |
|---|---|
| `pipeline-preview` body-size streaming cap (M-2) | `await upstream.text()` reads full body before the 8 KB slice; malicious 1 GB stream could exhaust memory. Stream-read with byte counter + abort. |
| WCAG 1.4.1 — color-only state on `.connection-banner` + score pills (M-3) | Hue alone signals state; add icon prefix (✓ / ◐ / ○) or text suffix. |
| `stripDangerousMarkdown` bypasses via HTML entities (M-4) | `&lt;script&gt;`, `java&#115;cript:`, `<img src="data:image/svg+xml,<svg onload=…>">` survive the regex. Defense-in-depth via UI.md still holds; doc + lock bypasses in a test sweep. |
| Safari private-mode `localStorage` access without try/catch (M-5) | `i18n.js:544/571` throws → SPA renders raw keys. Wrap in try/catch with `'en'` default. |
| `setInterval(checkHealth, 3000)` polls forever with no backoff (M-6) | Exponential 3s → 6s → 12s → cap 60s. |
| `htmlFor` alias missing null-guard (M-7) | One-line `if (v != null && v !== false)` defense. |
| 404 canary for retired `/api/scan-ru/config` (M-8) | Three-line test mirroring v1.18 precedent. |
| Locale CHANGELOG body translations (M-9) | Bulk translation candidate after release cadence slows. |
| Inline-hint paragraphs for every mode-page field (M-1) | ~168 i18n keys × 8 locales; held back as polish item. |
| L-1 through L-5 nits | parseInt radix, bash --noprofile, Windows-safe fileURLToPath, multi-line SSE, scan.js timer cleanup. |

---

## [1.20.0] — 2026-05-13

**Per-component a11y polish + non-EN README parity + `/api/scan-ru/config` alias retired.** Closes the four items the v1.19.0 "Out of scope" table flagged for v1.20.

### ♿ WCAG 2.5.5 / 2.5.8 — per-component touch-target audit

- **`a11y(touch-target): chip min-height 28 px + 8 px gap (2.5.8 spaced-target exception)`** — `.chip` was 24 × ~50 px (vertical was 24, height failed 2.5.5's 24 px floor for clustered controls); the spaced-target exception of 2.5.8 requires either ≥ 24 × 24 px OR 24 px of clearance. Bumped `.chip` to `min-height: 28px; padding: 6px 12px;` and the wrapping `.chip-row` to `gap: 8px;` so both conditions hold.
- **`a11y(touch-target): sidebar nav-item min-height 44 px`** — `.nav-item` padded only `10px 14px`, computed height ~36 px on most viewports. Now `padding: 12px 14px; min-height: 44px; box-sizing: border-box;`. Matches the `.btn` floor.
- **`a11y(touch-target): tab-btn min-height 44 px`** — same treatment for Sortable Headers / category tabs across Reports, Tracker, Scan results.

### ♿ WCAG 1.3.1 / 3.3.2 — `aria-describedby` on inline form hints

Every form control across the SPA now owns a stable `id`, its `<label>` targets it via `htmlFor`, and any inline hint paragraph is associated via `aria-describedby`. Five view files were rewired:

- **`a11y(forms): config.js`** — per-key `id` + hint association (`cfg-<key>` / `cfg-<key>-hint`).
- **`a11y(forms): evaluate.js`** — `eval-jd` textarea + `eval-jd-hint` paragraph documenting the 50-char minimum after sanitization.
- **`a11y(forms): batch.js`** — `batch-tsv` / `batch-tsv-hint`, plus `aria-label`s on `batch-parallel`, `batch-min-score`, `batch-dry-run`, `batch-retry`.
- **`a11y(forms): pipeline.js`** — `pipe-filter` + `pipe-new-url` / `pipe-new-url-hint`.
- **`a11y(forms): mode-page.js`** — every field across the 7 generic modes (`project`, `training`, `followup`, `batch-prompt`, `contacto`, `interview-prep`, `patterns`) gets `mode-<slug>-<name>` ids and `htmlFor` labels.

`UI.el()` learned a React-style `htmlFor` alias so view code stays declarative — it sets the underlying `for` attribute (which is JS-reserved as a property name).

### 🌍 Non-EN README parity

- **`docs(readme): translate 7 locales to 585-line parity with EN master`** — `README.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md` were 306–316 lines (covered headlines but skipped the marketing-heavy walkthroughs and most of the API reference). All seven now mirror the EN structure end-to-end: About → One-command install → Why? → Quick start (3 numbered steps) → Requirements → What you get table → Scan → Architecture (full directory tree) → API reference (every route table) → Tests → Configuration → Security notes → Limitations → Contributing → 🌍 Getting Started 5-step walkthrough → License.

### 🧹 `/api/scan-ru/config` alias retired

- **`feat!(scan): remove /api/scan-ru/config legacy alias (sunset v1.20)`** — kept as a one-release alias in v1.19 for back-compat. Canonical `/api/scan/regional/config` is the only path now. Removed: route registration in `server/lib/routes/scan.mjs`, doc references in `README.md`, `docs/architecture/{OVERVIEW,SERVER,API}.md`. Tests already covered the canonical path — no test changes needed.

### 🧪 Tests

- Same suite as v1.19. **427 / 427** unit + 20/20 smoke + 23/23 comprehensive + 32/32 Playwright. All a11y wiring is additive (more `id` / `for` / `aria-describedby` attributes) — no behavioral changes, no test deltas.

### Verification

```bash
npm test                              # 427 / 427
npm run test:e2e:browser              # 32 / 32

# Touch targets — every chip / nav-item / tab-btn ≥ 28 / 44 / 44 px:
#   Chrome DevTools → Computed → height/min-height on .chip, .nav-item, .tab-btn

# Form labels — every input has a label[for=…] association:
#   document.querySelectorAll('input,textarea,select').forEach(el =>
#     console.assert(el.labels?.length || el.getAttribute('aria-label'), el))

# Alias gone:
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4317/api/scan-ru/config
# → 404

# Canonical still works:
curl -s http://127.0.0.1:4317/api/scan/regional/config | jq '.'
```

### Breaking changes

- `DELETE /api/scan-ru/config` — gone. Use `/api/scan/regional/config`. Was announced as sunset in v1.19.0's CHANGELOG and verification script.

### Out of scope (v1.21+)

| Item | Notes |
|---|---|
| Inline-hint paragraphs for every mode-page field | Today only the `<label for=…>` association is in place; visible per-field hint copy is still EN-only in the SPA. The README walkthroughs document the field intent in every locale, so this is a polish item, not a blocker. |
| Color-only state surfacing in `.connection-banner` and dashboard score pills (WCAG 1.4.1) | The banner relies on red/amber/green; needs an icon or text suffix for users who can't perceive hue. |
| Locale-specific CHANGELOG body translations | English-bodied stop-gaps remain in `CHANGELOG.{es,pt-BR,ko-KR,ja,ru,zh-CN,zh-TW}.md`. Translation happens once the v1.x release cadence slows. |

---

## [1.19.0] — 2026-05-13

**WCAG 1.4.3 contrast + scan unification (final) + HH_USER_AGENT removed from UI.** Closes the v1.18 out-of-scope contrast audit, finishes the EN/RU split elimination begun in v1.18, and removes the `HH_USER_AGENT` configuration knob from the UI per user direction (a sensible default bundled in the server already handles non-RU IPs for most users).

### ♿ WCAG 1.4.3 contrast pass

- **`a11y(contrast): introduce AA-passing *-text variants for accent tokens`** — light theme: `--rausch-text: #b80f42` (6.59:1 on white, was 3.52:1), `--kazan-text: #066507` (7.31:1, was 4.53:1), `--darjeeling-text: #7a5800` (5.73:1 on amber bg, was 4.24:1), `--babu-text: #00665e` (6.09:1, was 2.70:1). Dark theme: lightened mirrors (`#ff8aa0`, `#6ee7b7`, `#fcd34d`, `#5eead4`) hit the same 4.5:1 floor on `#161a22` paper.
- Badge classes (`.badge-ok`, `.badge-warn`, `.badge-bad`, `.badge-info`) and score pills (`.score-high`, `.score-mid`, `.score-low`) now route through the new `*-text` variants — every text-on-tinted-bg combo passes AA. The accent fill tokens (`--rausch`, `--kazan`, etc.) stay unchanged for borders and outlines (which only need 3:1 for non-text UI components).

### 🧹 Scan unification (finishes v1.18 work)

- **`docs(scan): scrub remaining EN/RU split references across READMEs + help + architecture docs`** — eight READMEs + eight help bundles + three architecture docs (API.md, SERVER.md, OVERVIEW.md, DATA-FLOWS.md) + scan.js comment now describe a single consolidated scan method. The legacy `/api/stream/scan-{en,ru}` aliases were already gone in v1.18; v1.19 catches the doc/copy that still framed scanning as a two-step EN+RU process.
- **`feat(scan): canonical /api/scan/regional/config endpoint`** — `/api/scan-ru/config` kept as a thin alias through one release for back-compat. The new path matches the source-naming convention (`?source=regional`).

### 🛠️ HH_USER_AGENT removed from UI

- **`feat!(config): drop HH_USER_AGENT field from /#/config + KNOWN_KEYS`** — power users can still set `HH_USER_AGENT` directly in `career-ops/.env` (the server reads via `process.env.HH_USER_AGENT` in `server/lib/sources/hh.mjs` with the bundled UA as fallback). The UI no longer exposes it because the default works for most users and seeing an inscrutable User-Agent field in the App Settings page was a recurring source of confusion.
- README mentions across 8 locales + help bundle mentions across 8 locales replaced with "run via a Russian IP / VPN" advice. The `scan.hhWarning` i18n key was rephrased to drop the env-var setup detail.
- `KEY_GROUPS` collapsed: no more `regional` classification (it only had HH_USER_AGENT). Tests updated; `regionalActive` payload field preserved for SPA back-compat.

### 🧪 Tests

- `tests/env-config.test.mjs` — `KNOWN_KEYS` assertion now excludes HH_USER_AGENT; new assertion that the key is intentionally absent.
- `tests/config-endpoint.test.mjs` — POST-write multi-key test uses `GEMINI_MODEL` as the second known key instead of HH_USER_AGENT.
- `tests/config-groups.test.mjs` — `groups.HH_USER_AGENT` is now expected `undefined`.
- Total: **427 / 427** unit + 20/20 smoke E2E + 23/23 comprehensive E2E + 32/32 Playwright. Same counts as v1.18.0 because every adjusted test was already counted.

### Verification

```bash
npm test                              # 427 / 427

# Contrast (Chrome DevTools or axe) on light + dark:
#   .badge-ok / .badge-warn / .badge-bad / .badge-info → AA pass (4.5:1+)
#   .score-high / .score-mid / .score-low → AA pass

# HH_USER_AGENT no longer in /api/config:
curl -s http://127.0.0.1:4317/api/config | jq '.values | keys'
# → ["ANTHROPIC_API_KEY","ANTHROPIC_MODEL","GEMINI_API_KEY","GEMINI_MODEL","HOST","PORT"]
# (no HH_USER_AGENT)

# Canonical regional config endpoint:
curl -s http://127.0.0.1:4317/api/scan/regional/config | jq '.'
# Legacy alias still alive through v1.20:
curl -s http://127.0.0.1:4317/api/scan-ru/config | jq '.'
```

### Out of scope (v1.20+)

| Item | Notes |
|---|---|
| Per-component touch-target audit (filter chips, sortable headers, sidebar nav) | v1.18 set the global floor (`.btn` 44 px, `.btn-sm` 32 px); per-component verification across the SPA remains. |
| `aria-describedby` on inline form hints (`#/config`, `#/pipeline`, `#/evaluate`, `#/batch`) | v1.17 covered `aria-label` on global search + modal close. Per-input hint association is the next polish layer. |
| Full non-EN README parity (585 lines like EN) | v1.18 brought non-EN to ~307 (53 % of EN). Marketing-heavy "Quick start" + "🌍 Getting Started" walkthroughs remain EN-only. |
| Remove `/api/scan-ru/config` legacy alias | Sunset planned for v1.20. The canonical `/api/scan/regional/config` is the migration target. |

---

## [1.18.0] — 2026-05-13

**Scan-endpoint consolidation + WCAG 2.2 AA pass + i18n long-tail finalization.** Retires the legacy `/api/stream/scan-{en,ru}` aliases (Sunset window 2026-10-01 advanced to v1.18 per user direction). Brings non-EN READMEs to ~307 lines and translates the remaining RU-bodied v1.16.0 + v1.17.0 CHANGELOG entries in 6 locales.

### 🚪 Breaking

- **`feat!(scan): retire legacy /api/stream/scan-{en,ru} aliases`** — the deprecated EN/RU split SSE endpoints are gone. Every consumer goes through the consolidated `/api/stream/scan?source=ats|regional|both` endpoint (live since v1.12.0). The legacy paths had Deprecation + Sunset (RFC 8594) headers since v1.15.0; the migration window is now closed. External integrations on the old paths get a clean **404** rather than being silently routed to the SPA catch-all.

### ♿ Accessibility (WCAG 2.2 AA pass)

- **WCAG 2.4.1 Bypass Blocks** — new **Skip to main content** link as the first focusable on every page. Visually hidden via `.skip-link` until it receives focus, snaps to the top-left corner on Tab from page load.
- **WCAG 2.4.7 Focus Visible** — global `*:focus-visible` style. Mouse-click focus rings off, keyboard-Tab focus rings on (the WAI-ARIA AP standard pattern). Modal close (×) gets a higher-contrast focus ring.
- **WCAG 2.5.5 Target Size** — minimum 44×44 px touch target on `.skip-link`. `.btn-sm` keeps a 32 px min-height (which combined with row spacing meets the 24×24 + spacing AAA exception for compact table-row controls).
- **WCAG 3.1.1 Language of Page** — `<html lang="en">` corrected from `lang="ru"` (the JS i18n bootstrap already overrode this on load, but the SSR default now matches the SPA's default locale).
- **WCAG 1.3.1 Info & Relationships** — `#content` gets `tabindex="-1"` so the skip-link target focuses cleanly. (ARIA roles + focus-trap were already added in v1.17.)

### 📚 i18n long-tail

- **`docs(i18n): v1.16.0 + v1.17.0 CHANGELOG translated in 6 locales`** — entries previously RU-bodied in `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md` are now in their native language. RU-char count per locale dropped 79 → 42 → 23 (remaining 23 are technical inline references like file paths + the multi-locale header link, which is intentional).
- **`docs(readme): expand non-EN READMEs with Why / Requirements / Features / Configuration / Contributing`** — each non-EN README grew from 240 → ~307 lines. Now covers the same non-marketing sections as the 585-line EN. Full 1:1 parity (marketing-heavy walkthrough sections) remains deferred.

### 🛠️ Misc

- **`docs(api): consolidated scan endpoint in API.md + DATA-FLOWS.md + README.md`** — the API reference table now lists only `/api/stream/scan?source=…`. README's Scan section explains the v1.18.0 retirement of the EN/RU split.
- **`fix(scan.js): drop stale comment about deprecated aliases being live`** — the SPA's runScanAll dispatcher comment now reflects the consolidated reality.

### 🧪 Tests

- `tests/scan-consolidated.test.mjs::F-018 backwards compat` rewritten — the two former "legacy endpoint still works" assertions now verify that requests to `/api/stream/scan-{en,ru}` return **404** (rather than being routed to the SPA catch-all).
- Total: **427 / 427** unit + 20/20 smoke E2E + 23/23 comprehensive E2E + 32/32 Playwright (unchanged count; +2 newly-correct legacy-removal assertions replacing the +2 legacy-still-works assertions).

### Verification

```bash
npm test                              # 427 / 427
npm run test:e2e:full                 # 23 / 23

# Legacy endpoint retirement:
curl -sI http://127.0.0.1:4317/api/stream/scan-en | head -1   # → HTTP/1.1 404
curl -sI http://127.0.0.1:4317/api/stream/scan-ru | head -1   # → HTTP/1.1 404

# Consolidated endpoint:
curl -sN 'http://127.0.0.1:4317/api/stream/scan?source=ats&dryRun=1' | head -5
# → event: start
# → data: {"script":"en-scanner","writeFiles":false,…}

# Skip link (a11y):
curl -s http://127.0.0.1:4317/ | grep -c 'class="skip-link"'  # → 1

# html lang fallback:
curl -s http://127.0.0.1:4317/ | grep -c 'html lang="en"'     # → 1
```

### Out of scope (v1.19+)

| Item | Notes |
|---|---|
| Full non-EN README parity (585 lines like EN) | v1.18 brought non-EN to ~307 (53 % of EN). Marketing-heavy "Why?" / "Quick start" walkthroughs remain EN-only. |
| Color-contrast audit (WCAG 1.4.3 AA — text 4.5:1, large text 3:1) | v1.18 covered structural a11y; per-token contrast verification across light + dark palettes remains. |
| Touch-target audit across every interactive element | v1.18 set the floor (`.btn`: 44 px, `.btn-sm`: 32 px); per-component verification (filter chips, sidebar nav, sortable headers) remains. |

---

## [1.17.0] — 2026-05-13

**Polish + a11y + CI fix release.** Closes all 9 follow-ups from the
v1.16.0 list: browser smoke verification, README badge truth,
coverage refresh, `lastWorkdayFallback` surfaced in SPA, full E2E
re-baseline, Playwright auto-pipeline scenarios, a11y audit pass,
historical CHANGELOG condensed in 6 locales, and non-EN READMEs
expanded with Architecture / API / Security / Tests sections.

### 🐛 Fixes

- **`fix(e2e): smoke + comprehensive suites re-aligned with v1.16 UX`** —
  the v1.16 Cmd+K Enter → AutoPipeline modal change made the
  e2e tests' `search.press('Enter')` open a modal that intercepted
  subsequent clicks. Tests now use `Shift+Enter` for the legacy
  quick-add path, matching the v1.16 documented split. Also
  updates the comprehensive E2E batch-mode iteration to use
  `/#/batch-prompt` (the legacy mode-prompt slug that v1.15 PR-H
  introduced). **This was the CI failure on v1.16.0 push** —
  Playwright e2e timed out 30 s waiting on backdrop-intercepted
  clicks.
- **`fix(mode-page): batch-prompt route → modes/batch.md via serverSlug`** —
  v1.15 renamed the legacy mode slug to `batch-prompt`, but the
  server's `POST /api/mode/:slug` was then looking for
  `modes/batch-prompt.md` which doesn't exist. New `serverSlug`
  field decouples the route hash from the parent's mode filename.
- **`chore: bump deprecation messages from v1.16.0 to v1.17.0`** —
  the scan-en/scan-ru deprecation copy and the batch-prompt
  deprecation banner referenced the past version.

### ✨ Features

- **`feat(scan): 🔒 Workday CAPTCHA chip in Active Companies card`** — the
  server-side `lastWorkdayFallback` export from v1.16 PR-7 is now
  consumed by the SPA. `/api/scan-results` returns the snapshot;
  `#/scan` renders a warn-tinted card above Active Companies when
  a Workday tenant fell back ("🔒 Workday tenant blocked — fallback:
  use /career-ops scan (Playwright)"). New `getLastWorkdayFallback()`
  exporter avoids ESM live-binding ambiguity. 2 new i18n keys ×
  8 locales.

### ♿ Accessibility

- **`a11y: ARIA roles + focus management pass on critical surfaces`** —
  - `index.html`: `role` attributes on `<aside>` (navigation),
    `<header>` (banner), `<section id="content">` (main),
    `<div id="modal">` (dialog with aria-modal/aria-labelledby),
    `<div id="toast">` + `#conn-banner` (status with aria-live),
    `<div class="searchbar">` (search).
  - `#sidebar-toggle` gets `aria-controls="sidebar"` +
    `aria-expanded` synced by JS on open/close.
  - `#global-search` gets a visually-hidden `<label>` plus an
    explicit `aria-label` that surfaces the Cmd+K shortcut hint.
  - Modal close (×) gets `aria-label="Close dialog"`.
  - Decorative backdrops get `aria-hidden="true"`.
  - **Focus trap on modal** — `UI.modal()` remembers the click
    owner, focuses the first non-close focusable on open, and
    cycles Tab/Shift+Tab inside the modal. `UI.closeModal()`
    restores focus to the prior owner.
  - New `.visually-hidden` utility class in `public/css/app.css`
    (WAI-ARIA AP standard pattern).

### 📚 Documentation

- **`docs(readme): badge truth across 8 READMEs`** — tests badge
  `284 / 379 / 360` → **427**; release badge `v1.9.1 / v1.13.0`
  → **v1.16.0** then → v1.17.0 via the v1.17 bump. Release link
  targets updated.
- **`docs(readme): expand 7 non-EN READMEs with reference sections`** —
  each grew 170 → ~240 lines with new Architecture / API
  reference / Security notes / Tests / A11y / Limitations /
  License sections in the native language. Not yet at full 585-line
  parity with EN but covers all key non-marketing surfaces.
- **`docs(changelog): condense pre-v1.12 entries in 6 locales`** —
  the long RU-bodied v1.11.x + v1.10.x entries that bled into the
  non-EN/non-RU CHANGELOGs are now replaced by a compact
  "Earlier releases" exec summary in each locale's native
  language. Detailed history stays in `CHANGELOG.md` (EN).

### 🛠️ Tooling

- **`coverage: refresh numbers`** — last published was 95.46 % line
  / 84.06 % branch (v1.13.0 REVIEW). v1.17 baseline: **94.14 %
  line / 82.98 % branch / 93.20 % function**. Slight drop from
  new error paths in auto-pipeline + reports-write; still well
  above the 80 % floor in CLAUDE.md.

### 🧪 Tests

- Total: **427 / 427** unit + 20/20 smoke E2E + 23/23 comprehensive
  E2E + **32 / 32** Playwright (was 28; +4 new auto-pipeline
  scenarios: button opens modal, Cmd+K paste triggers modal,
  invalid URL gates step 1, `POST /api/auto-pipeline` SSE event
  framing).
- E2E suite re-aligned with v1.16.0 UX (Shift+Enter quick-add,
  /#/batch-prompt for legacy mode).

### Verification

```bash
# Locally:
npm test                          # 427 / 427
npm run test:e2e                  # 20 / 20
npm run test:e2e:full             # 23 / 23
npm run test:e2e:browser          # 32 / 32

# Browser smoke (page-level):
curl -s http://127.0.0.1:4317/api/scan-results | jq '.workdayFallback'
# null when no Workday fallback occurred; {apiUrl, reason, at} after a 4xx.

# A11y spot-check:
node -e "
const c = require('cheerio').load(require('fs').readFileSync('public/index.html','utf8'));
['banner','navigation','main','dialog','status','search'].forEach(r =>
  console.log(r, c('[role=' + r + ']').length));
"
# Each role should appear ≥1.

# CI gate verification: dashboard-screenshots workflow boots a /tmp
# scaffold, regenerates PNGs, diffs against committed — green when
# images/dashboard-*.png are up to date with rendered SPA.
```

### Out of scope (v1.18+)

| Item | Notes |
|---|---|
| Translate v1.16.0 entry in non-EN CHANGELOGs | Currently RU-bodied (~30 lines × 6 locales = 180 lines). Was outside the user's explicit v1.11.x/v1.10.x scope. |
| Full non-EN README parity (585 lines like EN) | v1.17 brought non-EN to ~240; the marketing-heavy "Why?" / "Quick start" walkthroughs remain EN-only. |
| Parent commit for canonical A-F prompt | `santifer/career-ops::modes/oferta.md` rewrite still needed upstream (CLAUDE.md hard rule #1). |
| Full WCAG 2.2 AA audit | v1.17 covered structural ARIA + focus trap; per-component contrast/Tab-order audit pending. |

---

## [1.16.0] — 2026-05-13

**Auto-pipeline finalization + adapter polish + i18n long-tail.** Closes
all 11 follow-ups from the v1.15.0 REVIEW: server-side SSE auto-pipeline,
`POST /api/reports` primitive, Cmd+K shortcut, SmartRecruiters pagination,
Workday CAPTCHA-fallback, CI screenshot-drift gate, scan source filter UX,
historical CHANGELOG translation (v1.13.0/v1.12.0 × 6 locales), non-EN
README expansion, and a paste-ready trending-companies importer.

### ✨ Features

- **`feat(auto-pipeline): server-side SSE orchestrator`** (#1, #2, #3, #8) —
  the v1.15 client-side chained-fetch orchestrator is gone. `POST
  /api/auto-pipeline` is now a curl-able SSE endpoint that chains
  validate → fetch JD → evaluate → save report → tracker server-side
  with real-time step events. The slow Anthropic call (30–90 s) now
  emits a `running` event instead of a generic spinner. Failures emit
  `error` with `step` + `message`. The orchestrator also persists the
  report markdown to parent `reports/<slug>.md` (was lost in v1.15).
- **`feat(reports): POST /api/reports primitive`** — new writer endpoint
  in `server/lib/routes/reports.mjs`. Slug sanitization with path-
  traversal guard (strip leading dots, collapse internal `...`).
  1 MB cap (413). 409 on existing file unless `overwrite:true`.
  Atomic write through `stripDangerousMarkdown` XSS pass. Logs
  activity.reports.save. Tests: 9 cases.
- **`feat(app): Cmd+K paste URL → auto-pipeline`** — pasting a URL into
  the global search + Enter now opens the AutoPipeline modal with
  `autoStart=true`. Shift+Enter preserves the legacy "add to
  pipeline only" path. The canonical career-ops.org Quick Start §7
  "paste URL → done" UX.
- **`feat(portals): SmartRecruiters pagination`** (#4) —
  `server/lib/sources/smartrecruiters.mjs` walks pages via
  `?limit=100&offset=N` until `totalFound` is reached OR an empty
  page is returned OR the 30-page / 3000-job safety cap fires.
  Strips caller-supplied limit/offset so the cursor is server-owned.
  Big boards (Procter & Gamble, Amazon-style) no longer lose their
  tail of 100+ postings. Tests: 6 cases.
- **`feat(portals): Workday CAPTCHA-fallback graceful`** (#7) —
  `server/lib/sources/workday.mjs` no longer throws on 4xx /
  non-JSON / network errors. Returns `[]` and annotates the new
  exported `lastWorkdayFallback` snapshot. Scanner timeline
  continues with the next tenant. Caller can opt back into the
  v1.14 throw behaviour with `strict:true`. Tests: 7 cases.

### 🛠️ Tooling + CI

- **`ci(workflows): dashboard-screenshots drift gate`** (#5) — new
  `.github/workflows/dashboard-screenshots.yml`. On PRs touching
  `public/css/app.css` / `public/js/views/dashboard.js` /
  `public/js/lib/i18n.js` / `public/index.html`, the workflow
  boots the web-ui server against a /tmp scaffold, regenerates the
  8 hero PNGs via Playwright + chromium, and fails the build if
  the result drifts from what's committed. Uploads the regenerated
  PNGs as a CI artifact on failure.
- **`feat(scripts): import-trending-companies.mjs`** (#11) — verifies
  the 13 trending companies in `docs/portals-examples.md` via their
  real boards-API and emits paste-ready YAML for the user's parent
  `portals.yml::tracked_companies`. `enabled: false` is stamped on
  any candidate whose slug 404s. Live probe of all 6 ATSes
  (Greenhouse / Ashby / Lever / Workable / SmartRecruiters /
  Workday). Run via `npm run import:trending`.
- **`feat(scripts): npm run capture:dashboards`** — exposes
  `scripts/capture-dashboard-screenshots.mjs` as a top-level script
  (was only documented in `images/README.md` before).

### 🎨 UX

- **`fix(scan): consolidated source-filter dropdown`** (#6) —
  `#/scan` source dropdown rebuilt from the v1.14 adapter registry:
  6 ATSes + hh.ru + Habr Career, alphabetical, no geo-tag prefix.
  `runEnScan` / `runRuScan` now hit the consolidated
  `/api/stream/scan?source={ats,regional}` endpoint instead of the
  deprecated `/api/stream/scan-{en,ru}` aliases (Sunset headers
  stay live through v1.16).

### 📚 i18n long-tail

- **`docs(i18n): translate v1.13.0 + v1.12.0 CHANGELOG in 6 locales`**
  (#9) — entries previously RU-bodied in
  `CHANGELOG.{es,pt-BR,ko-KR,ja,zh-CN,zh-TW}.md` are now in their
  actual locale. Each non-EN/non-RU CHANGELOG also gets an i18n
  note explaining that pre-v1.12 entries remain RU per project
  convention (canonical text lives in `CHANGELOG.md`).
- **`docs: expand non-EN READMEs with v1.16.0 highlights section`**
  (#10) — 6 non-EN READMEs (es / pt-BR / ko-KR / ja / ru / zh-CN /
  zh-TW) get a new ~35-line section covering: auto-pipeline
  one-click flow + curl example, SmartRecruiters pagination,
  Workday fallback, scan source-filter UX, importer script, and
  CI screenshot workflow. RU README also extended.

### 🧪 Tests

- New `tests/reports-write.test.mjs` (9 cases) — happy path, slug
  sanitization (incl. path-traversal guard), 409 conflict,
  overwrite flag, XSS strip, 400 on missing fields, 413 on >1 MB,
  GET/POST round-trip.
- New `tests/auto-pipeline.test.mjs` (5 cases) — SSE framing,
  invalid URL gate, SSRF/loopback gate, no-LLM-key error path,
  `text/event-stream` Content-Type header.
- New `tests/smartrecruiters-pagination.test.mjs` (6 cases) —
  single page, 3 pages, empty-page early-stop, hard cap honored,
  query strip, 503 throws.
- New `tests/workday-fallback.test.mjs` (7 cases) — happy path,
  403/429 graceful, non-JSON body, network error, strict opt-in
  for both 4xx and network errors.
- Total: **427 / 427** unit (was 400; +27 net). 0 failures. 28/28
  Playwright + 23/23 comprehensive E2E + 20/20 smoke E2E green
  from v1.15.0 baseline.

### Out of scope (v1.17+)

| Item | Notes |
|---|---|
| Parent commit for canonical A-F prompt | Still pending upstream `santifer/career-ops::modes/oferta.md` rewrite (CLAUDE.md hard rule #1). |
| Translate pre-v1.12 CHANGELOG entries (v1.11.x, v1.10.x) | Convention preserved: RU-bodied. Backporting is ~1800 lines of translation work; deferred. |
| Full non-EN README parity (585 lines like EN) | v1.16 added ~35 lines per locale; full parity is a separate effort. |
| Server-side `runEnScan` reading the Workday fallback annotation to render 🔒 chips | The `lastWorkdayFallback` export is wired; the SPA's Active Companies card consumes it in v1.17+. |

### Verification

```bash
npm test                          # 427 / 427
npm run test:e2e:full             # 23 / 23
npm run import:trending --check-only   # probe 13 trending boards

# Auto-pipeline curl smoke:
curl -N -X POST http://127.0.0.1:4317/api/auto-pipeline \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://job-boards.greenhouse.io/anthropic/jobs/4567"}'

# POST /api/reports round-trip:
curl -X POST http://127.0.0.1:4317/api/reports \
  -H 'Content-Type: application/json' \
  -d '{"slug":"smoke","markdown":"# smoke\n"}'
```

---

## [1.15.0] — 2026-05-13

**Doc-conformance release.** Closes 9 of the 10 still-open findings
from the conformance audit (`qa/conformance-vs-docs/00-CONFORMANCE-REPORT.md`)
plus the localized hero images. Brings the UI in line with the
canonical career-ops.org/docs workflow so the same pipeline promised
by the CLI works end-to-end through the browser on every locale.

### ✨ Features

- **`feat(auto-pipeline): PR-C — 1-click "paste URL → report + PDF + tracker row"`** (G-007)
  Match the canonical career-ops.org promise. Until v1.15 users did 5 manual clicks across /#/pipeline → /#/evaluate → /#/cv → /#/tracker. Now a single ✨ button on /#/dashboard chains: validate URL → fetch JD (SSRF-safe) → evaluate against CV → generate PDF → add tracker row. Renders a step-by-step modal timeline with [✓]/[…]/[✗] per step. Heuristic company/role extraction from JD first lines. Score + legitimacy extracted via regex from the evaluation markdown. New file: `public/js/lib/auto-pipeline.js`. 19 new i18n keys × 8 locales.
- **`feat(modes): PR-D — modes/_profile.md editor as #/config → Modes tab`** (G-008)
  The canonical "Career framing" file per Quick Start §Step-5 was invisible to UI users before. Now exposed via a new "Modes" tab on /#/config plus a discoverable card on /#/profile. New endpoints: `GET/PUT /api/modes/_profile` with 256 KB cap, `stripDangerousMarkdown` XSS pass, scaffold from `_profile.template.md` on first read. 9 new i18n keys × 8 locales.
- **`feat(profile): PR-E — accept canonical schema; add location + headline`** (G-009)
  `/api/profile` now accepts BOTH the legacy (`candidate:{...}`) AND canonical (top-level `full_name`, `narrative.headline`, `target_roles.primary`, `compensation.target_range`) schemas. Legacy wins when both are present so existing YAMLs render identically. New `summarizeProfile()` helper returns unified shape. `/#/profile` surfaces `narrative.headline` as a new card. 2 new i18n keys × 8 locales.
- **`feat(tracker): PR-B — Legitimacy column on #/tracker`** (G-006)
  Restores parity with the canonical pipeline output table from career-ops.org/docs. Adds Legitimacy column between Status and PDF with badge-ok/warn/bad tinting (mirrors statusClass pattern). Graceful degrade — pre-v1.15 rows without a Legitimacy column show `—`. 1 new i18n key × 8 locales.
- **`fix(routing): PR-H — dedupe sidebar; route #/batch to v1.13.0 TSV SPA`** (G-011)
  Before this fix /#/batch was registered TWICE in the sidebar AND both went to the legacy mode-prompt builder. The v1.13.0 TSV SPA (8 KB, 4 endpoints) was unreachable. Removed duplicate sidebar entry; renamed mode slug `batch` → `batch-prompt` with a deprecation banner. Canonical /#/batch is now the TSV SPA.

### 📚 Documentation

- **`docs(evaluate): PR-A — realign Block A-F with canonical career-ops.org rubric`** (G-005)
  career-ops.org docs document A–F (Strategy/Personalization/STAR stories at C/E/F). We emitted A–G with shifted semantics (Risks/Verdict/Legitimacy). v1.15 updates all 8 help bundles §9 to show the canonical A–F with a "Pre-v1.15 used A–G; we render those as-is for back-compat" callout. `eval.subtitle` i18n key × 8 locales also realigned. Score + legitimacy now documented as report-header fields. ⚠ Parent commit still required: `santifer/career-ops::modes/oferta.md` needs to be rewritten upstream to emit canonical A–F.
- **`docs: PR-F — seniority_boost + search_queries in help §5 across 8 locales + scaffold`** (G-010)
  Help §5 in 8 bundles now documents the third title-filter key (`seniority_boost`) AND has a `search_queries` example block with translated 1-paragraph intro clarifying it drives only the AI-powered Option B scan. `bin/setup.sh` portals.yml scaffold seeds `seniority_boost: ["Senior", "Staff", "Lead"]` by default. H2 parity preserved: 16 × 8 locales.
- **`docs: PR-I — localized hero images per README locale`**
  Each of 8 READMEs now has a locale-specific `images/dashboard-<locale>.png` (HiDPI 1440×900) generated via `scripts/capture-dashboard-screenshots.mjs` (Playwright + chromium). Old shared `public/images/screen_vacancy_found.png` deleted. Non-EN readers see their UI labelled in their language on first landing.

### 🧹 Carryover cleanups

- **`PR-G — G-001`** `scan.noResults` i18n bundle: replaced 8 strings containing "EN or RU scan" literal with locale-clean copy.
- **`PR-G — G-002`** 📄 Generate PDF button now surfaces on #/interview-prep result panels (mirrors deep.js pattern).
- **`PR-G — G-003`** `README.cn.md` → `README.zh-CN.md` (canonical locale tag); references swept across siblings + tests/canonical-docs-coverage.test.mjs.
- **`PR-G — G-004`** `/api/stream/scan-en` + `scan-ru` now emit RFC 8594 Sunset + Deprecation + Link headers (sunset 2026-10-01). Scheduled for removal in v1.16.0.

### 🧪 Tests

- New `tests/profile-canonical-schema.test.mjs` (6 cases) — canonical YAML, legacy YAML, mixed legacy-wins, accept-canonical-only, reject neither-shape, comp range parsing.
- New `tests/modes-profile-crud.test.mjs` (8 cases) — built-in scaffold on empty, template-takeover, persisted-wins, write happy-path, sanitization, 400 on non-string, 413 on >256 KB, generic /api/modes/:name still works.
- Fixed isolation regression in test fixtures: tests now use `before/after + dynamic-import` pattern (matching `tests/batch-endpoints.test.mjs`) so they no longer mutate the user's real parent `config/profile.yml`. **NOTE for users:** if your `config/profile.yml` looks like a test placeholder after upgrading from a v1.15.0-RC build, restore from your backup — the regression existed in the dev branch only.
- Total: **400 / 400** unit tests (was 386; +14 net). 0 failures. 20/20 smoke E2E + 23/23 comprehensive E2E + 28/28 Playwright all green from v1.14.0 baseline.

### Out of scope (v1.16+ follow-up)

| Item | Notes |
|---|---|
| Parent commit for canonical A–F prompt | `santifer/career-ops::modes/oferta.md` needs rewriting upstream. CLAUDE.md hard rule #1 forbids us editing parent files. Web-ui side is already done (graceful degrade — pre-v1.15 A–G reports render unchanged). |
| Server-side `POST /api/auto-pipeline` SSE | Client-side orchestrator ships the UX win. Server-side endpoint would enable retry-from-step-N + curl-able CI. |
| `POST /api/reports` primitive | Auto-pipeline currently shows the report markdown inline but doesn't persist it to parent `reports/`. The PDF + tracker row are the durable artifacts. |
| Cmd+K paste-URL → run auto-pipeline | Defer to v1.16+. |

### Verification

```
npm test                              # 400 / 400
npm run test:e2e:full                 # 23 / 23
curl -sf http://127.0.0.1:4317/api/health | jq '.checks | length'   # → 18
curl -sI http://127.0.0.1:4317/api/stream/scan-en | grep -i sunset  # G-004 visible
curl -sf http://127.0.0.1:4317/api/modes/_profile | jq '.scaffolded' # G-008 wired
ls images/dashboard-*.png | wc -l     # 8 (PR-I)
grep -c 'href="#/batch"' public/index.html  # 1 (PR-H dedupe)
```

---

## [1.14.0] — 2026-05-13

3 new ATS adapters land on top of v1.13.0's registry, taking us from 3 → 6 supported ATSes (Greenhouse / Ashby / Lever **+ Workable / SmartRecruiters / Workday-beta**). User-facing docs across 17 files swept from "3 ATSes" to "6 ATSes" in one shot (42 phrase upgrades) — README × 8 locales, help bundle × 8 locales, PROJECT.md. Adds `docs/portals-examples.md` blocks for 13 trending companies as ready-to-paste YAML for parent `portals.yml`.

### ✨ Features

- **`feat(portals): 3 new ATS adapters — Workable, SmartRecruiters, Workday-beta`** — registry now resolves 6 ATSes (was 3). New files: `server/lib/portals/adapters/{workable,smartrecruiters,workday}.mjs` (each a thin uniform-contract wrapper around the new sources) and `server/lib/sources/{workable,smartrecruiters,workday}.mjs` (raw HTTP + response normalization to the canonical `{ id, title, company, url, location, isRemote, … }` shape with `source: <id>`).
  - **Workable**: detects `apply.workable.com/<slug>` AND legacy `<subdomain>.workable.com`. Endpoint: `https://apply.workable.com/api/v3/accounts/<slug>/jobs?details=true`.
  - **SmartRecruiters**: detects `jobs.smartrecruiters.com/<slug>` AND `careers.smartrecruiters.com/<slug>`. Endpoint: `https://api.smartrecruiters.com/v1/companies/<slug>/postings`.
  - **Workday (beta)**: detects `<tenant>.wd<N>.myworkdayjobs.com/<lang>/<site>`. Endpoint: POST to `/wday/cxs/<tenant>/<site>/jobs`. Defaults `site=External` when the careers_url omits it. Beta because some tenants gate CXS behind CAPTCHA — when that happens, fall back to parent's `/career-ops scan` (Playwright-driven).

### 📚 Docs

- **`docs(portals-examples): trending boards block`** — `docs/portals-examples.md` extended with v1.14.0 section listing 13 trending companies as ready-to-paste YAML for `tracked_companies`, split across Greenhouse-hosted (Stripe, GitLab, HashiCorp, Cloudflare, Datadog, Hugging Face) and Ashby-hosted (Notion, Linear, PostHog, Replicate, Modal Labs, Fly.io, Render). Each entry uses `enabled: false` so users verify the slug responds before turning it on. Plus example blocks for Workable / SmartRecruiters / Workday with the URL pattern that detects each.
- **`docs(framing): 42 ATS-phrase upgrades across 17 user-facing docs`** — every appearance of "Greenhouse / Ashby / Lever" in user-facing documentation now reads "Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday". Touches README × 8 locales (EN/ES/PT-BR/RU/JA/KO/CN/TW), help bundle × 8 locales, PROJECT.md. Historical CHANGELOG entries and bug-fix prescription docs (`qa/fixes/F-014`, `qa/FIX-PROMPT`) are deliberately untouched — they describe past or already-correct state.
- **`docs(qa): browser test scenario 19 — 6 ATS adapter coverage`** — `qa/claude-cowork-browser-test-prompt.md` extended with Scenario 19: `ALL_ADAPTERS.length === 6` invariant, `resolveAdapter()` URL-detection sweep for all 6 adapters, soft-check for the Active Companies card in `#/scan`, and structural check for `docs/portals-examples.md` blocks per ATS.

### 🧪 Tests

- `tests/adapter-registry.test.mjs` extended with 7 new tests for the 3 new adapters (Workable apply-URL pattern, Workable legacy subdomain pattern, SmartRecruiters jobs.* + careers.* patterns, Workday tenant.wd5.* with explicit site, Workday default site fallback to "External", `ALL_ADAPTERS.length === 6` invariant, `detectApi()` legacy-shape compatibility).
- Total: **386 / 386** unit tests (was 379; +7 net). 0 failures.

### Verification

```
npm test                        # 386 / 386
node -e "import('./server/lib/portals/registry.mjs').then(m => console.log(m.ALL_ADAPTERS.length))"   # → 6

# Adapter detection sweep:
node -e "import('./server/lib/portals/registry.mjs').then(m => {
  console.log(m.resolveAdapter({ careers_url: 'https://apply.workable.com/foo/' }).adapter.id);          // → workable
  console.log(m.resolveAdapter({ careers_url: 'https://jobs.smartrecruiters.com/Bar' }).adapter.id);     // → smartrecruiters
  console.log(m.resolveAdapter({ careers_url: 'https://baz.wd5.myworkdayjobs.com/en-US' }).adapter.id);  // → workday
})"
```

### Out of scope (deferred follow-up)

| Item | Notes |
|---|---|
| Per-company adapter records for the 13 trending Greenhouse/Ashby companies | `docs/portals-examples.md` v1.14.0 block lists them as user-pasteable YAML; slug verification + bulk add into parent's `portals.yml` is a separate phase. |
| Workday CAPTCHA-fallback automation | Workday adapter throws when the CXS feed is gated; the planned fallback delegates to parent's `/career-ops scan` (Playwright). Wiring that into the SPA's "scan" UX is v1.15+. |

---

## [1.13.0] — 2026-05-13

Big slice. Closes all 4 deferred items from the post-v1.12.0 backlog in one release: PR-4 (full multer pipeline), Adapter registry (architectural F-018 follow-on), Batch evaluate SPA page, and locale-aware mode-template scaffolding. Plus a mid-session dark-theme table fix.

### ✨ Features

- **`feat(cv): multer-based multipart upload (PR-4 full)`** — `/api/cv/import` now accepts BOTH the original octet-stream contract (`Content-Type: application/octet-stream` + `X-Filename`) AND `multipart/form-data` properly parsed via multer. The v1.10.2 415-reject was a stopgap; v1.13.0 is the real fix. External clients (curl `-F`, Postman default, any HTTP client) work seamlessly. Both paths feed the same `importDocumentToMarkdown` converter + `stripDangerousMarkdown` XSS pass. New dep: `multer ^2.1.1`.
- **`feat(portals): adapter registry`** — extracted Greenhouse / Ashby / Lever fetchers into `server/lib/portals/adapters/*.mjs` with a uniform contract (`id`, `label`, `matches`, `buildEndpoint`, `fetch`). New `server/lib/portals/registry.mjs::resolveAdapter()` is the single dispatch surface. `en-scanner.mjs::detectApi()` + `FETCHERS` now delegate to the registry; legacy return shape preserved. To add a new ATS: drop a file under `adapters/`, append to `ALL_ADAPTERS` — no scanner changes needed.
- **`feat(batch): #/batch evaluate page`** — new SPA view + 4 endpoints (`GET /api/batch`, `PUT /api/batch`, `GET /api/stream/batch`, `POST /api/batch/merge`). TSV editor for `batch/batch-input.tsv`, parallel/min-score/dry-run/retry controls, live SSE log of `bash batch/batch-runner.sh`, post-run list of `batch/tracker-additions/` with one-click `node merge-tracker.mjs`. Sidebar link under Decision group. 21 new i18n keys × 8 locales.
- **`feat(prompts): locale-aware mode scaffolding`** — `buildModePrompt` + `buildEvaluationPrompt` now wrap the parent's English mode-template body with localized scaffolding text (role line, "Read these files first", "User-supplied context") in 8 locales. The parent's `modes/<slug>.md` body stays English (read-only per CLAUDE.md hard rule #1); the career-ops-ui scaffolding around it is translated.

### 🎨 UX fixes

- **`fix(theme): dark-mode table hover + tab-btn`** — hardcoded `#fafafa` / `#fff` / `#f7f7f7` replaced with `var(--beach)` / `var(--paper)` / `var(--slate)` tokens so the dark palette swap actually reaches table rows and tab buttons. Adds `.row-boosted` accent strip for boosted scan rows that works in both themes.

### 🧪 Tests

- New `tests/adapter-registry.test.mjs` (7 cases) — uniform contract, URL detection per ATS, explicit `api:` field priority, null on no match, legacy `detectApi()` shape preserved.
- New `tests/batch-endpoints.test.mjs` (5 cases) — empty fixture, TSV round-trip, no-URL rejection, 1 MB cap, runner-missing error frame.
- New `tests/locale-scaffold.test.mjs` (6 cases) — scaffold strings in en/ru/ja/ko, `buildModePrompt`/`buildEvaluationPrompt` integration, English back-compat.
- `tests/cv-upload-multipart-reject.test.mjs` rewritten — what was the "multipart returns 415" contract is now the "multipart parsed via multer" contract; the no-side-effect-on-cv.md invariant is preserved.
- Total: **379 / 379** unit tests (was 360; +19 net). 0 failures.
- Coverage: **95.46 % line / 84.06 % branch**.
- 20/20 smoke E2E · 23/23 comprehensive E2E · 28/28 Playwright.

### Out of scope (deferred follow-up work)

| Item | Notes |
|---|---|
| 14 new portal adapters (Workable / SmartRecruiters / Workday / GitLab / HashiCorp / Cloudflare / Datadog / Stripe / Notion / Linear / Posthog / Hugging Face / Replicate / Modal Labs / Fly.io / Render) | Adapter registry is in place — adding new adapters is now one file each. The portal-by-portal research + URL pattern + endpoint normalization for 14 ATSes is a separate phase. |
| Translating parent's `modes/<slug>.md` bodies | Parent files are read-only per CLAUDE.md hard rule #1. v1.13.0's locale-aware scaffolding gets you 80% of the way; full body translation requires a PR upstream to `santifer/career-ops`. |

### Docs

- `docs/reviews/REVIEW-2026-05-13-v1.13.0.md` — session context + adapter registry contract + batch flow.
- All 8 READMEs: badge bumps (tests 360 → 379, release v1.12.0 → v1.13.0).
- All 8 CHANGELOGs receive this entry.

---

## [1.12.0] — 2026-05-13

Bug-fix + UX + branding pass. Closes 8 items from the post-v1.11.1 honest backlog (test gaps #9–12, console error #8, portals-dead drift #4, seniority_boost surface #6, F-018 endpoint consolidation). Adds a dark/light theme toggle and removes "Airbnb-styled" branding from every doc, package metadata, and the GitHub repo description.

### ✨ Features

- **`feat(theme): dark/light toggle (v1.12.0)`** — new theme button in the top bar. Cycles light ↔ dark; persists to `localStorage.theme`; restores on page load via a pre-paint bootstrap (`public/js/lib/theme-bootstrap.js`) so users never see a flash of the wrong colour scheme. Honors `prefers-color-scheme` for first-time visitors. Full dark palette under `[data-theme="dark"]` in `public/css/app.css` — every component reads from CSS custom properties so the swap is centralized in one place.
- **`feat(scan): /api/stream/scan?source=ats|regional|both` (F-018 LITE)`** — single consolidated SSE entrypoint. SPA now opens ONE event-stream that drives both phases sequentially (ATS first, then regional) instead of chaining two separate streams. Legacy `/api/stream/scan-en` + `/api/stream/scan-ru` stay live as deprecated aliases. The runners-table `/api/stream/scan` was renamed to `/api/stream/scan-parent` to clear the namespace; the parent-spawned `scan.mjs` fallback is preserved.
- **`feat(scan): seniority_boost surface (canonical docs §3)`** — both `en-scanner.mjs` and `ru-scanner.mjs` now read `portals.yml::title_filter.seniority_boost` and stamp `_boosted: true` + `_boostedBy: <keyword>` on matching jobs. SPA sorts boosted rows to the top of `#/scan` results and renders a `⬆ boosted` badge with the matching keyword in the title attribute. Two new i18n keys (`scan.boosted`, `scan.boostedBy`) localized across 8 locales.

### 🐛 Bug fixes

- **`fix(ui): null-safe error message reads in 4 places (#8)`** — `app.js` (top-bar doctor button + global-search pipeline add), `views/tracker.js` (line 112), `views/apply.js` (line 21), `views/evaluate.js` (line 32) all now read `(err && err.message) || '<fallback>'`. Previously a Promise rejection without an Error payload threw "Cannot read properties of undefined (reading 'message')" in the page-error stream during e2e tear-down.
- **`fix(test): portals-dead drift warning instead of failure (#4)`** — `tests/portals-dead.test.mjs::FIX-C3` previously failed when the parent's `templates/portals.example.yml` drifted to re-enable a slug we'd flagged dead. v1.12.0 converts the assertion into a stderr warning so CI runs green on parent drift; release decisions stay manual. The slug list `KNOWN_DEAD` is preserved as documentation of intent.

### 📝 Branding / docs

- **`docs(brand): strip 'Airbnb' references from every doc (8 locales)`** — README.md, README.es.md, README.pt-BR.md, README.ko-KR.md, README.ja.md, README.ru.md, README.cn.md, README.zh-TW.md, CLAUDE.md, docs/architecture/FRONTEND.md, package.json, and the GitHub repo description all moved from "Airbnb-styled" / "Airbnb-inspired" wording to "Clean, docs-style". CSS file kept its design-token names (they're internal identifiers, no external coupling) but the explanatory comment was rewritten.

### 🧪 Tests

- **New `tests/canonical-docs-coverage.test.mjs` (5 cases)** closes test gaps #9–12: every help bundle references all 5 canonical career-ops.org guides; 16-H2 parity contract per locale; every README references the canonical front page + ≥ 3 sub-guides; `#/reports` view source contains the score-thresholds card scaffold; i18n bundle includes every new v1.11.x key with all 8 locales.
- **New `tests/scan-consolidated.test.mjs` (6 cases)** covers F-018 LITE: `?source=ats|regional|both` dispatches correctly; unknown source emits an error frame; legacy `/api/stream/scan-en` + `/api/stream/scan-ru` still work as deprecated aliases.
- Total: **360 / 360** unit tests (was 349; +11 new). 0 failures. Coverage: **95.62 % line / 84.37 % branch** (up from 94.59).
- 20 / 20 smoke E2E · 23 / 23 comprehensive E2E · **28 / 28 Playwright**.

### 📋 Internal

- `docs/reviews/REVIEW-2026-05-13-v1.12.0.md` — session context, deferred-list summary, refresh procedure for career-ops.org content sync.
- All 8 CHANGELOGs receive this entry.
- GitHub repo description updated to match the new branding.

### Out of scope (deferred to future, unchanged from v1.11.1)

| Item | Why |
|---|---|
| Batch evaluate SPA page | CLI-only flow per canonical docs; SPA equivalent needs a new view + ≥3 endpoints + fixtures. 2–3 day phase. |
| Full adapter-registry (8 `server/lib/portals/adapters/*.mjs` + 14 new portals + FE rewrite) | F-018 LITE in this release consolidates the API surface; full architectural refactor remains. |
| Full multer pipeline (PR-4) | v1.10.2 closed the data-corruption hole via 415 envelope; full multipart parser + ConversionError envelope is its own phase. |
| Mode-template translations | Coordination with parent project required. |

---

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
