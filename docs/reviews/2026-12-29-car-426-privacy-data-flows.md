# CAR-426 — данные и приватность: карта потоков, проверка сетевых запросов, тексты по режимам

Дата проверки: 2026-12-29. Основание: решение владельца (08.12.2026) — фразу «ваши данные у вас на компьютере» можно использовать только там, где это подтверждено: для локального хранения и для режима Ollama. Код приложения в этой задаче не менялся (кроме тестов и текстов); отчёт фиксирует факты и согласованные формулировки.

## 1. Карта потоков данных (по коду)

### 1.1. Где хранятся данные

Все данные пользователя — обычные файлы в родительской папке career-ops (`CAREER_OPS_ROOT`; см. `server/lib/paths.mjs::PATHS`):

| Что | Где | Кто читает/пишет |
|---|---|---|
| Резюме | `cv.md` | `GET/PUT /api/cv`, CV Studio |
| Профиль | `config/profile.yml` | `/api/profile` |
| Two-pager / memory / career plan | `config/two-pager.yml`, `config/memory.md`, `config/career-plan.md` | соответствующие маршруты; вкладываются в каждый AI-запрос через `bundleProjectContext` |
| Трекер и пайплайн | `data/applications.md`, `data/pipeline.md` | `/api/tracker`, `/api/pipeline`, auto-pipeline |
| Отчёты, JD, подготовка | `reports/*.md`, `jds/*`, `interview-prep/*`, `networking/*`, `output/*.pdf` | профильные маршруты |
| История сканов, активность, расход токенов, статистика, задачи | `data/scan-history.tsv`, `data/last-scan.json`, `data/activity.jsonl`, `data/llm-usage.jsonl`, `data/role-stats.jsonl`, `data/follow-ups.md`, `data/assessments.tsv`, `data/outcomes/*`, `data/career-tasks.json`, `data/tracker-interesting.json` | scanner / routes |
| Конфигурация порталов | `portals.yml` | `/api/portals`, сканер |
| Ключи провайдеров | `.env` в папке родителя | `/api/config` (секреты маскируются на чтении, `SECRET_KEYS`), `scripts/init.mjs` (wizard пишет туда же) |
| Кэш геокодера | `web-ui/.cache/geocode.json` | `GET /api/geocode` (единственная запись web-ui вне родителя) |
| Настройки интерфейса | `localStorage` браузера (язык, тема, закреплённые/сохранённые поиски, prefs карты, ширина сайдбара, настройки задач) | SPA |

Секреты не пишутся в `data/activity.jsonl`: middleware `activityMiddleware` пишет только `{ts, action, target, ok, detail:null}` (`server/lib/activity-log.mjs`), отдельные маршруты добавляют короткий `detail` (причина/байты, без тел запросов), а `/api/config` маскирует `SECRET_KEYS`. Отдельного «облачного» хранилища или синхронизации у приложения нет. По умолчанию сервер слушает `127.0.0.1`; переменная `HOST` может изменить адрес привязки.

### 1.2. Что уходит в сеть

| Поток | Куда | Что именно передаётся | Когда |
|---|---|---|---|
| **LLM-провайдер (ключ в облаке)** | Anthropic `api.anthropic.com`; Google `generativelanguage.googleapis.com`; OpenAI-совместимые: OpenAI, DashScope (Qwen), OpenRouter, GitHub Models, Hermes, DeepSeek, Z.ai, Moonshot, MiniMax, Mistral, xAI, Together, Fireworks, BytePlus/Volcengine Ark; локальный Hermes — `HERMES_BASE_URL` | HTTP POST `/chat/completions` или `/v1/messages` с `Authorization: Bearer <ключ>`. В `messages[].content` — собранный промпт: `cv.md`, `config/profile.yml`, `config/memory.md`, `config/two-pager.yml`, `modes/*.md` и текст вакансии (или другой вход задачи). Токен-бюджет `CONTEXT_CAPS` (192 КБ). | Только по действию пользователя: `#/evaluate`, deep research, режимы, CV Studio, интервью, networking, career-plan, orientation, market, docs-assistant, auto-pipeline и т.п. |
| **LLM: Ollama** | `OLLAMA_BASE_URL` — задаётся явно (например, `http://localhost:11434/v1`; константа-fallback в коде — `http://localhost:11434/v1`). Без заданного `OLLAMA_BASE_URL` (`hasOllamaKey()` требует его) Ollama не считается настроенной. | Тот же промпт, тот же POST `/chat/completions`, ключ не нужен (placeholder `Bearer ollama`). Если `OLLAMA_BASE_URL` указывает на нелокальный хост — данные уйдут туда; для локального режима должен указывать на loopback. | Те же действия при `LLM_PROVIDER=ollama` (или когда Ollama — первый configured-провайдер в `AUTO_ORDER`; Ollama стоит 16-й из 18: после Anthropic … Fireworks (облачные провайдеры проверяются раньше), но перед Ark/ArkCN). |
| **Gemini subprocess** | локальный процесс `gemini-eval.mjs` → тот же Google endpoint | JD-файл в temp `output/`, промпт через скрипт родителя | `#/evaluate` при выборе Gemini `/api/auto-pipeline` |
| **Сканер вакансий** | 157 источников (152 EN + 5 RU), адреса из `portals.yml` / адаптеров | Только HTTP GET публичных API/страниц бордов (`http-json.mjs`, `fetch-timeout.mjs`). **`cv.md` и ключи туда не передаются**; в запросе — поисковые параметры из `portals.yml` (роль/регион/язык). Исключение по профилю: четыре источника с ключевыми словами в записи (`gupy`, `jobbankca`, `mycareersfuture`, `platsbanken`) при отсутствии `keywords[]`/`q` у записи читают `target_roles` (`primary[]` + `archetypes[].name`) из `config/profile.yml` и отправляют эти названия ролей как поисковые запросы; остальной профиль и CV не уходят. | `#/scan`, авто-скан по расписанию в родителе |
| **Проверка/загрузка страниц вакансий** | `safeGet` (SSRF-safe): preview пайплайна, `auto-pipeline`, CV Studio add-entry, `GET /api/liveness`, `POST /api/portals/health`, `/api/logo?domain=` | URL страницы вакансии / сайта компании; тело ответа (JD/HTML/favicon) — без CV/профиля | по клику пользователя |
| **Карта: геокодер** | `nominatim.openstreetmap.org` (или `NOMINATIM_URL`) | `q=<нормализованное место>[, <компания>]` — только локация и название компании из **вакансии**, не CV/профиль; `NOMINATIM_EMAIL`, если задан. Кэшируется в `.cache/geocode.json`. | `#/map` |
| **Карта: тайлы; шрифты UI** | браузер: OSM / CARTO (по желанию `MAP_TILE_URL`), `fonts.googleapis.com` / `fonts.gstatic.com` (Inter) | HTTP GET картинок/шрифтов; никаких данных профиля. CSP разрешает только эти источники. | при открытии приложения / `#/map` |
| **Каталог моделей OpenRouter** | `https://openrouter.ai/api/v1/models` | Публичный GET, без ключа и без данных пользователя | `#/config` (или запрос к `/api/openrouter/models`) |
| **Встроенный баг-репорт** | `github.com` (открытие предзаполненного issue) | Только после предпросмотра и подтверждения пользователя; структурные поля (версия, маршрут, UA, viewport, ошибки) со scrub-ом секретов/путей; CV/профиль/URL вакансий исключены. Автоотправки нет. | кнопка пользователя |
| **Сайт cvstart.org (отдельно от приложения)** | Не часть приложения. В текущем дереве скриптов аналитики нет (поиск по `site/src`: `yandex|metrika|analytics|gtag` — 0 совпадений). Если CAR-410 добавит Яндекс Метрику — это будет только сайт; установленное приложение её никогда не загружает и `/api/*` к ней не относится. | только страницы сайта | браузер посетителя сайта |

Отдельной телеметрии приложения нет (нет Sentry/GA/метрик-беконов в `server/` и `public/`). Серверные `console.*` пишут только служебные сообщения без тел запросов и секретов. Сканер и `safeGet` работают через DNS-pinned / SSRF-защищённый транспорт.

## 2. Проверка перехватом сети (фактический прогон)

Проверка выполнена на реальном пути `POST /api/evaluate` (двухшаговая оценка: scoring + render) с перехватом `globalThis.fetch` и временным `CAREER_OPS_ROOT` — без реальных ключей и без выхода в интернет. В коде это закреплено тестом `tests/privacy-ollama-egress.test.mjs`; ниже — снятые результаты того же сценария.

### Режим «локальное хранилище + ключ облачного провайдера» (пример: OpenRouter)

- `LLM_PROVIDER=openrouter`, `OPENROUTER_API_KEY` задан; `OLLAMA_BASE_URL` не задан.
- Снятые запросы (2 шт.: scoring и render):
  - `POST https://openrouter.ai/api/v1/chat/completions`
  - заголовки: `HTTP-Referer`, `X-Title`, `Content-Type`, `Authorization: Bearer <ключ>`
  - длина тела: 6546 / 4867 символов; в теле присутствуют маркеры `cv.md` и `config/profile.yml`.
- Вывод: текст резюме и профиля **уходит провайдеру** по HTTPS вместе с вызовом; поведение хранения/обучения — по правилам провайдера. Формулировка «CV никогда не покидает компьютер» в этом режиме неверна.

### Режим «локальное хранилище + Ollama»

- `LLM_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://127.0.0.1:11434/v1` (явно задан; без него Ollama не считается настроенной); облачные ключи не заданы.
- Снятые запросы (2 шт.: scoring и render):
  - `POST http://127.0.0.1:11434/v1/chat/completions`
  - заголовки: `Content-Type`, `Authorization: Bearer ollama` (placeholder, не секрет)
  - длина тела: 6539 / 4860 символов; маркеры `cv.md` и `config/profile.yml` присутствуют — они обрабатываются локальной моделью.
- Ни одного запроса на не-loopback хост нет; локальные чтения `/api/cv`, `/api/profile`, `/api/dashboard`, `/api/health`, `/api/config` дали 0 вызовов `fetch`.
- Дополнительно проверено тестами: при `LLM_PROVIDER=ollama` заданный облачный ключ (OpenRouter) не перебивает пин (запросы только на loopback); в режиме `auto` при заданных облачном ключе (OpenRouter) и `OLLAMA_BASE_URL` выбирается облачный провайдер; `hasOllamaKey()` ложен без `OLLAMA_BASE_URL`.
- Вывод: при `LLM_PROVIDER=ollama` и локальном `OLLAMA_BASE_URL` данные профиля не покидают компьютер в AI-запросах. Остальные внешние запросы не содержат CV: геокодер, тайлы и шрифты — только локацию/компанию или ничего; сканер отправляет поисковые параметры из `portals.yml`, а для `gupy`/`jobbankca`/`mycareersfuture`/`platsbanken` без `keywords[]` — ещё и названия ролей из `target_roles` (`config/profile.yml`), не полный профиль. Важно: `AUTO_ORDER` ставит Ollama 16-й из 18 — после Anthropic … Fireworks, но перед Ark/ArkCN; если в `.env` задан ключ Anthropic … Fireworks, нужно явно закрепить `LLM_PROVIDER=ollama`; `OLLAMA_BASE_URL` с нелокальным хостом отправит промпт туда.

### Режим «облако» (облачная версия продукта)

- В этом репозитории облачной версии нет (только локальный сервер; список ожидания/тарифы — CAR-413/CAR-414 на сайте). Проверить сетевые запросы нечего.
- Для будущего облака фразу «всё остаётся на вашем компьютере» использовать нельзя; потребуется отдельная проверка и собственный текст.

## 3. Тексты для трёх режимов (для мастера ключа CAR-416 и подвала/сайта)

Мастер выбора провайдера (CAR-416) в этом дереве ещё не реализован; ниже — готовые формулировки, которые нужно показать в момент выбора провайдера (не только в подвале сайта). Короткий вариант — для инлайн-подсказки в мастере, расширенный — для раскрывающегося блока/README.

### Режим 1 — локальное хранение + ваш ключ облачного провайдера

RU (короткий):
> Файлы — резюме, профиль, трекер и отчёты — хранятся на вашем компьютере. Когда вы запускаете живую AI-оценку, текст резюме, профиля и вакансии отправляется по HTTPS выбранному провайдеру (Anthropic, OpenRouter, OpenAI и др.) вместе с вашим ключом; там действуют его правила хранения и обучения.

EN:
> Your files — CV, profile, tracker and reports — stay on your computer. When you run a live AI action, your CV, profile and the job text are sent over HTTPS to the provider whose key you configured (Anthropic, OpenRouter, OpenAI, …) with your key; that provider's retention and training rules apply.

### Режим 2 — локальное хранение + Ollama

RU (короткий):
> Всё остаётся на вашем компьютере: файлы — локально, а живые AI-запросы идут только к вашей локальной Ollama, если задать `OLLAMA_BASE_URL` (например, `http://localhost:11434/v1`) и закрепить `LLM_PROVIDER=ollama`. Облачный провайдер не получает резюме. В режиме auto Ollama пробуется после Anthropic … Fireworks (Ark/ArkCN идут после неё); если задан ключ другого провайдера, закрепите `LLM_PROVIDER=ollama`. Сканирование вакансий, геокодер карты и шрифты по-прежнему обращаются к своим публичным серверам без вашего CV.

EN:
> Everything stays on your computer with Ollama selected: files are local, and live AI requests go only to your local Ollama when `OLLAMA_BASE_URL` is set (e.g. `http://localhost:11434/v1`) and `LLM_PROVIDER=ollama` is pinned. No cloud provider receives your CV in that mode. In auto mode Ollama is tried after Anthropic … Fireworks (Ark/ArkCN come after it); if another provider key is set, pin `LLM_PROVIDER=ollama`. Job scanning, the map geocoder and fonts still talk to their public servers without your CV.

### Режим 3 — облачная версия (если/когда появится)

RU (черновик, не публиковать до запуска и отдельной проверки):
> В облачной версии резюме, профиль, трекер и отчёты хранятся на наших серверах, а AI-запросы обрабатываются выбранным провайдером. Это не «всё на вашем компьютере»; условия хранения и удаления — в политике облачного сервиса.

EN (draft):
> In the cloud version, your CV, profile, tracker and reports are stored on our servers and AI requests are processed by the provider you choose. This is not "everything on your computer"; retention and deletion are covered by the cloud service's policy.

## 4. Сверка поверхностей с результатом проверки

| Поверхность | Что было | Что сделано/итог |
|---|---|---|
| **Лендинг cvstart.org** (`site/src/i18n/*.json`, 18 локалей) | `hero.privacy` — «Ваше CV и отклики никогда не покидают ваш компьютер»; `faq.a2` — «CV не покидает ваш компьютер»; `method.neverBody` — «всё работает локально»; `meta.desc` — «100% локально/100% local»; `promo.sub` — «почему данные остаются на вашем компьютере»; `how.1.desc` — «ничего не работает в облаке»; `features.11.desc` — «no telemetry» без уточнения; плитка `StatsBar.astro` — «100% Local-first»; `prov.lead` — «fully local via Ollama» | Все ключи обновлены во всех 18 локалях: файлы хранятся на компьютере, живые AI-вызовы идут настроенному провайдеру, а с выбранной локальной Ollama остаются на машине — без абсолютных «никогда»; `meta.desc` и плитка `StatsBar` больше не заявляют «100%»; `faq.a3` прямо говорит, что промпт с CV и профилем уходит настроенному провайдеру (или локальной Ollama), и что привязка к `127.0.0.1` — по умолчанию (`HOST` меняет); `features.11.desc` и `method.neverBody` говорят «no app telemetry» (сайт отдельно); `prov.lead` — «local Ollama endpoint». Зафиксировано тестом `tests/privacy-copy-honesty.test.mjs`. |
| **README ×18** | Абсолютного обещания «CV никогда не покидает компьютер» в README не было; описания локального хранения и отсутствия телеметрии корректны | В каждый README добавлен раздел «Privacy: what stays on your computer, what goes to an AI provider» (локализованный): локальное хранение (привязка `127.0.0.1` — по умолчанию, `HOST` меняет; телеметрии приложения нет; журнал активности — метаданные действий), облачный ключ → провайдер получает CV/профиль, Ollama → только при явно заданном `OLLAMA_BASE_URL` (пример `http://localhost:11434/v1`) и `LLM_PROVIDER=ollama`, иначе авто-порядок предпочитает облако; прочие запросы (сканер/геокодер/тайлы/шрифты), отдельность сайта cvstart.org; для сканера прямо назван фолбэк `target_roles` из `config/profile.yml` у `gupy`/`jobbankca`/`mycareersfuture`/`platsbanken` (уходят только названия ролей, не CV, не ключи); тест закрепляет только AI-исходящие, полная карта — в этом отчёте. Тест проверяет токены Ollama/Nominatim/cvstart.org/localhost-URL/`LLM_PROVIDER=ollama`/`HOST`/`target_roles` во всех 18 README. |
| **Карточка Product Hunt** | В репозитории есть только embed-карточка с теглайном «The open-source job search command center» — обещаний о приватности нет | Менять не нужно. Для внешнего текста карточки Product Hunt нельзя использовать «your CV never leaves your computer» без оговорки про облачный ключ; безопасная формулировка: «Open-source job-search command center that runs on your machine — local files, local Ollama option, or your own AI provider key». |
| **Страница сравнения (CAR-424, `site/src/lib/compare.ts` + `Compare.astro`)** | Строка «Where your data lives» = «Your machine»; «Self-hosted / works offline» = Yes | Строка о месте хранения верна: файлы хранятся на вашей машине (подтверждено картой). «Works offline» верно для локальной работы/оценки с Ollama; сканирование, геокодер и облачный AI требуют сети — в отчёте зафиксировано; абсолютных обещаний приватности в таблице нет. |
| **Яндекс Метрика на cvstart.org (CAR-410)** | В текущем дереве скрипта аналитики нет; сайт отдельный от приложения | Тексты явно разделяют: приложение не отправляет телеметрию и не загружает сайтовую аналитику; если CAR-410 добавит Яндекс Метрику, она относится только к страницам cvstart.org. |
| **Мастер ключа (CAR-416)** | В дереве отсутствует | Тексты трёх режимов готовы (раздел 3); показ в мастере при выборе провайдера — задача CAR-416; код приложения в CAR-426 не менялся по условию задачи. |

## 5. Замечено вне скоупа этой правки (для отдельной задачи)

При сверке нашлись формулировки в `docs/help/*.md` (и их копиях `site/src/content/help/*.md`), которые тоже стоит уточнить в отдельной задаче, чтобы не тащить 18-локалевый прогон help-бандлов в CAR-426:

- `docs/help/en.md:61` (родительский принцип data sovereignty) — «`cv.md`, `config/profile.yml`, `data/`, `reports/`, `interview-prep/` never leave your laptop unless you explicitly push them»: с облачным ключом это не так — CV уходит провайдеру при живом AI-вызове.
- `docs/help/en.md:2498` (§29, манифест) — «everything runs locally»: верно для файлов/приложения, но не для облачного AI-вызова.
- `docs/help/en.md:2588` (§33, «Data and privacy» про карту) — «The map is the only view that talks to outside services»: на деле к внешним сервисам обращаются также AI-провайдер, сканер, проверка вакансий и `#/logo`; фразу стоит сузить до «the map is the only view that sends posting locations to a third-party geocoder».
- В `#/cv-studio` формулировка «two of which never leave your browser» корректна: диагностика и privacy-mask считаются в браузере, а humanize/tailor — серверные AI-вызовы.

## 6. Воспроизведение

```bash
node --test tests/privacy-ollama-egress.test.mjs
node --test tests/privacy-copy-honesty.test.mjs
```

- `tests/privacy-ollama-egress.test.mjs` — 6 тестов: Ollama-режим (только loopback), локальные чтения без `fetch`, облачный ключ OpenRouter (CV/профиль уходят провайдеру), пин `LLM_PROVIDER=ollama` против заданного облачного ключа, `auto` предпочитает облако при обоих ключах, `hasOllamaKey()` ложен без `OLLAMA_BASE_URL`.
- `tests/privacy-copy-honesty.test.mjs` — 8 тестов: тексты лендинга во всех 18 локалях, отсутствие абсолютных обещаний и «100%» (включая плитку StatsBar), секция и контракт Ollama в README ×18, раскрытие фолбэка `target_roles` из `config/profile.yml` в сканере и запрет фразы «no CV or profile» в EN README.
