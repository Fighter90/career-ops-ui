# CAR-424 — Страница сравнения «CVStart против Teal, Huntr, Simplify и career-ops»: факты, структура и тексты

- **Статус:** исследование и дизайн подготовлены; **код продукта, лендинг и тесты не менялись** — структура, тексты и таблица фактов на согласование владельцу
- **Issue:** CAR-424 (связаны CAR-417, CAR-408, CAR-399, CAR-402, CAR-382)
- **Дата проверки фактов:** 2026-12-29
- **Проверено read-only:** текущее дерево `web-ui` (`site/`, README, help, NOTICE, CAR-425) и официальные страницы вендоров (цены, справка, политики конфиденциальности); сторонние обзоры как источник фактов не использовались
- **Важно о числе локалей:** в тексте issue упомянуты «19» языков — исторически; в текущем дереве их **18** (украинский удалён в v1.271.35): `site/src/generated/facts.json::locales = 18`

## 0. Короткий вывод

1. **Цены из issue подтверждены официальными страницами на 2026-12-29**, но у вендоров есть и другие тарифные периоды, которые нужно показать честно:
   - **Teal:** бесплатный план; Teal+ — **$13/неделя, $29 за 30 дней, $79 за 90 дней** ([T-01]).
   - **Huntr:** бесплатно до **100** отслеживаемых вакансий; Pro — **$40/мес**, **$90 за 3 мес** ($30/мес), **$160 за 6 мес** ($26,66/мес) ([H-01]).
   - **Simplify:** трекер, матчи и базовое автозаполнение Copilot бесплатны; Simplify+ — **$19,99/неделя, $39,99/мес, $89,99 за 3 мес**; цены App Store/пробных предложений могут отличаться ([S-01], [S-02]).
   - **career-ops:** бесплатно, MIT; оплачиваются только собственные ИИ-вызовы (ключ/подписка пользователя), если он их включает ([P-01]).
2. **Где конкуренты сильнее (обязательно сказать прямо):** браузерные расширения и мобильные приложения у Teal, Huntr и Simplify есть, у CVStart и career-ops — нет; у Huntr и Simplify есть автозаполнение форм (у Simplify ещё и Autopilot с автоматической отправкой заявок), у веб-интерфейса CVStart автозаполнения нет — только чек-лист, а form-fill живёт в CLI-родителе через Playwright MCP ([C-04], [T-04], [H-04], [S-04], [S-05]).
3. **Где CVStart отличается:** MIT и открытый код, данные на машине пользователя, нет аккаунта и телеметрии, выбор своего LLM-провайдера (или ручной режим без ключа), 157 источников вакансий (152 EN + 5 RU) и 18 языков интерфейса из `facts.json`, без тарифных лимитов на прогоны ([C-01], [C-02]).
4. **Структура:** хаб `/vs/` + четыре страницы `/vs/teal/`, `/vs/huntr/`, `/vs/simplify/`, `/vs/career-ops/`; у каждой — таблица, блок «где конкурент сильнее», источники с датой проверки, FAQ и CTA. Блок про career-ops — с явным дисклеймером «not affiliated with career-ops / santifer» и объяснением «терминальный инструмент против веб-интерфейса».
5. **Переводы:** не размазывать на 18 локалей. Рекомендация: на старте **EN + RU** (канонический EN, RU — владелец/рынок и README.ru), остальные языки — только по данным Search Console/спросу. В текущем сайте `check-i18n.mjs` требует полной паритетности ключей во всех 18 JSON, поэтому тексты сравнения должны жить в отдельном контенте только для опубликованных локалей, а не в общих `site/src/i18n/*.json`.
6. **Product Hunt:** готовы варианты теглайна/описания/первого комментария и спецификация картинки-таблицы 1270×760 (плюс OG 1200×630) — см. §5. Все числа в тексте подставляются из единого источника (`facts.json` сейчас, CAR-408 — после его появления).
7. **Ничего не запушено и не задеплоено; код не менялся** — это дизайн-документ для согласования (§7 — вопросы владельцу).

---

## 1. Что уже есть в репозитории и что это значит для задачи

| Что | Где | Вывод для CAR-424 |
|---|---|---|
| Лендинг на Astro, 18 локалей, статическая сборка | `site/`, `site/src/i18n/locales.ts`, `site/src/pages/*` | Новые страницы — статические Astro-маршруты; hreflang/сайтмап уже автоматические для зарегистрированных локалей |
| Существующий блок сравнения на главной | `site/src/lib/compare.ts`, `site/src/components/Compare.astro` | Уже сравнивает `career-ops-ui` с **Jobscan, Teal, Huntr, Rezi**; `CHECKED_ON = '2026-10-30'`; у Teal/Huntr те же цены `$29/mo` и `$40/mo`, но дата проверки устарела на 2 месяца, а Simplify и career-ops в блоке нет. Нельзя оставлять на сайте две разные даты/цены одних и тех же вендоров |
| Единый источник чисел сайта | `site/src/generated/facts.json` (генерируется `site/scripts/sync-assets.mjs`) | `version 1.271.82`, `adapters 157` (`adaptersEn 152`, `adaptersRu 5`), `locales 18`, `providers 18`, `tests 9992`, `buildDate 2026-12-29`. Числа CVStart в текстах брать только отсюда (или из будущего единого JSON CAR-408), не хардкодить |
| Сайтовые i18n-словари | `site/src/i18n/*.json`, `site/scripts/check-i18n.mjs` | Гейт требует одинаковый набор ключей во **всех 18** словарях. Нельзя добавлять ключи сравнения в общий словарь, если переведены только EN/RU |
| Маршрутизация страниц | `site/src/i18n/locales.ts` (`type Page = '' \| 'help' \| 'methodology' \| 'license' \| 'changelog'`), `site/src/components/Header.astro`, `Footer.astro`, `LangSwitcher.astro`, `Seo.astro` | Для `/vs/*` понадобится отдельный тип/регистр; `Seo.astro` уже умеет `canonicalPath` и отключает hreflang на подстраницах (нужно решить, как быть с hreflang для `vs` — см. §4) |
| Проверка собранного `dist` | `site/scripts/check-dist.mjs` | Сейчас проверяет один `<h1>` и вес только для `help`/`changelog`; для `/vs/*` нужно расширить проверку (≥1 `<h1>`, бюджет страницы) |
| OG-картинка | `site/scripts/generate-og.mjs` | Генерирует только общий `og-default.png` 1200×630; для хаба/страниц сравнения нужна отдельная картинка или отдельный шаблон |
| Дисклеймер и имя | `README.md` строка 8: `_Unofficial UI — not affiliated with or endorsed by career-ops / santifer._`; `NOTICE.md`; бренд сайта сейчас `career-ops-ui`, домен `cvstart.org` | В issue продукт назван **CVStart**, но в дереве ещё идёт старое имя; до CAR-417/CAR-399 не хардкодить имя в новых текстах — использовать бренд-константу/единое решение |
| Справка о разнице CLI и UI | `docs/help/en.md` → таблица «career-ops vs career-ops-ui (this app)» | Готовый проверенный источник формулировок для блока про career-ops (§3) |
| Импорт/экспорт трекера | `docs/reviews/2026-12-29-car-425-import-wizard-design.md` | В веб-интерфейсе есть импорт CSV трекера (CAR-181), экспорта из UI пока нет; у родителя — `import-tracker.mjs` и `query --csv` |

---

## 2. Таблица фактов (проверено 2026-12-29)

### 2.1 Сводная матрица

Обозначения: **Да** / **Нет** / **Частично** / **Не заявлено** (не найдено в проверенных официальных материалах) / **Не проверено**. В каждой ячейке — ссылка на утверждение из реестра §2.2, где указаны источник и дата проверки.

| Параметр | CVStart (career-ops-ui) | Teal | Huntr | Simplify | career-ops (родитель) |
|---|---|---|---|---|---|
| **Цена** | **$0**, MIT; ИИ-провайдер оплачивается отдельно пользователем (ключ/подписка) или ручной режим [C-01] | Free Forever; **Teal+ $13/нед, $29/30 дней, $79/90 дней** [T-01] | Free (до **100** вакансий); **Pro $40/мес, $90/3 мес ($30/мес), $160/6 мес ($26,66/мес)** [H-01] | Free (матчи, Copilot-автозаполнение, трекер); **Simplify+ $19,99/нед, $39,99/мес, $89,99/3 мес**; App Store/пробные цены могут отличаться [S-01][S-02] | **$0**, MIT; оплата только за собственные ИИ-вызовы у выбранного провайдера/CLI [P-01] |
| **Где хранятся данные** | Локально на вашей машине (`cv.md`, `data/`, `reports/`), один пользователь, loopback; без облачного аккаунта и телеметрии; при live-ИИ контекст уходит выбранному провайдеру [C-02] | Облако вендора (США), аккаунт; собирает резюме, письма, трекер [T-03] | Облако вендора, аккаунт; «secured servers», сторонние сервисы хранения [H-03] | Облако вендора (США и провайдеры), аккаунт; профиль, резюме, трекер [S-03] | Локально на вашей машине, не hosted-сервис, без облачных аккаунтов [P-02] |
| **Нужен ли терминал** | **Да для установки/запуска** (Node ≥18 + checkout родителя, `npm start` / `bin/start.sh`), затем работа в браузере [C-03] | Нет — веб-приложение + расширения/приложение [T-05] | Нет — веб-приложение + расширение/приложение [H-05] | Нет — веб-приложение + расширение/приложение [S-06] | **Да** — запускается как slash-команды в AI coding CLI (Claude Code, Codex, OpenCode и др.) [P-03] |
| **Автозаполнение форм** | **Нет в веб-интерфейсе**: «Apply helper» выдаёт чек-лист; form-fill — только в CLI-родителе через Playwright MCP, без отправки [C-04] | **Не заявлено** как автозаполнение в проверенных официальных материалах; расширение сохраняет вакансии; политика упоминает ИИ-помощь с заявкой [T-06] | **Да** — Job Application Autofill через Chrome-расширение; бесплатный план включает безлимитное автозаполнение [H-04] | **Да** — Copilot автозаполняет поддерживаемые поля для проверки и ручной отправки, бесплатно; Simplify+ добавляет Autopilot с автоматической отправкой [S-04][S-05] | **Да** в CLI: `/career-ops apply` через Playwright MCP; никогда не отправляет заявку сам — жмёт пользователь [P-04] |
| **Адаптация резюме / сопроводительные письма** | **Да** через пайплайн родителя: оценка против CV, адаптированный CV в PDF, cover letter; проверка фактов/заземление; live-ИИ нужен ключ/CLI или ручной промпт [C-05] | **Да**; бесплатно база/лимиты (Top-5 ключевых слов, базовая аналитика, 5 кредитов на буллеты, 2 на summary, 2 на cover letter), Teal+ — безлимит [T-02] | **Да**; бесплатно 2 адаптированных резюме и 2 application packet, Pro — безлимитные ИИ-резюме и письма [H-02] | **Да**; бесплатно ручной конструктор/импорт/редактирование/экспорт и лимиты MCP (3 правки резюме/3 адаптации в день), Simplify+ — ИИ-адаптация, генерация и обратная связь [S-02][S-07] | **Да** — родитель генерирует адаптированные PDF-резюме и черновики писем/ответов [P-05] |
| **Трекер: импорт / экспорт** | Локальные Markdown/YAML; **импорт CSV трекера — да** (CAR-181); экспорта из UI пока нет (CAR-425), у родителя — CLI `query --csv` [C-06] | **Экспорт — да** (Menu → Export Report, данные трекера); импорт CSV в проверенных материалах не описан [T-07] | **Экспорт — да**: ZIP с CSV (Job/Activity/Profile/Contacts) + выгрузка Metrics (Job Title, Company, Created at, List, Source); импорт CSV в проверенных материалах не описан [H-06][H-08] | **Импорт и экспорт CSV — да** (Options → Import CSV / Export CSV / Export CSV by applied date; обязательны Position Title и Company; без автосинхронизации) [S-08] | Локальные файлы; у родителя есть `import-tracker.mjs` и CLI `query --csv`, UI-экспорта нет [P-06] |
| **Браузерное расширение / мобильное приложение** | **Нет** (в репозитории только веб-приложение и CLI-родитель) [C-07] | **Да**: расширения Teal Pro (Chrome/Edge/Firefox/Safari) и Job Search Companion (Chrome), iOS-приложение [T-04] | **Да**: Chrome-расширение, iOS- и Android-приложения [H-03][H-05] | **Да**: расширение Copilot (Chrome; Safari на iPhone по справке), iOS-приложение [S-06] | **Нет** в проверенных материалах: локальный CLI и Go-дашборд, расширение/мобильное приложение не заявлены [P-07] |
| **Открытый исходный код** | **Да**, MIT [C-01] | Не опубликован как open source: проприетарный SaaS, открытая лицензия/исходники на официальных страницах не предложены [T-08] | Не опубликован как open source: проприетарный SaaS, открытая лицензия/исходники на официальных страницах не предложены [H-07] | Не опубликован как open source: проприетарный SaaS, открытая лицензия/исходники на официальных страницах не предложены [S-09] | **Да**, MIT; имя и бренд дополнительно регулируются Trademark Policy [P-01][P-08] |

### 2.2 Реестр утверждений (источник + дата проверки для каждой строки)

Дата проверки у всех строк ниже — **2026-12-29**. Для внутренних ссылок дата — дата текущего дерева; для внешних — дата фактического получения официальной страницы.

#### CVStart (career-ops-ui)

| ID | Утверждение | Источник | Дата |
|---|---|---|---|
| C-01 | Бесплатно, MIT; платных тарифов нет; ИИ-вызовы оплачиваются пользователем у выбранного провайдера/CLI | `README.md`, `LICENSE`, `NOTICE.md`; `.claude/PROJECT-CONTEXT.md` (no telemetry, no cloud accounts) | 2026-12-29 |
| C-02 | Данные локальные: `cv.md`, `config/`, `portals.yml`, `data/`, `reports/`, `interview-prep/`, `modes/`; один пользователь, loopback; без облачного аккаунта и телеметрии; live-ИИ отправляет контекст выбранному провайдеру | `README.md`, `docs/PROJECT.md` (single-tenant, loopback), `.claude/PROJECT-CONTEXT.md` (single-tenant, loopback-by-default, no telemetry, no cloud accounts), `docs/help/en.md` (career-ops vs UI, data files) | 2026-12-29 |
| C-03 | Для установки/запуска нужен терминал и Node ≥18 + checkout `career-ops`; `npm start` / `bash bin/start.sh`; затем браузер `127.0.0.1:4317`; часть функций делегируется CLI-родителю | `README.md`, `package.json`, `bin/start.sh`, `docs/help/en.md` | 2026-12-29 |
| C-04 | В веб-интерфейсе автозаполнения форм нет: Apply helper даёт чек-лист; form-fill остаётся в `/career-ops apply` через Playwright MCP в CLI и не отправляет заявку без пользователя | `README.md` (строки о form-fill и Apply helper), `docs/help/en.md` (таблица «career-ops vs career-ops-ui», §14) | 2026-12-29 |
| C-05 | Адаптация резюме и cover letter есть через пайплайн родителя (оценка, `generate-pdf`, PDF-резюме, письма); live-ИИ требует ключ/провайдера, без ключа — ручной промпт | `README.md`, `docs/help/en.md` (режимы `oferta`, `pdf`, гейт фактов) | 2026-12-29 |
| C-06 | Импорт CSV трекера в UI есть (CAR-181: dry-run, предпросмотр, подтверждение); экспорта CSV из UI нет; у родителя — `query --csv`; данные — обычные Markdown/YAML | `docs/help/en.md` §«Import another tracker's CSV (v1.262.0)», `docs/reviews/2026-12-29-car-425-import-wizard-design.md` (§1.2, §1.4) | 2026-12-29 |
| C-07 | Браузерного расширения и мобильного приложения у web-ui нет (в репозитории только `server/`, `public/` SPA и документация) | дерево репозитория (read-only) | 2026-12-29 |
| C-08 | Дисклеймер: «Unofficial UI — not affiliated with or endorsed by career-ops / santifer.» | `README.md` строка 8, `NOTICE.md` (third-party names used nominatively) | 2026-12-29 |

#### career-ops (родитель)

| ID | Утверждение | Источник | Дата |
|---|---|---|---|
| P-01 | Бесплатно и open source (MIT); FAQ: «free and open source, and for the candidate it always will be»; лицензия MIT | https://github.com/Fighter90/career-ops — README (License & Trademark, FAQ) | 2026-12-29 |
| P-02 | Локальный инструмент, не hosted-сервис; данные и CV на машине пользователя, отправляются выбранному ИИ-провайдеру; в README есть ссылка на waitlist веб-версии `career-ops.org/waitlist` | https://github.com/Fighter90/career-ops — README (Disclaimers, Quickstart) | 2026-12-29 |
| P-03 | Работает как slash-команды в AI coding CLI (Claude Code, Codex, OpenCode, Gemini/Antigravity и др.); нужен терминал/CLI | https://github.com/Fighter90/career-ops — README (FAQ «What is career-ops?», Tech Stack, Supported CLIs) | 2026-12-29 |
| P-04 | Автоподачи нет: «filter, not a spray-and-pray auto-applier… drafts and fills; it never submits. You press Submit»; form-fill — через Playwright MCP | https://github.com/Fighter90/career-ops — README (FAQ «Does career-ops auto-apply?»); `README.md` проекта (form-fill via Playwright MCP); `docs/help/en.md` | 2026-12-29 |
| P-05 | Адаптирует CV, генерирует PDF-резюме (`generate-pdf.mjs`), черновики ответов; в веб-интерфейсе — cover letter режим | https://github.com/Fighter90/career-ops — README (About, FAQ); `README.md`, `docs/help/en.md` | 2026-12-29 |
| P-06 | Данные — локальные Markdown/YAML; CLI-импорт трекера `import-tracker.mjs` и экспорт `query --csv` (не UI) | `docs/reviews/2026-12-29-car-425-import-wizard-design.md` (§1.3–1.4, проверено по родителю); https://github.com/Fighter90/career-ops — README (data layout) | 2026-12-29 |
| P-07 | Браузерное расширение и мобильное приложение не заявлены: продукт — CLI + Go TUI-дашборд + генерация PDF | https://github.com/Fighter90/career-ops — README (Tech Stack, About) | 2026-12-29 |
| P-08 | Имя и бренд «career-ops» регулируются Trademark Policy (nominative/community use, commercial naming reserved) | https://github.com/Fighter90/career-ops — README (License & Trademark, TRADEMARK.md ссылка) | 2026-12-29 |

#### Teal

| ID | Утверждение | Источник | Дата |
|---|---|---|---|
| T-01 | Free Forever; Teal+ $13/7 дней ($1,85/день), $29/30 дней ($0,96/день), $79/90 дней ($0,87/день); отмена/смена плана в любой момент, карта не нужна для старта | https://www.tealhq.com/pricing | 2026-12-29 |
| T-02 | Free vs Teal+: безлимитный трекинг на обоих; Free — 10 шаблонов, Top-5 ключевых слов, базовая аналитика, 1 email-шаблон, 5 кредитов на буллеты, 2 на summary, 2 на cover letter; Teal+ — безлимитные шаблоны/ключевые слова/аналитика/ИИ-кредиты/Design Mode | https://www.tealhq.com/pricing | 2026-12-29 |
| T-03 | Аккаунт и облачное хранение Career Content (резюме, письма, описания вакансий, заметки, трекер) на серверах в США; собирает usage/device/cookies, сторонние ИИ-провайдеры | https://www.tealhq.com/privacy-policy (Last Updated: December 20, 2026) | 2026-12-29 |
| T-04 | Расширения Teal Pro (Chrome, Edge, Firefox, Safari) и Teal — Job Search Companion (Chrome); iOS-приложение (разделы политики про iOS, версия 0.3.2) | https://www.tealhq.com/privacy-policy | 2026-12-29 |
| T-05 | Работа через веб-приложение `app.tealhq.com` (+ расширения/приложение), терминал не требуется | https://www.tealhq.com/pricing (Sign up / Log in), https://www.tealhq.com/privacy-policy | 2026-12-29 |
| T-06 | Автозаполнение форм не заявлено в проверенных материалах: в справке трекера расширение сохраняет вакансии (Save Job), в политике упоминается обработка страницы заявки/вопросов/документов, когда пользователь просит Teal помочь с заявкой | https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications, https://www.tealhq.com/privacy-policy | 2026-12-29 |
| T-07 | Экспорт данных трекера: Menu → Export Report; импорт CSV в проверенных официальных материалах не описан | https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications («Export your data») | 2026-12-29 |
| T-08 | Открытая лицензия/исходники продукта на официальных страницах не предложены (проприетарный SaaS) | https://www.tealhq.com/pricing, https://www.tealhq.com/privacy-policy | 2026-12-29 |
| T-09 | Трекер: стадии Bookmarked → Applying → Applied → Interviewing → Negotiating → Accepted; закрытые Withdrawn/Not Selected/No Response/Archived; поля включают зарплату, дату сохранения/отклика, follow-up, заметки, контакты, резюме | https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications | 2026-12-29 |

#### Huntr

| ID | Утверждение | Источник | Дата |
|---|---|---|---|
| H-01 | Free: до 100 вакансий, 2 job tailored resume, 2 application packet, безлимит базовых резюме, бесплатный PDF-экспорт, базовые matching/scoring/insights, безлимитные контакты и автозаполнения, Chrome Job Clipper, Map View; Pro: **$40/мес**, **$90/3 мес** ($30/мес), **$160/6 мес** ($26,66/мес), безлимитный трекинг и ИИ-генерации | https://huntr.co/pricing | 2026-12-29 |
| H-02 | Pro добавляет безлимитные AI resume generations, AI job-tailored resumes, AI cover letters, advanced matching/scoring/insights; отмена в любой момент, данные остаются доступными | https://huntr.co/pricing (FAQ) | 2026-12-29 |
| H-03 | Данные — облачный аккаунт Huntr; «stored on secured servers», привлекаются сторонние сервисы хранения/аутентификации/AI; мобильные приложения iOS и Android | https://huntr.co/privacy (Last Modified: February 8, 2024), https://huntr.co/mobile | 2026-12-29 |
| H-04 | Job Application Autofill через Chrome-расширение: заполняет формы одним кликом; бесплатный план включает «Unlimited Application Autofills» | https://huntr.co/pricing (feature list + Free column), https://huntr.co/product/job-application-autofill (ссылка в навигации pricing) | 2026-12-29 |
| H-05 | Chrome-расширение Huntr Job Search Tracker; мобильные приложения App Store/Google Play; веб-аккаунт (терминал не нужен) | https://huntr.co/pricing (Chrome Extension), https://huntr.co/mobile | 2026-12-29 |
| H-06 | Экспорт: Download My Data → ZIP с несколькими CSV (Job Data, Activity Data, Profile Data, Contacts Data, и др.); Metrics → Jobs экспорт Job Title, Company, Created at date, List, Source | https://help.huntr.co/en/articles/11757717-download-export-your-board | 2026-12-29 |
| H-07 | Открытая лицензия/исходники продукта на официальных страницах не предложены (проприетарный SaaS) | https://huntr.co/pricing, https://huntr.co/privacy | 2026-12-29 |
| H-08 | Импорт CSV в проверенных официальных материалах не описан: в справке — добавление вручную и сохранение через расширение; отдельного CSV-импорта не найдено | https://help.huntr.co/en/articles/11757717-download-export-your-board, поиск по help.huntr.co | 2026-12-29 |

#### Simplify

| ID | Утверждение | Источник | Дата |
|---|---|---|---|
| S-01 | Simplify+ (стандартный веб-план, без налогов): **$19,99/нед**, **$39,99/мес**, **$89,99/3 мес**; продление автоматически; цены App Store/акции/пробные периоды (например, 3 дня за $2,97) могут отличаться; отмена через биллинг | https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing («Plan prices and renewal») | 2026-12-29 |
| S-02 | Бесплатно: поиск/матчи, Copilot-автозаполнение поддерживаемых полей (с ручной отправкой), ручной Resume Builder (создание/импорт/редактирование/экспорт), трекер и Gmail-интеграция; лимиты MCP (25 поисков, 40 деталей, 3 правки резюме, 3 адаптации, 2 загрузки, 70 действий в день); Autopilot — бесплатные кредиты за просмотр 5 матчей в день. Simplify+: ИИ-адаптация резюме, cover letters, AI Email, referral connections, аналитика, Autopilot 100 кредитов/нед, без фиксированных дневных лимитов MCP | https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing, https://simplify.jobs/ (FAQ) | 2026-12-29 |
| S-03 | Облачный аккаунт; данные обрабатываются/хранятся в США и у провайдеров; политика (обновлена 17.12.2026) допускает использование данных сервиса для обучения собственных ИИ-систем, кроме email, данных расширения и добровольной self-identification | https://simplify.jobs/privacy (Last updated December 17, 2026) | 2026-12-29 |
| S-04 | Copilot: автозаполнение поддерживаемых полей формы приложения с проверкой перед ручной отправкой; бесплатно; расширение Copilot (Chrome; Safari на iPhone по справке) | https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing, https://simplify.jobs/ (FAQ) | 2026-12-29 |
| S-05 | Autopilot (Simplify+): заполняет и **отправляет** выбранные пользователем заявки без шага проверки; 100 кредитов/нед, 1 кредит за успешную отправку; бесплатные кредиты за просмотр матчей | https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing («Autopilot and credits») | 2026-12-29 |
| S-06 | Веб-приложение + расширение + iOS-приложение (в т.ч. Copilot в Safari на iPhone); подписка общая для web/расширения/iOS; терминал не нужен | https://simplify.jobs/ (FAQ), https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing, https://simplify.jobs/privacy | 2026-12-29 |
| S-07 | Адаптация резюме: бесплатно ручной редактор и лимитированные ИИ-правки через MCP; Simplify+ — ИИ-генерация, адаптация и обратная связь, черновики cover letters и ответов | https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing | 2026-12-29 |
| S-08 | Трекер: Import CSV (обязательны Position Title и Company; опционально Location, Job Type, Status, Notes, Job Posting Link, Application Date; импорт не отправляет заявки и не создаёт автосинхронизацию) и Export CSV / Export CSV by applied date | https://help.simplify.jobs/articles/2140179-use-the-job-tracker | 2026-12-29 |
| S-09 | Открытая лицензия/исходники продукта на официальных страницах не предложены (проприетарный SaaS) | https://simplify.jobs/, https://simplify.jobs/privacy, https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing | 2026-12-29 |

### 2.3 Что НЕ подтверждено (не публиковать как факт)

- Точные имена CSV-колонок и разделители экспортов Teal и Huntr (импорт/экспорт вендоров; также отмечено в CAR-425).
- Поддержка CSV-импорта у Teal и Huntr — в проверенных официальных материалах не описана; писать «не документировано в официальной справке», а не «нет».
- Наличие Android-приложения Teal (подтверждён только iOS) и точный набор мобильных функций Teal/Huntr/Simplify.
- Региональные цены, скидки, пожизненные тарифы, промо-предложения — кроме прямо указанных на официальных страницах (у Simplify+ есть оговорка о возможных отличиях App Store/пробных периодов).
- Юридические формулировки вроде «данные не используются для обучения» без оговорок: у Teal и Huntr политики разные, у Simplify есть отдельная секция об обучении; в таблице фиксируем только то, что явно написано в политике на дату проверки, и перепроверяем при обновлении.
- Любые рейтинги, отзывы, число пользователей, «лучше/хуже» — не используем как факты.

### 2.4 Честные акценты: где конкуренты сильнее и где мы

**Сильнее у конкурентов (писать прямо на каждой странице):**

- **Браузерные расширения и мобильные приложения:** Teal, Huntr, Simplify — да; у CVStart и career-ops нет ([T-04], [H-03]/[H-05], [S-06], [C-07], [P-07]).
- **Автозаполнение форм:** Huntr (бесплатно, безлимитно) и Simplify (Copilot бесплатно) заполняют формы в браузере; у CVStart в вебе этого нет ([H-04], [S-04], [C-04]).
- **Автоматическая отправка:** Simplify+ Autopilot заполняет и отправляет выбранные заявки без шага проверки (100 кредитов/нед); у CVStart/career-ops автоотправки нет принципиально ([S-05], [P-04]).
- **Порог входа:** Teal/Huntr/Simplify работают из браузера без установки и терминала; CVStart требует Node + checkout родителя + терминал для запуска ([C-03], [T-05], [H-05], [S-06]).
- **Готовые облачные «удобства»:** шаблоны/дизайны резюме, интервью-трекеры, контакты, метрики, Gmail-интеграция (Teal/Huntr/Simplify — по своим официальным страницам), ИИ-письма и реферальные связи Simplify+. У Teal — стадии трекера Bookmarked → Applying → Applied → Interviewing → Negotiating → Accepted и поля зарплаты/follow-up/контактов [T-09].

**Сильнее у CVStart (честно и проверяемо):**

- **Бесплатно и открыто:** MIT, без подписки и тарифных лимитов; конкурентами открытая лицензия не предложена ([C-01], [T-08], [H-07], [S-09]).
- **Данные у пользователя:** локальные файлы, без аккаунта и телеметрии; у конкурентов — облачный аккаунт вендора ([C-02], [T-03], [H-03], [S-03]).
- **Свой ИИ-провайдер:** 18 провайдеров в приложении и ручной режим без ключа; не привязано к одному вендору ([C-05], `facts.json::providers=18`).
- **Широкий охват источников и языков:** 157 источников (152 EN + 5 RU), 18 языков интерфейса, карта вакансий и commute-фильтр (`facts.json`, README).
- **Прозрачный пайплайн:** оценка по рубрике, гейт фактов при генерации CV, никакой автоотправки; всё хранится в читаемых Markdown/YAML.

---

## 3. Блок про career-ops (черновик, до публикации сверить с CAR-417)

**Правила блока:**

1. На странице `/vs/career-ops/` блок идёт **до таблицы**; на всех страницах `/vs/*` в футере — короткая строка дисклеймера.
2. Обязательна точная фраза дисклеймера из README: **«Unofficial UI — not affiliated with or endorsed by career-ops / santifer.»** (в локализованной версии — с сохранением смысла и имён).
3. Не писать «официальный интерфейс», «мы и есть career-ops», «наш career-ops», не намекать на партнёрство/одобрение; «career-ops» — только имя родительского проекта в номинативном употреблении.
4. Объяснять разницу «терминальный инструмент ↔ веб-интерфейс» честно: родитель — самостоятельный open-source продукт (CLI/AI coding CLI, MIT), CVStart — независимый веб-интерфейс над теми же локальными файлами; часть функций (form-fill, часть режимов) остаётся в CLI.
5. Финальный текст и имя продукта (`CVStart` / `career-ops-ui`) — только после проверки CAR-417 и решения по имени CAR-399; до этого использовать бренд-константу.

**Черновик EN (для `/vs/career-ops/`):**

> **CVStart vs career-ops: an interface over the same local files**
>
> career-ops is an open-source (MIT) AI job-search system that runs inside your AI coding CLI (Claude Code, Codex, OpenCode and others). It evaluates postings against your CV, generates tailored PDF résumés, drafts answers and keeps your tracker in local Markdown/YAML files. It is a terminal tool — you drive it with `/career-ops` slash commands.
>
> CVStart (career-ops-ui) is an independent, **unofficial web interface** built on top of career-ops. It reads and writes the same local files and gives you a browser workspace for scanning job boards, evaluating roles, tracking applications and reading reports. It does not replace career-ops: some workflows (such as Playwright form-fill) still run in the CLI.
>
> **Unofficial UI — not affiliated with or endorsed by career-ops / santifer.** “career-ops” is used only to refer to that project. career-ops is free and open source under the MIT License; its name and brand are governed by its own Trademark Policy.

**Черновик RU (для `/ru/vs/career-ops/`):**

> **CVStart и career-ops: интерфейс над теми же локальными файлами**
>
> career-ops — открытый (MIT) ИИ-инструмент для поиска работы, который запускается внутри AI coding CLI (Claude Code, Codex, OpenCode и другие). Он оценивает вакансии против вашего CV, генерирует адаптированные PDF-резюме, черновики ответов и хранит трекер в локальных Markdown/YAML-файлах. Это терминальный инструмент: работа с ним идёт через slash-команды `/career-ops`.
>
> CVStart (career-ops-ui) — независимый **неофициальный веб-интерфейс** поверх career-ops. Он читает и пишет те же локальные файлы и даёт браузерное рабочее пространство для сканирования вакансий, оценки, трекинга откликов и просмотра отчётов. Он не заменяет career-ops: часть сценариев (например, Playwright form-fill) по-прежнему выполняется в CLI.
>
> **Unofficial UI — not affiliated with or endorsed by career-ops / santifer.** Название «career-ops» используется только для обозначения этого проекта. career-ops распространяется бесплатно под MIT; его имя и бренд регулируются собственной Trademark Policy.

---

## 4. Структура страниц, макет и SEO

### 4.1 Карта URL

| Страница | EN | RU (если RU в первой волне) | Назначение |
|---|---|---|---|
| Хаб сравнения | `/vs/` | `/ru/vs/` | Обзорная таблица 5 колонок (CVStart, Teal, Huntr, Simplify, career-ops), карточки-ссылки на 4 страницы, дата проверки, методика/правила честности |
| Против Teal | `/vs/teal/` | `/ru/vs/teal/` | Детальное сравнение, где Teal сильнее (расширения, iOS, шаблоны, дизайн), цены Teal/Teal+, FAQ |
| Против Huntr | `/vs/huntr/` | `/ru/vs/huntr/` | Детальное сравнение, где Huntr сильнее (расширение, iOS/Android, бесплатное автозаполнение), цены Free/Pro |
| Против Simplify | `/vs/simplify/` | `/ru/vs/simplify/` | Детальное сравнение, где Simplify сильнее (Copilot, Autopilot, iOS, Gmail, MCP), цены Free/Simplify+ |
| Против career-ops | `/vs/career-ops/` | `/ru/vs/career-ops/` | Блок про career-ops из §3, «терминальный инструмент vs веб-интерфейс», честное сравнение CVStart и родителя |

Правила URL: нижний регистр, без `.html`, со слешами (как остальные страницы сайта); slug конкурента — `teal`, `huntr`, `simplify`, `career-ops`. Для локализованных страниц используется существующий префикс локали `/<slug>/` (например `/ru/vs/teal/`), чтобы не плодить второй способ адресации.

### 4.2 Макет хаба (`/vs/`)

```
┌ Header (общий) ─────────────────────────────────────────────────────┐
│ Хлебные крошки: Главная / Сравнение                                  │
│ H1: Как CVStart сравнивается с Teal, Huntr, Simplify и career-ops   │
│ Подзаголовок: 2–3 предложения «мы — бесплатный локальный open-source │
│ интерфейс; вот честная таблица, где конкуренты сильнее»             │
│ Строка: Проверено 2026-12-29 · Источники · Правила обновления        │
├ Таблица 5 колонок (горизонтальный скролл на мобильном) ─────────────┤
│ Параметры: Цена · Данные · Терминал · Автозаполнение форм ·         │
│ Адаптация резюме · Трекер импорт/экспорт · Расширение/приложение ·  │
│ Открытый код                                                        │
│ В ячейках — короткие значения + сноски-ссылки на источники         │
├ Карточки 4 конкурентов ─────────────────────────────────────────────┤
│ Teal · Huntr · Simplify · career-ops — каждая ведёт на /vs/<slug>/  │
├ «Как мы проверяем факты» (3–4 предложения + ссылка на политику) ────┤
│ CTA: попробовать локально (get-started) · GitHub                     │
└ Footer (общий, с дисклеймером) ─────────────────────────────────────┘
```

### 4.3 Макет страницы конкурента (`/vs/<slug>/`)

```
┌ Header / хлебные крошки: Сравнение / vs Teal ───────────────────────┐
│ (для /vs/career-ops/ здесь блок §3 до таблицы)                      │
│ H1: CVStart против Teal — честное сравнение                         │
│ Короткий ответ (2–3 предложения): что общего, чем отличаемся,       │
│ кому что подходит                                                    │
│ Проверено 2026-12-29 · Официальные источники                        │
├ Основная таблица (одинаковый порядок строк на всех страницах) ──────┤
├ «Где Teal сильнее» (честный список с фактами и ссылками) ───────────┤
├ «Где CVStart отличается» (факты + числа из facts.json) ────────────┤
├ Цены и что входит бесплатно/платно (таблица деталей + дата) ────────┤
├ FAQ (3–5 видимых вопросов; FAQPage JSON-LD только по видимым) ─────┤
├ Методика и правила обновления (ссылка на /vs/#methodology) ─────────┤
├ Другие сравнения: 3 ссылки на остальные /vs/<slug>/ ────────────────┤
│ CTA: запустить локально / GitHub                                     │
└ Footer (дисклеймер + ссылки на источники и «нашли ошибку») ─────────┘
```

Мобильная версия: таблица в существующем паттерне `.compare-scroll` (горизонтальный скролл, `min-width`), заголовки строк закреплены; на узких экранах допускается карточный список «параметр → значения» без потери данных. Контраст и размеры шрифтов — как в текущем `Compare.astro` (WCAG AA).

### 4.4 Заголовки и мета-теги (EN + RU, черновик)

| URL | `<title>` | Meta description | H1 |
|---|---|---|---|
| `/vs/` | `CVStart vs Teal, Huntr, Simplify & career-ops` | `Side-by-side facts on price, data, autofill, tailoring and open source — every row sourced and checked on 2026-12-29.` | `How CVStart compares with Teal, Huntr, Simplify and career-ops` |
| `/vs/teal/` | `CVStart vs Teal — honest comparison (2026)` | `Teal pricing, free tier, data location and features compared with CVStart, with official sources and the 2026-12-29 check date.` | `CVStart vs Teal` |
| `/vs/huntr/` | `CVStart vs Huntr — honest comparison (2026)` | `Huntr pricing, free tier, autofill and export compared with CVStart, with official sources and the 2026-12-29 check date.` | `CVStart vs Huntr` |
| `/vs/simplify/` | `CVStart vs Simplify — honest comparison (2026)` | `Simplify pricing, Copilot, Autopilot and data handling compared with CVStart, with official sources and the 2026-12-29 check date.` | `CVStart vs Simplify` |
| `/vs/career-ops/` | `CVStart vs career-ops: web UI vs terminal CLI` | `How CVStart (unofficial web UI) relates to career-ops, the open-source terminal tool — not affiliated with or endorsed by career-ops / santifer.` | `CVStart vs career-ops` |
| `/ru/vs/` | `CVStart и Teal, Huntr, Simplify, career-ops` | `Сравнение фактов: цена, данные, автозаполнение, адаптация резюме и открытый код. У каждой строки источник и дата проверки — 2026-12-29.` | `Чем CVStart отличается от Teal, Huntr, Simplify и career-ops` |
| `/ru/vs/teal/` | `CVStart против Teal — честное сравнение (2026)` | `Цены, бесплатный тариф, хранение данных и функции Teal в сравнении с CVStart; официальные источники и дата проверки 2026-12-29.` | `CVStart против Teal` |
| `/ru/vs/huntr/` | `CVStart против Huntr — честное сравнение (2026)` | `Цены, бесплатный тариф, автозаполнение и экспорт Huntr в сравнении с CVStart; официальные источники и дата проверки 2026-12-29.` | `CVStart против Huntr` |
| `/ru/vs/simplify/` | `CVStart против Simplify — честное сравнение (2026)` | `Цены, Copilot, Autopilot и хранение данных Simplify в сравнении с CVStart; официальные источники и дата проверки 2026-12-29.` | `CVStart против Simplify` |
| `/ru/vs/career-ops/` | `CVStart и career-ops: веб-интерфейс против CLI` | `Как CVStart (неофициальный веб-интерфейс) связан с открытым терминальным career-ops; not affiliated with career-ops / santifer.` | `CVStart и career-ops` |

Примечание: перед публикацией длину title/description проверить скриптом (title ≤ 60–65 символов, description ≤ 155–160) и подставить актуальную дату из поля `checkedOn`, а не литерал в коде. В `Seo.astro` для страниц `/vs/*` выставить `canonicalPath`, OG-заголовок/описание, `og:type=article` или `website` (рекомендуется `article` с `dateModified`), JSON-LD `WebPage`/`Article` с `dateModified`, `BreadcrumbList`; **не** размечать competitor-страницы как `Review`/`AggregateRating` (нет отзывов/рейтингов).

### 4.5 Ссылки с главной, README, навигации

- **Главная:** под существующим блоком `#compare` добавить ссылку «Полное сравнение с Teal, Huntr, Simplify и career-ops →» на `/vs/` (или перевести существующий блок на общие данные и оставить его кратким тизером). Header/Footer: заменить/добавить пункт `Compare` → `/vs/` (в текущем `Header.astro` пункт `nav.compare` ведёт на якорь `#compare`; нужно сохранить якорь и добавить хаб, не ломая мобильное меню).
- **Старый блок `Compare.astro`:** либо (рекомендуется) привести его набор конкурентов и `CHECKED_ON` к тем же данным/датам, что и `/vs/`, либо оставить Jobscan/Rezi как отдельный краткий блок, но обновить дату и цены Teal/Huntr из общего файла фактов, чтобы на сайте не было двух разных дат проверки.
- **README:** добавить секцию `## Compare` (EN README) с 5 ссылками (`/vs/`, `/vs/teal/`, `/vs/huntr/`, `/vs/simplify/`, `/vs/career-ops/`) и коротким дисклеймером; в `README.ru.md` — русскую версию, если RU-страницы выходят в первой волне. В остальных README — не дублировать, пока нет перевода страницы (или дать одну EN-ссылку, если владелец разрешит).
- **Справка/футер:** в `Footer.astro` — ссылка в Resources; в `docs/help/en.md` (и локализованных при переводе) — ссылка из раздела про сравнение/установку по желанию. Внешние ссылки на источники — `rel="noopener nofollow"` (как в текущем `Compare.astro`).

### 4.6 Переводы (не все 18)

- **Первая волна:** канонический **EN** + **RU** (русскоязычный владелец, `README.ru.md`, русскоязычная аудитория; страницы должны быть переведены человеком/ревьюером, а не машинным прогоном).
- **Следующие языки:** добавлять только по сигналу Search Console (показы/клики по запросам «X vs Y» в локали) или решению владельца; кандидаты второго ряда — `de`, `es`, `fr`, `pt-BR` (крупные рынки и уже переведённые README/help). Остальные локали не создают страниц `/vs/*` и не попадают в hreflang/сайтмап для этих URL.
- **Как не сломать `check-i18n`:** сравнение хранить в отдельном контенте (например, `site/src/content/compare/<locale>.json` или типизированный модуль `site/src/lib/vs-facts.ts` + локализованные тексты для опубликованного набора `VS_LOCALES`), а не в 18 общих `site/src/i18n/*.json`. Тогда `check-i18n` продолжает проверять 18 локалей лендинга без 18-кратного перевода сравнений; для `VS_LOCALES` — собственный гейт полноты.
- **Переключатель языка на `/vs/*`:** показывает только переведённые локали (EN + опубликованные); для непереведённых — ссылка на EN-версию (без 404). hreflang — только для опубликованных локалей; `x-default` → EN.
- **Дата/цена** в переводе — те же `checkedOn` и те же цифры из единого файла; текст перевода не может менять числа/условия.

### 4.7 Единый источник чисел и будущие гейты

- **Наши числа** (`adapters`, `adaptersEn`, `adaptersRu`, `locales`, `providers`, `version`, `tests`): только из `site/src/generated/facts.json` (сейчас генерируется `sync-assets.mjs`) / единого JSON CAR-408 после его появления. В текстах/таблицах — плейсхолдеры, заполняемые на сборке; тест обязан ловить расхождение.
- **Факты конкурентов** (цены, фичи, политики): один типизированный файл фактов с записями вида `{ id, product, claim, sourceUrl, checkedOn, quote }` + страницы генерируют таблицы из него. `CHECKED_ON`/`checkedOn` — одно поле на запись; глобальная дата «Checked on» на странице = максимальная/единая дата из файла (не хардкод в разметке).
- **Предлагаемая схема записи (для фазы реализации, не добавлять сейчас):**

```json
{
  "checkedOn": "2026-12-29",
  "nextReviewDue": "2027-03-29",
  "owner": "maintainer",
  "claims": [
    {
      "id": "S-01",
      "product": "simplify",
      "claim": "Simplify+ web pricing: $19.99/week, $39.99/month, $89.99/3 months",
      "sourceUrl": "https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing",
      "checkedOn": "2026-12-29"
    }
  ]
}
```

- **Гейты для реализации (red-first, дизайн):**
  - `site`-тесты: каждый URL из `/vs/*` собирается; ровно один `<h1>`; title/meta в лимитах; дата проверки присутствует и совпадает с данными; на `/vs/career-ops/` есть точный дисклеймер «not affiliated with or endorsed by career-ops / santifer»; на всех `/vs/*` — короткий дисклеймер; каждая ячейка таблицы имеет claim ID в реестре; все `sourceUrl` — только официальные домены из allowlist (`tealhq.com`, `huntr.co`, `simplify.jobs`, `github.com/Fighter90/career-ops`, `career-ops.org`); нет сторонних обзорных ссылок; числа CVStart совпадают с `facts.json`; `checkedOn` и `nextReviewDue` валидны; `nextReviewDue` не в прошлом (гейт-напоминание об обновлении).
  - `site/scripts/check-dist.mjs`: расширить проверку одного `<h1>` и бюджета веса на `/vs/*` (EN + RU); `sitemap`/hreflang — только для опубликованных `VS_LOCALES`.
  - `tests/site-compare-*.test.mjs` — отдельный набор в фазе реализации; сейчас (дизайн) тесты не добавляются.

---

## 5. Product Hunt: текст и картинка таблицы (черновик)

Все числа в финальном тексте подставлять из единого источника (сейчас `facts.json`: 157 источников = 152 EN + 5 RU, 18 языков, 18 ИИ-провайдеров, версия; после CAR-408 — из его JSON). В тексте ниже числа показаны для примера и помечены как подставляемые.

### 5.1 Теглайн (≤ 60 символов)

1. `The open-source job search command center` (41) — уже используется в Product Hunt embed на сайте.
2. `Open-source job search — local, private, free` (45)
3. `Free, local job search — no account, no paywall` (47)
4. `Compare Teal, Huntr and Simplify with sources` (45) — вариант под запуск страницы сравнения.

### 5.2 Короткое описание (≤ 260 символов; поля `{sources}`, `{locales}`, `{providers}` — из `facts.json`)

> CVStart (career-ops-ui) is a free, MIT-licensed job-search command center: scan {sources} sources, score roles against your CV, tailor résumés and track applications locally. No account, no subscription, {locales} UI languages, bring your own AI key or use manual prompts.

(Проверить длину после подстановки; при необходимости сократить до 240 символов.)

### 5.3 Текст первого комментария (maker comment, EN)

> Hi Product Hunt! CVStart is an independent, unofficial web interface for the open-source career-ops project (not affiliated with or endorsed by career-ops / santifer).
>
> **What it does:** scans job boards from your machine, evaluates roles against your CV, generates tailored PDF résumés and cover letters, keeps a tracker and reports — all in local Markdown/YAML files. Free and MIT, no account, no telemetry; bring your own LLM provider or use manual prompts.
>
> **What it is not:** we don't have a browser extension or mobile app yet, and we don't autofill or auto-submit applications. Teal, Huntr and Simplify are ahead there — that's why we wrote an honest, sourced comparison with prices and checked dates, including where they are stronger: {compareUrl}
>
> If you want the terminal pipeline, career-ops is the parent project: {parentUrl}. If you want a browser workspace over the same files, try CVStart locally: {installUrl}. Feedback and corrections to the comparison are welcome.

### 5.4 Картинка таблицы для Product Hunt

- **Формат галереи:** PNG 1270×760 px (≈5:3; проверить актуальные требования Product Hunt перед загрузкой), плюс отдельная OG-картинка 1200×630 для страниц `/vs/` (сейчас `generate-og.mjs` делает только общую).
- **Композиция:** слева колонка параметров, колонки: `CVStart`, `Teal`, `Huntr`, `Simplify`, `career-ops` (полное имя в шапке, без логотипов/иконок вендоров — только текст, номинативное использование). 6–8 строк: Цена, Данные, Терминал, Автозаполнение/автоотправка, Расширение/мобильное приложение, Адаптация резюме, Открытый код, Импорт/экспорт. В ячейках — короткие значения (`$0 · MIT`, `$29/mo`, `Cloud`, `Yes`, `No`) + сноски не нужны, источники на странице.
- **Обязательные подписи на картинке:** «Checked 2026-12-29 · sources & details: cvstart.org/vs» и «CVStart is an unofficial UI; not affiliated with career-ops / santifer.» Внизу — акцентная полоса бренда, тёмный текст на светлом фоне (контраст ≥ 4.5:1), минимальный кегль ≥ 18–20 px при ширине 1270 (читаемость в миниатюре ~400 px).
- **Alt-текст:** `Comparison table: CVStart vs Teal, Huntr, Simplify and career-ops — price, data location, form autofill, mobile/browser apps, resume tailoring and open source, checked 2026-12-29.`
- **Дополнительно:** квадратный кроп 1080×1080 для соцсетей (та же таблица, 5–6 строк), RU-вариант картинки — только если RU-страницы в первой волне. Файлы складывать в `site/public/vs/` (или `images/`) в фазе реализации; в этом дизайне картинка не создаётся.

---

## 6. Правило обновления (кто, как часто, как)

| Параметр | Решение (на согласование) |
|---|---|
| **Владелец** | Maintainer проекта (Fighter90 / Sergei Emelianov); на время релизов — release manager по чек-листу релиза |
| **Периодичность** | **Раз в 90 дней** (квартально, первая рабочая неделя января/апреля/июля/октября) — перепроверка цен, тарифов, политик хранения/обучения и наличия расширений/приложений по официальным URL из реестра §2.2 |
| **Внеочередная проверка** | В течение **7 дней** после сообщения об ошибке (GitHub issue / «Found an error?» на странице) или уведомления об изменении тарифа/политики вендора; **обязательно перед** анонсом/запуском Product Hunt или крупным релизом сайта |
| **Что фиксируется** | Для каждой изменённой строки: старый факт → новый факт, официальный URL, дата проверки; обновляются `checkedOn` и `nextReviewDue = checkedOn + 90 дней` в файле фактов; дата на всех страницах и картинке; коммит/PR содержит ссылки на источники |
| **Как проверять** | Открыть официальные pricing/help/privacy URL; для каждой строки таблицы сверить формулировку; если страница недоступна/изменилась — не переписывать по памяти и не ставить новую дату, а отметить «не проверено» и создать issue |
| **Ответственный за сигнал** | CI-тест свежести (`nextReviewDue` в прошлом → красный/предупреждение) + ежеквартальная задача в Linear; страница показывает «Checked on …» и ссылку «Report an error» на GitHub issue |
| **Публикация изменений** | После правки — `cd site && npm run build`, проверка `dist`, деплой Pages (штатным workflow); переводы обновляются только для `VS_LOCALES` |
| **Запреты** | Не брать цены из сторонних обзоров; не менять число/условие в переводе отдельно от оригинала; не удалять дисклеймер и не переписывать историю проверок в дату позже реальной |

---

## 7. Вопросы владельцу на согласование (до реализации)

1. **Структура и URL:** согласованы ли хаб `/vs/` + 4 страницы `/vs/{teal,huntr,simplify,career-ops}/` и макет §4?
2. **Имя продукта:** использовать в текстах `CVStart` (как в issue) или ждать CAR-417/CAR-399 и оставить бренд-константу? (Рекомендация: не хардкодить имя до CAR-417; в коде — одна константа.)
3. **Языки первой волны:** EN + RU (рекомендуется) или только EN? Какие локали добавлять следующими и по какому порогу?
4. **Старый блок `Compare.astro`:** привести к 4 продуктам этого issue (Teal, Huntr, Simplify, career-ops) и общим данным/дате или оставить Jobscan/Rezi и только обновить дату/ссылки? (Рекомендация: один источник фактов + ссылка на `/vs/`; Jobscan/Rezi вынести в отдельную задачу, если нужны.)
5. **Строка про автоотправку/Autopilot:** включать явно в таблицу (рекомендуется — это честно и снимает вопросы «почему у них есть, у вас нет»)?
6. **Регионы/валюты:** показывать только стандартные веб-цены в USD с оговоркой «цены могут отличаться в App Store/регионе» (рекомендуется) или добавлять локальные?
7. **Правило обновления:** владелец — maintainer, 90 дней + 7 дней на исправление + перед запуском (согласовано)?
8. **Product Hunt:** тексты §5 и картинка-таблица 1270×760 согласованы? Нужен ли RU-вариант картинки/поста?

---

## 8. Соответствие критериям приёмки issue

- [x] **Таблица фактов с источником и датой проверки для каждой строки готова** — §2.1 (матрица с claim ID) + §2.2 (реестр: источник и дата 2026-12-29 для каждого утверждения); непроверенное явно вынесено в §2.3.
- [ ] **Структура страниц и макет согласованы владельцем** — §4 (URL, макеты, мета-теги, ссылки, переводы) и §7 (вопросы) готовы; ждём решения владельца.
- [ ] **Текст про career-ops сверен с дисклеймером и проверкой имени** — черновик §3 готов; финальная сверка с CAR-417 и решение по имени CAR-399 до публикации.
- [x] **Есть правило обновления (кто и как часто перепроверяет цены)** — §6.
- [x] **Текст и план картинки для Product Hunt** — §5 (готово к согласованию/правкам).
- [x] **Код не трогали** — изменён только этот дизайн-документ; реализация — отдельной задачей после согласования §7.

---

## 9. Источники, проверенные 2026-12-29

**Официальные страницы вендоров (первоисточники):**

- Teal: https://www.tealhq.com/pricing · https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications · https://www.tealhq.com/privacy-policy (Last Updated: December 20, 2026)
- Huntr: https://huntr.co/pricing · https://huntr.co/mobile · https://help.huntr.co/en/articles/11757717-download-export-your-board · https://huntr.co/privacy (Last Modified: February 8, 2024)
- Simplify: https://simplify.jobs/ · https://help.simplify.jobs/articles/5623502-whats-included-in-simplify-features-and-pricing · https://help.simplify.jobs/articles/2140179-use-the-job-tracker · https://simplify.jobs/privacy (Last updated December 17, 2026)
- career-ops: https://github.com/Fighter90/career-ops (README: FAQ, Disclaimer, License & Trademark, Tech Stack, waitlist) · https://career-ops.org

**Внутренние источники (read-only, дерево на 2026-12-29):**

- `README.md` (дисклеймер строка 8, установка/запуск, form-fill, фичи)
- `NOTICE.md` (nominative use имён/логотипов), `LICENSE`
- `docs/help/en.md` (таблица «career-ops vs career-ops-ui», импорт CSV, режимы)
- `docs/reviews/2026-12-29-car-425-import-wizard-design.md` (состояние импорта/экспорта, родительские скрипты)
- `site/src/lib/compare.ts`, `site/src/components/Compare.astro` (`CHECKED_ON = 2026-10-30`, текущие конкуренты)
- `site/src/generated/facts.json` (version 1.271.82, adapters 157 = 152 EN + 5 RU, locales 18, providers 18, tests 9992)
- `site/src/i18n/locales.ts`, `site/src/components/Seo.astro`, `Header.astro`, `Footer.astro`, `LangSwitcher.astro`
- `site/scripts/check-i18n.mjs`, `sync-assets.mjs`, `check-dist.mjs`, `generate-og.mjs`
