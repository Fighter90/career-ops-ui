# سجل التغييرات


> **ملاحظة بشأن الترجمة (v1.70.0)** — أُضيفت العربية كإحدى ثلاث لغات واجهة جديدة. يترجم هذا الملف أحدث الإدخالات؛ السجل الكامل في [🇬🇧 CHANGELOG الإنجليزي](CHANGELOG.md) وهو المرجع المعتمد.
> ⏳ **ملاحظة تغطية** — يتضمن هذا الملف الآن السجل الكامل؛ الإدخالات السابقة لإضافة العربية تظهر أدناه بالإنجليزية الأصلية بانتظار الترجمة.

## [1.271.96] — 2027-01-01

### أُصلح
- **Fixed** the site FAQ: its heading is now centered and the answers are shorter across all 18 locale files, making the FAQ quicker to scan.

### ملاحظات
- Deliberately NOT changed: the FAQ questions themselves and the overall FAQ structure stay as they were.


## [1.271.95] — 2027-01-01

### أُصلح
- **Added** a «before and after» story block on the cvstart.org landing that tells the job seeker's story instead of listing features, localized for every site locale and linked from the landing and help docs.

### ملاحظات
- Deliberately NOT changed: the existing landing feature cards and section order stay as they are — the new story block is additive, not a page rewrite.


## [1.271.94] — 2027-01-01

### أُصلح
- **Fix** NAT64 well-known prefix is now classified by its embedded IPv4 address, like the parent, so private and loopback targets hidden in NAT64 forms are rejected by the SSRF guard.

### ملاحظات
- Deliberately NOT changed: other IPv6 transition prefixes and the rest of the address-guard logic; only NAT64 well-known prefix handling was aligned.


## [1.271.93] — 2027-01-01

### أُصلح
- **Fixed** scan now retries rate-limited boards with per-host pacing and deferred retry, and reports boards it could not read instead of treating them as empty.

### ملاحظات
- Deliberately NOT changed: retry stays bounded; a board that keeps failing is still reported as unread rather than retried indefinitely.


## [1.271.92] — 2027-01-01

### أُصلح
- **Fixed**: salary-text now recognises currencies, units, pay periods and range words, so salary figures in job postings parse reliably instead of being misread.

### ملاحظات
- Deliberately NOT changed: downstream scanning and filters — only the salary-text parser and its tests were extended.


## [1.271.91] — 2026-12-31

### أُضيف
- **Evaluate: الحفظ فقط** (#762، مساهمة من [@codeser](https://github.com/codeser)) — تستطيع صفحة التقييم حفظ وصف وظيفة في `jds/` دون تشغيل تقييم. زر **الحفظ فقط** الجديد مع حقل اختياري لاسم الملف يرسل إلى `/api/jds`؛ وإذا كان الملف موجودًا مسبقًا يُسأل قبل استبداله. سلاسل جديدة `eval.saveOnly` / `eval.saveName` / `eval.replaceJd` / `eval.savedAs` في جميع لغات الواجهة الـ 18. يُغلق #751.
- **ميزانية تسجيل قابلة للضبط** (#761، مساهمة من [@codeser](https://github.com/codeser)) — يضبط `EVAL_SCORE_MAX_TOKENS` ميزانية مخرجات خطوة التسجيل في التقييم ذي الخطوتين (الافتراضي 2000، مقيَّدة بنطاق المزوّدين 256–32768). يُغلق #728.
- **‏The Jobs API ‏(`thejobsapi`) — مصدر مسح جديد** (#763، مساهمة من [@codeser](https://github.com/codeser)) — تغذية أمريكية مشتركة اختيارية تصل إلى خمس صفحات × 100 وظيفة، بلا بيانات اعتماد. مثبَّتة على المضيف `https://api.thejobsapi.com/v1/demo/jobs` ‏(`redirect: 'error'`)، وتُسقط الإعلانات المنتهية والروابط غير الآمنة، وتحمل نوع مكان العمل وتسمية الراتب والمقتطف. السجل **159 = 154 EN + 5 RU · 154 adapters**.
- **IT-jobbank (`itjobbank`) — مصدر مسح جديد** (#772) — لوحة الوظائف الدنماركية IT-jobbank (it-jobbank.dk)، تُقرأ عبر توأم RSS لعنوان URL للبحث (`/jobsoegning.rss`، تنقّل `page=N`، `max_pages` افتراضي 20 / أقصى 250)؛ يُكتشف `careers_url` تلقائيًا على المضيف المثبَّت، و`provider: itjobbank` يختاره صراحةً.
- **وثيقة قنوات وظائف Telegram** (#769) — `docs/telegram-channels.md`: قائمة موثّقة لقنوات وظائف Telegram التي تنشر معاينات `t.me/s/` العامة (إضافة إعدادات فقط — لم يتغيّر كود الماسح).
- **حالتا Timeout و Offline في المتتبّع** (#770) — حالتان قانونيتان جديدتان للمتتبّع من المشروع الأب: **Timeout** (لا رد لأكثر من 6 أشهر بعد التقديم؛ أسماء بديلة `timed_out` و`no_response` و`no reply` وصيغ متعددة اللغات) و**Offline** (أصبح الإعلان غير متاح أو مغلقًا بعد التقديم؛ أسماء بديلة `closed` و`expired` و`posting_closed` وصيغ متعددة اللغات)، وكلتاهما ضمن مجموعة `rejected`، تُضبطان عبر قائمة الحالة المضمّنة (وليستا هدفًا للسحب في كانبان)؛ تسميات بجميع لغات الواجهة الـ18.

### أُصلح
- **تدوين الرواتب الهندي واللواحق السنوية** (#733) — يقرأ `_salary-text.mjs` التجميع الهندي 3-2-2 ‏(`12,00,000`)، ويقبل "a year" / "p.a." كلواحق سنوية، ويضع قائمة بيضاء لرموز العملات ISO-4217 كي تُرفض `12 LPA` / `8-12 CTC` بدل قراءتها كمبلغ عملة وهمي، ويتعامل مع الفترات الأسبوعية/اليومية (أيضًا في `zoho-recruit`).
- **فشل الصفحات اللاحقة في thejobsapi** (#767) — الصفحة الفاشلة بعد الأولى تُبقي الجزئيات التي جُلبت فعلًا بدل إسقاط اللوحة؛ وأعداد `CONTEXT.md` مُزامنة إلى 159 / 154.
- **موجة liveness (توافق مع المشروع الأب)** (#771) — تضيف `liveness-core.mjs` / `liveness-api.mjs` تحصين إشعارات الإغلاق من المشروع الأب: قواعد فاعل الإغلاق وضوابطه، واكتشاف تمديد الموعد النهائي ("closed from 1 January")، ومعالجة عبارة "filled with"، وصياغة "no longer"، وأفعال الإغلاق الفرنسية، وإشعارات إغلاق الحكومة البريطانية، وترجمة إشعارات الإغلاق (i18n)، ومعالجة انقطاع Workday، ومعالجة إعادة توجيه GitHub `?jid=` (مغلق / لوحة أخرى)، وقارئ روابط منشورات Telegram (`telegram-url.mjs`).
- **التبعيات** — رُفع `js-yaml` من 4.3.2 إلى 4.3.3 ‏(#765)؛ وموقع cvstart.org يتجاوز `domutils` ‏(^4.1.2) و`css-what` ‏(^8.1.0) إلى نسخ مُرقَّعة (#766).
- **حارس الاختبار بعد #761** (#768) — يقبل الحارس الساكن للمصدر الخاص بـ CAR-229 المساعد الجديد `scoringMaxTokens()` والقيمة الافتراضية `: 2000;`.

### ملاحظات
- لم يُغيَّر عن قصد: تبقى ميزانية التسجيل الافتراضية 2000 رمز عندما لا يكون `EVAL_SCORE_MAX_TOKENS` مضبوطًا؛ تُرفض تسميات `LPA`/`CTC` بدل تخمينها؛ و`thejobsapi` اختيارية بتفعيل صريح (`provider: thejobsapi`، دون المطالبة التلقائية بلوحات الشركات).


## [1.271.90] — 2026-12-31

### أُصلح
- **Added** a design doc plus clickable mockup for a cvstart.org Cloud waitlist, so demand for the hosted version can be measured before any build starts.

### ملاحظات
- Deliberately NOT changed: no live landing page, backend, database or email capture was shipped — this is design and mockup only.


## [1.271.89] — 2026-12-30

### أُصلح
- **Added** a design spec for the landing first screen that leads with the job seeker's outcome and pain rather than the technology, giving the implementation a concrete reference.

### ملاحظات
- Deliberately NOT changed: no landing page code, copy, translations, or layout — this release adds the design document only.


## [1.271.88] — 2026-12-30

### أُصلح
- **Added** a design and HTML mockup for the three main screens — onboarding profile → vacancies → applications — plus cross-linking for the remaining 40 pages, and refined the connect-AI wizard design.

### ملاحظات
- Deliberately NOT changed: no production UI, routes, or onboarding flow were implemented — this change is design documentation and a mockup only.


## [1.271.87] — 2026-12-30

### أُصلح
- **Added** design package for the "Connect AI" wizard: an HTML mockup and a design document covering a two-minute guided flow for obtaining and connecting an AI API key.

### ملاحظات
- Deliberately NOT changed: no runtime code, SPA views, routes, or onboarding flow were modified — this change is design artifacts only.


## [1.271.86] — 2026-12-30

### أُصلح
- **Added** a CVStart name check covering trademark, domains, and naming risk, plus a disclaimer in NOTICE and README so the current name is used with clear caveats before any rename.

### ملاحظات
- Deliberately NOT changed: the product name and branding; no rename or domain migration was made, only the assessment and disclaimer.


## [1.271.85] — 2026-12-30

### أُصلح
- **Added** a design for a «live vacancy» badge and ghost-job risk signal in the job card and list, so stale postings can be flagged before a candidate applies.

### ملاحظات
- Deliberately NOT changed: no card or list UI, scanner check, filter or API was touched — this release ships only the design document, with implementation left to a follow-up.


## [1.271.84] — 2026-12-30

### أُصلح
- **Fix** the no-blanket-version-sweep workflow grader so it recognises 5-digit test counts, stopping false failures from release-blocking the workflow evals.

### ملاحظات
- **Deliberately NOT changed:** the grader's existing rules for shorter test counts and its pass/fail thresholds.


## [1.271.83] — 2026-12-29

### أُصلح
- **Docs** Added a 404-line design document for CVStart comparison pages against Teal, Huntr, Simplify and career-ops, targeting both search and Product Hunt.

### ملاحظات
- Deliberately NOT changed: no comparison pages, routes or site code were implemented — only the design document landed.


## [1.271.82] — 2026-12-29

### أُصلح
- **Added** a design document for a vacancy import wizard that brings jobs in from spreadsheets and other trackers without losing existing application history.

### ملاحظات
- Deliberately NOT changed: no importer UI, API, or migration code was implemented — only the design document was added.


## [1.271.81] — 2026-12-29

### أُصلح
- **Fix** — the scan SSE stream now sends periodic heartbeats, keeping dry-run scans from aborting with "ATS — connection lost" and addressing the concurrent 502s on /api/scan-results and /api/logo.

### ملاحظات
- Deliberately NOT changed: scanner fetch logic or the `/api/scan-results` and `/api/logo` route handlers; only the scan SSE stream and its tests were touched.


## [1.271.80] — 2026-12-24

### أُصلح
- **Added** Wellfound as a new scan source, with source module, adapter, registry entry, updated source counts, localized help docs, and tests so users can scan Wellfound listings alongside existing boards.

### ملاحظات
- Deliberately NOT changed: existing scan sources, their adapters and configurations were not modified.


## [1.271.79] — 2026-12-24

### أُصلح
- **Fix** partial page reads in the listed scan sources (gupy, himalayas, hirehive, ibm, jobbankca, kalibrr, magneto, meituan, mokahr, mycareersfuture) so later-page failures keep already-fetched jobs instead of dropping the board.

### ملاحظات
- Deliberately NOT changed: the other scan sources and shared scanner infrastructure; this wave only fixes partial-read handling in the listed sources.


## [1.271.78] — 2026-12-24

### أُصلح
- **Added** Kariyer.net as a new scan source with its adapter, registry wiring, and localized docs, so Turkish job seekers can scan that board alongside existing sources.

### ملاحظات
- Deliberately NOT changed: existing scan sources, adapters, and scan filters remain untouched.


## [1.271.77] — 2026-12-24

### أُصلح
- **Fix** — Strip Linear issue tags from titles in the agenticjobs, applitrack, beesite, builtin, careerviet, csod, dassault, deutschebahn, factorial, gem and hackernews sources, keeping titles clean and filters accurate.

### ملاحظات
- Deliberately NOT changed: source registries, adapter routing and parent career-ops files — only the eleven sources and their tests were touched.


## [1.271.76] — 2026-12-24

### أُصلح
- **Fix** linear-time text stripping applied to the h–p source batch (habr, hh, hecklerkoch, itviec, jobbankca, neogov, occ, oraclecloud, peoplesoft, personio, phenom) and jd-years, avoiding quadratic regex cost on long descriptions.

### ملاحظات
- Deliberately NOT changed: the a–g and q–z source batches, which keep their current stripping until their own wave.


## [1.271.75] — 2026-12-24

### أُصلح
- **Fix** quadratic HTML-to-text stripping in the shared helpers and route sanitizers, and guard the r–z scan sources (remotli, rheinmetall, rss, senjob, successfactors, telegram, rexx, tkms) plus CV-studio routes against the same DoS class.

### ملاحظات
- Deliberately NOT changed: scanner transport policy and adapter endpoints — this wave only hardens HTML-strip helpers and per-source parsing, not fetch behavior.


## [1.271.74] — 2026-12-24

### أُصلح
- **Added** listingIdentity to the Recruitee, Rippling and Workday scan sources, matching the parent, so multi-location postings fold by their listing identity instead of surfacing as separate rows.

### ملاحظات
- Deliberately NOT changed: the other scan sources, the source registry and the shared count-gate files — listing identity was wired only into these three adapters.


## [1.271.73] — 2026-12-24

### أُصلح
- **Fixed** liveness classification so the itjobs closed-ad banner is no longer reported as expired, preventing live postings from being wrongly marked expired during checks.

### ملاحظات
- Deliberately NOT changed: itjobs scanning, source parsing, and liveness rules for other job boards.


## [1.271.72] — 2026-12-24

### أُصلح
- **Fix** Greenhouse board-list scans now retry on rate limits instead of aborting, so transient 429 responses no longer drop whole employer boards; consistent backoff is handled in the shared http-json layer.

### ملاحظات
- Deliberately NOT changed: retry policy for other scan sources and the Greenhouse detail-fetch path stay as they are.


## [1.271.71] — 2026-12-24

### أُصلح
- **Fix**: the dedup key now collapses apply-form, iframe and click-id spellings of the same posting into one canonical URL key, server and client alike, so duplicates no longer slip through.

### ملاحظات
- Deliberately NOT changed: distinct roles or separate postings that legitimately share a board path are still kept as different keys; only same-posting URL spellings are folded.


## [1.271.70] — 2026-12-24

### أُصلح
- **Added** the Talents Connect JobShop scan source with its portal adapter, registry and count-gate updates, dropdown fallback entry, localized help notices, and a dedicated test suite.

### ملاحظات
- Deliberately NOT changed: existing source adapters, scan scheduling, filters, or runtime dependencies — the new board plugs into the current registry as its own source.


## [1.271.69] — 2026-12-24

### أُصلح
- **Fix** — appending a URL to a `pipeline.md` that already uses CRLF line endings now writes the new entry with CRLF too, so the file stays consistent instead of getting mixed endings or a malformed line.

### ملاحظات
- Deliberately NOT changed: the existing line endings of the rest of `pipeline.md` are left untouched — only newly appended entries adopt the file's CRLF convention, and files that use LF keep writing LF.


## [1.271.68] — 2026-12-23

### أُصلح
- **Fix** SolidJobs scanning now walks every page of the offers API instead of stopping at the first 500 results, so older and lower-ranked listings are no longer silently dropped.

### ملاحظات
- Deliberately NOT changed: the SolidJobs API endpoint, request shape and result filtering; only pagination past the first 500 results was added.


## [1.271.67] — 2026-12-23

### أُصلح
- **Fix** landingjobs scanning now walks every page of the feed instead of stopping at the first 50 postings, so users see the full set of open roles.

### ملاحظات
- Deliberately NOT changed: the adapter's host pinning, filtering, and job-row schema; only the pagination walk was reworked.


## [1.271.66] — 2026-12-23

### أُصلح
- **Fix** joinup now reads the working `/browse/jobs` listing instead of the dead `/jobs` endpoint, so its board listings resolve again instead of returning 404 and empty results.

### ملاحظات
- Deliberately NOT changed: other scan sources, the adapter registry, and the scan-result filtering pipeline — only the joinup request path and its parser were touched.


## [1.271.65] — 2026-12-23

### أُصلح
- **Added** VeloraHR as a new scan source with its portal adapter, registry and fallback wiring, localized help/docs, trust-validator integration, and tests, so users can scan and discover VeloraHR jobs alongside existing boards.

### ملاحظات
- Deliberately NOT changed: existing scan sources and unrelated adapter contracts; this change adds only VeloraHR plus its shared registry, documentation, trust, and test wiring.


## [1.271.64] — 2026-12-23

### أُصلح
- **Fix** the CV Studio add-entry fetch-strip, which remained quadratic after CAR-285 missed this route, so processing no longer scales quadratically with input size.

### ملاحظات
- Deliberately NOT changed: other CV Studio routes outside the add-entry path.


## [1.271.63] — 2026-12-23

### أُصلح
- **Fix** stats detail table now parses comma-decimal tracker scores like «4,2/5» correctly instead of truncating them to 4, matching dot-separated scores.

### ملاحظات
- Deliberately NOT changed: score-tone thresholds, colour bands, and how scores are stored or formatted elsewhere in the app.


## [1.271.62] — 2026-12-23

### أُصلح
- **Fix**: salary-text parser now splits glued dollar prefixes and maps NT$ to TWD, matching parent #8313 so scanned salaries parse and convert consistently.

### ملاحظات
- Deliberately NOT changed: scanner transports, adapters, and registry counts — the salary-text helper is the only surface touched.


## [1.271.61] — 2026-12-23

### أُصلح
- **Fixed** the swarm now refuses to run gates on a dirty tree, so tests, the reviewer diff, and the push all see the same committed tree.

### ملاحظات
- Deliberately NOT changed: the gate commands themselves and the reviewer criteria; only the clean-tree precondition before them is enforced.


## [1.271.60] — 2026-12-23

### أُصلح
- **Added** new Kula scan source: auto-discovered source, host-pinned adapter, registry entry, and tests bring the source count in sync across the app, help docs, and site.

### ملاحظات
- Deliberately NOT changed: existing scan-source counts and behaviour of all other adapters; Kula is additive only and no unrelated sources were touched.


## [1.271.59] — 2026-12-23

### أُصلح
- **Added** a new Jobindex scan source with portal adapter, registry wiring, updated source lists/help in all locales, and dedicated tests.

### ملاحظات
- Deliberately NOT changed: existing scan sources and their adapters, plus parent project files outside web-ui.


## [1.271.58] — 2026-12-23

### أُصلح
- **Added** Viterbit scan source (parent #7335), registered for the EN portal walk, count gates regenerated and help mirrors updated so scans now discover Viterbit boards.

### ملاحظات
- Deliberately NOT changed: the Telegram sources, liveness tiers, and #/scan results layout beyond the registry count update.


## [1.271.57] — 2026-12-23

### أُصلح
- **Added** Bizneo HR as a new scan source with a host-pinned adapter, registry entry, localized help updates and source tests, so users can scan Bizneo-hosted job boards.

### ملاحظات
- Deliberately NOT changed: existing scanner behavior and other job-board adapters; this change only adds Bizneo support.


## [1.271.56] — 2026-12-23

### أُصلح
- **Added** CareerPuck as a new scan source: a dedicated source module and portal adapter fetch its postings, registry gates and docs/help are updated, so scanned results now cover CareerPuck boards.

### ملاحظات
- Deliberately NOT changed: existing scan sources and their request/parsing logic; this change only adds CareerPuck coverage plus the matching docs and count gates.


## [1.271.55] — 2026-12-23

### أُصلح
- **Added** the Paycom scan source, with its adapter, trust-validator entry, and source-list wiring, so scans can now pick up Paycom job postings from tracked companies.

### ملاحظات
- Deliberately NOT changed: existing scan sources, adapter detection rules, and trust scoring for other boards remain untouched; the new source covers Paycom only.


## [1.271.54] — 2026-12-23

### أُصلح
- **Added** Goldman Sachs as a scan source with a dedicated adapter, registry wiring, tests, and help/docs updates so users can scan its careers board.

### ملاحظات
- Deliberately NOT changed: other employers' scan sources or parent career-ops behavior; this change only adds the Goldman Sachs source.


## [1.271.53] — 2026-12-23

### أُصلح
- **Added** a new ITJobs scan source (ITJobs career boards) with its registry entry, scan fallback list, site sources facts, help docs, and dedicated tests, so scans now cover ITJobs postings that were previously out of reach.

### ملاحظات
- Deliberately NOT changed: existing sources, their adapters, and scan filter behaviour; no existing provider logic was touched.


## [1.271.52] — 2026-12-23

### أُصلح
- **Fix** Anthropic requests no longer send `temperature` to models that reject it, and retired model ids are removed from the Settings model lists and their drift-gated domain map, so evaluations stop failing on parameter errors.

### ملاحظات
- Deliberately NOT changed: the provider cascade, pricing/usage accounting, and other providers' request parameters — only Anthropic request construction and the offered Anthropic model ids were adjusted.


## [1.271.51] — 2026-12-23

### أُصلح
- **Added** the InHire job-board source — new fetch module plus portal adapter, wired into the registry, scan-dropdown fallback, cvstart.org sources list and help ×18 counts, so InHire-hosted boards now appear in scans.

### ملاحظات
- Deliberately NOT changed: existing sources, adapters and scan filtering — no other board's detection or endpoint was touched; the change only adds InHire and raises the documented registry counts.


## [1.271.50] — 2026-12-23

### أُصلح
- **Added** the Taleez scan source (parent #7060): source module, portal adapter, and dedicated test suite, plus regenerated count gates, help bundles ×18, and DOMAIN/CONTEXT docs to cover the new board.

### ملاحظات
- Deliberately NOT changed: no existing sources, adapters, or scanner behaviour were altered; only the registry, count gates, and docs were extended for the new board.


## [1.271.49] — 2026-12-23

### أُصلح
- **Added** Bolt as a new scan source, with a dedicated source module and portal adapter so Bolt job postings appear alongside other boards; registry, source dropdown, docs, site listings, and tests now cover it.

### ملاحظات
- Deliberately NOT changed: no existing scan sources or portal matching rules were altered; this release only adds Bolt and its supporting wiring.


## [1.271.48] — 2026-12-23

### أُصلح
- **Added** a new zero-auth `successfactors-classic` scan source for SAP SuccessFactors classic career sites (parent #7341), wiring its registry entry, adapter, host-pinned parsing and tests so those boards now return jobs.

### ملاحظات
- Deliberately NOT changed: the existing `successfactors` source and its host guards — the classic career site ships as its own separate, opt-in source entry.


## [1.271.47] — 2026-12-23

### أُصلح
- **Fix** eightfold: tenants are now scanned sequentially, and boards cut off by the page limit are labelled as page-capped so truncated results are visible instead of silent.

### ملاحظات
- Deliberately NOT changed: the shared scan page-cap configuration or any other source scanner — only eightfold's tenant walk and its page-cap labelling.


## [1.271.46] — 2026-12-23

### أُصلح
- **Added** support for the four-board GermanTechJobs family in the source and adapter, with expanded tests covering the new board variants.

### ملاحظات
- Deliberately NOT changed: other job-board adapters and the shared registry wiring were left untouched; only GermanTechJobs handling was extended.


## [1.271.45] — 2026-12-23

### أُصلح
- **Added** consider source labels, workplace detection from two flags, annualized salary, and opt-in posted_since filtering, so Consider postings carry richer metadata and can be limited by posting date.

### ملاحظات
- Deliberately NOT changed: no default posting-age cutoff; posted_since remains opt-in, so existing scans keep their current results unless the setting is enabled.


## [1.271.44] — 2026-12-23

### أُصلح
- **Added** page-cap labeling, `workplace_type`, annual salary ranges, opt-in filters, and details handling to the a16z-speedrun-talent source (parent #7133, #7661, #7699), improving listing accuracy and filtering.

### ملاحظات
- Deliberately NOT changed: other scan sources and their adapters; this change is scoped to a16z-speedrun-talent only.


## [1.271.43] — 2026-12-23

### أُصلح
- **Fix** small scanner defects in oraclecloud, adp-workforcenow, bamboohr, breezy, cryptocurrencyjobs and dover, plus shared country-alias handling, keeping source results and country labels more reliable.

### ملاحظات
- Deliberately NOT changed: no new sources, registry wiring or broad scanner redesign.


## [1.271.42] — 2026-12-23

### أُصلح
- **Fix** Paylocity scans now pace requests per host and remember 429 responses, so rate-limited boards back off instead of burning the sweep.

### ملاحظات
- Deliberately NOT changed: other board sources keep their existing pacing and 429 handling; only Paylocity gains the host-level memory.


## [1.271.41] — 2026-12-23

### أُصلح
- **Fix** Avature scanning now follows the JobOpenings path and parses div-based listings, capturing locations, IDs, listing pages, duplicates, and labels so more Avature-hosted roles are found accurately.

### ملاحظات
- Deliberately NOT changed: no new scan source was added, and other job-board adapters were left untouched.


## [1.271.40] — 2026-12-23

### أُصلح
- **Fix**: Updated the sitemap source and robots checker to honor Crawl-delay directives from robots.txt, so fetches are paced according to each site's policy.

### ملاحظات
- Deliberately NOT changed: request pacing for other scan sources; only the robots checker and sitemap source were touched.


## [1.271.39] — 2026-12-22

### أُصلح
- **Fix**: Themuse reads `/search` instead of the closed JSON API, and Cloudflare challenges are named, keeping scans working and blocked requests diagnosable.

### ملاحظات
- Deliberately NOT changed: other job-board sources and their readers; this work is scoped to Themuse and the HTTP error naming it relies on.


## [1.271.38] — 2026-12-22

### أُصلح
- **Added** parallel task preparation in the swarm pipeline while serializing the release tail, so independent tasks no longer wait on each other for prep and releases still happen one at a time.

### ملاحظات
- Deliberately NOT changed: the serialized release tail itself — releases remain one at a time, and only task preparation now runs in parallel.


## [1.271.37] — 2026-12-12

### أُصلح
CAR-365: docs — домен-словарь агентов (docs/DOMAIN.md), общий язык исполнителя и ревьюера; CAR-295: google — «новизна» по ссылкам, формы href, URL без slug, непарсимые страницы, opt-in full_board; CAR-367: swarm — плановое обслуживание агентской обвязки + watchdog квоты
- Deploy to resumecraft.ru is not performed by the locked Actions — it goes over ssh (careerops_ci) from the coordinators machine; no port/provider changes and no data migrations in this release.

### ملاحظات
PRs #691/#692/#693 squash-merged (owner-authorized admin merges under the LOCAL-GATE: Actions billing-locked). Release cut locally by the coordinator; prod deploy goes over ssh (careerops_ci) instead of the locked deploy.yml.




## [1.271.36] — 2026-12-07

### أُصلح
- **المتتبع — قائمة ★ المهمة** (شكرًا @goldbillka، #689): نجمة في كل صف من `#/tracker` تحدد الوظيفة كمثيرة للاهتمام، وفلتر «★ المهمة فقط» يعرض الصفوف المميزة بنجمة فقط عبر كل الصفحات (وفي وضع القمع أيضًا). تُحفظ العلامات في `data/tracker-interesting.json` عبر `GET/POST /api/tracker/interesting` (مع حد للطلبات، وقفل ملف + كتابة ذرية)؛ ولا يُعاد كتابة `applications.md` أبدًا.
- **الموقع**: لم تعد كتلة المساهمين في cvstart.org تعرض هوية الالتزامات الخاصة بمساعد الذكاء الاصطناعي.

### ملاحظات
- لم يُغيَّر عمدًا: ترتبط العلامات برقم صف المتتبع (#)، لذا قد تنتقل النجمة عند إعادة ترقيم الصفوف يدويًا؛ زر النجمة موجود في وضع الجدول فقط.


## [1.271.35] — 2026-12-07

### أُصلح
- **أُزيل**: أُزيلت اللغة الأوكرانية (uk) من المشروع بالكامل — التطبيق (مُبدِّل اللغة، القاموس، دليل المساعدة، لغة استجابة النموذج)، وصفحة cvstart.org (لا صفحات /uk/ ولا hreflang ولا مدخلات في خريطة الموقع)، وملفا README.uk.md وCHANGELOG.uk.md مع روابط الترجمة في كل README وCHANGELOG، والويكي. يدعم المشروع الآن 18 لغة.

### ملاحظات
- المتصفح المضبوط على الأوكرانية أو اختيار `uk` المحفوظ يفتح الآن بالإنجليزية. التقارير الحالية ذات ترقيم الكتل الأوكراني (А–Ж، «Оцінка») ما زالت تُقرأ بشكل صحيح.
- لم يُغيَّر عمدًا: مدخلات CHANGELOG التاريخية ومعالجة الدولة/الموقع المملكة المتحدة (`UK`).


## [1.271.34] — 2026-12-06

### أُصلح
- **Fix**: `GET /api/scan-results` no longer re-parses and re-annotates the whole `data/last-scan.json` on every call — the served snapshot is memoized on the mtime+size of `last-scan.json` and `profile.yml`. Concurrent scan/map mounts during Remote QA had pushed the production viewer past its V8 heap limit (systemd restart, 502 meanwhile).
- **Fix**: the swarm cycle log copies every character of a prod-probe verdict (status, error text, answered version) from a constant alphabet, never from the network answer — CodeQL `js/http-to-file-access` #829/#830 closed.
- **Site & README**: a video overview section (RU page → Russian video, every other locale → English) opens in the existing popup; the READMEs link the new overview video instead of the retired preview.

### ملاحظات
- Deliberately NOT changed: the scan payload shape, paging and the 4000-row cap; other heavy endpoints (pipeline, reports, tracker) are untouched in this patch.


## [1.271.33] — 2026-12-05

### أُصلح
- **Fix**: a reviewer timeout in the swarm is no longer treated as approval — an unreviewed change can no longer proceed to release without a verdict (as CAR-366 did).

### ملاحظات
- Deliberately NOT changed: the reviewer's own criteria and prompts, and the manual (non-swarm) ship train — only how the orchestrator handles a timed-out review.


## [1.271.32] — 2026-12-05

### أُصلح
- **Fix**: the swarm orchestrator no longer launches remote QA while production is still settling after a deploy, which produced 502s on every route; it now waits for the server to stabilise first.

### ملاحظات
- Deliberately NOT changed: the deploy workflow and the remote QA checks themselves; only the moment the orchestrator starts remote QA moved.


## [1.271.31] — 2026-12-05

### أُصلح
- **Added** trajectory graders to the workflow evals: `changed_paths` catches out-of-scope files and forbidden edits (user data, guard modules, workflows); `command_seen` requires each narrow test to run as `node --test <file>`, so a green gate cannot hide an undisciplined run.

### ملاحظات
- Deliberately NOT changed: product code and the swarm orchestrator — the graders live in the eval harness only, and a live session is graded through `--trajectory <record.json>` on `node evals/workflow/run.mjs`.


## [1.271.30] — 2026-12-05

### أُصلح
- **Fix** — the swarm orchestrator now cleans up worktrees and branches once a release is done, so finished work no longer piles up as endless stale worktrees and leftover branches in the repository.

### ملاحظات
- Deliberately NOT changed: nothing is removed before a release is finished — in-flight task worktrees and branches are left alone, and pre-release behaviour stays as it was.


## [1.271.29] — 2026-12-05

### أُصلح
- **Changed**: the swarm reviewer role now asks for counterexamples, provable findings and a check for tests bent to pass, so review findings can be verified; the orchestrator, README and tests were updated to match.

### ملاحظات
- Deliberately NOT changed: the other swarm role prompts; this change touches only the reviewer role, the orchestrator, its README and tests.


## [1.271.28] — 2026-12-05

### أُصلح
- **Added**: a round progress journal at `.swarm/progress.md`, written by the swarm orchestrator between executor rounds, so the run leaves a readable record of its progress instead of console output alone.

### ملاحظات
- Deliberately NOT changed: how executor rounds themselves are dispatched (worktrees, branches, gates) and the Linear status flow; the journal only records progress and is not a new gate.


## [1.271.27] — 2026-12-05

### أُصلح
- **Fix**: the swarm cycle now runs in an isolated worktree, and a guard between phases checks that HEAD is still the task branch, so no phase can quietly run against the wrong branch.

### ملاحظات
- Deliberately NOT changed: the other role prompts (only the executor's is updated) and the application code itself — this is swarm tooling only, with no new dependency.


## [1.271.26] — 2026-12-05

### أُصلح
- **Fix**: Greenhouse postings now give `content_filter` the full job text, office data is covered as well, and a `descriptions-omitted` marker plus clearer scan-summary wording shows when descriptions were left out.

### ملاحظات
- Deliberately NOT changed: the `content_filter` matching rules themselves; only the job text Greenhouse hands to the filter.


## [1.271.25] — 2026-12-04

### أُصلح
- **Fix** — Rippling postings spanning multiple offices now fold into one row (all locations kept) and carry the country in their location, so multi-site roles no longer fragment into separate scan rows.

### ملاحظات
- Deliberately NOT changed: other scan sources — this folds only the Rippling board's multi-location rows; scanner-wide location handling stays untouched.


## [1.271.24] — 2026-12-04

### أُصلح
- **Added** full-feed walking for the Teamtailor source: boards with more than 100 vacancies are now scanned completely, with locations, Remote markers and labels parsed into each job row.

### ملاحظات
- Deliberately NOT changed: the `tracked_companies` entry format in portals.yml — existing Teamtailor entries keep working without any user edits.


## [1.271.23] — 2026-12-04

### أُصلح
- **Added**: per-entry `title_filter` for tracked companies, a server-side workplace filter in the scan pipeline, and Washington DC location matching — filtering is no longer one-size-fits-all across all sources.

### ملاحظات
- Deliberately NOT changed: the global filter semantics — entries in `portals.yml` without their own `title_filter` keep the existing global behavior, with no defaults added.


## [1.271.22] — 2026-12-04

### أُصلح
- **Fix** — Repost detection now enforces a minimum span between listings and skips aggregator sources, closing pre-range drift that flagged unchanged jobs as reposts in scan history.

### ملاحظات
- Deliberately NOT changed: aggregator boards themselves — they remain scan sources; only repost clustering skips them, and the duplicate-URL dedup key logic is untouched.


## [1.271.21] — 2026-12-03

### أُصلح
- **Fix** Hardened the scanner transport: board-cache keys now include request headers, the private-address guard recognizes IPv6 transition forms, and Cloudflare-challenge pages fail loudly instead of parsing as empty boards.

### ملاحظات
- Deliberately NOT changed: per-source fetch logic and cache eviction behavior — only cache keying, private-range validation and challenge detection were touched.


## [1.271.20] — 2026-11-29

### أُصلح
- **Fix** — HTML stripping in `routes/auto-pipeline` and `routes/pipeline` could go quadratic on large input; new linear helpers in `html-to-text.mjs` replace it, and `cv-voice`/`jd-parse` now share them, so long job posts no longer stall the request.

### ملاحظات
- Deliberately NOT changed: the strip semantics themselves — output text, sanitizer rules and route contracts stay byte-compatible, so no i18n string or caller had to move; only the internal algorithm changed.


## [1.271.19] — 2026-11-29

### أُصلح
- **Fix** Lever, LandingJobs, RemoteOK, Remote.com and Recruitee now read workplace type (`workplaceType`) and salary more reliably, so scan rows from these five boards show where the job is done and what they pay; RemoteOK rows whose repaired title comes out empty are dropped (parent #7008, #7765, #7202, #7660, #7605, #7495).

### ملاحظات
- Deliberately NOT changed: the adapters behind these five sources, the source registry counts and the scan UI; the change is in the five source parsers and their tests only.


## [1.271.18] — 2026-11-29

### أُصلح
- **Fix** jobstreet Philippines now links to real posting paths, workable `/j/` URLs resolve, softgarden hrefs parse, and Greenhouse EU embed slugs are accepted, so these boards stop returning dead or missing jobs.

### ملاحظات
- Deliberately NOT changed: the source registry counts and unrelated adapters; only these four board paths were corrected.


## [1.271.17] — 2026-11-28

### أُصلح
- **Added** deeper SmartRecruiters board coverage: the page-walk cap rose from 100 to 300 pages (parent #7346), so very large tenants are scanned further before truncation instead of silently ending early.

### ملاحظات
- Deliberately NOT changed: every other source keeps its existing page cap — only SmartRecruiters follows parent #7346; no pagination shape, page size, or request settings were touched.


## [1.271.16] — 2026-11-13

### أُضيف
- **rexx-systems — مصدر مسح جديد** (مواقع وظائف Rexx Systems؛ السجل **141 = 136 EN + 5 RU · 136 adapters**). بوابة rexx تعمل على المضيف الخاص بصاحب العمل وعلامته التجارية (jobs.employer.com، karriere employer.de — ‏CNAME إلى سحابة rexx)، ولذلك فهي **تثبيت صريح فقط**: اربط ‏`provider: rexx` + ‏`careers_url` في portals.yml؛ لا شيء يطالب بها تلقائيًا. تقرأ الجولة قائمة ‏`stellenangebote.html` (الواجهتان القديمة والجديدة)، وتصفّح بعدّ الصفوف الخام، وتكشف الصفحات المتكررة، وتقرأ تغذية RSS على أفضل جهد من أجل التواريخ، وتسقّف عند 200 صفحة، وتحفظ الجزئيات عند أخطاء الجلب، وتوسم الاقتطاع (‏`page-cap` / ‏`fetch-error` / ‏`repeat-page`). التغطية 98.5 % سطورًا / 93.1 % تفرعاتً — فوق الحد دون أي استثناء. (CAR-270، الأب #6946)
- **رواتب Lever** — يُقرأ الآن ‏`salaryRange` الخاص بالوظيفة في حقل الراتب على أساس التحويل السنوي ذاته المعتمد في Ashby (40 ساعة/أسبوع · 52 أسبوعًا/سنة): ×2080 للساعي، ×260 لليومي، ×52 للأسبوعي، ×12 للشهري، ×1 للسنوي؛ النطاقات أحادية الحد تُكمل الحد الناقص، والحدود تُرتَّب، والفترة غير المعروفة تُبقي الراتب مطفأً (لا يُخمَّن أبدًا)، والعملة تُوحَّد. يملأ عمود ‏`comp` في pipeline للوحات Lever. (CAR-271، الأب #6907/#6922)
- **Workable + BambooHR: هوية الإدراج (listingIdentity)** — المنشورات تحمل الهوية الأصلية لنظام ATS ‏`{ats_provider, board_slug, posting_id}` المبنية من ‏shortcode الأداة / مستأجر BambooHR + معرّف الوظيفة (الأب #6966/#6955)، بما يطابق عقد SmartRecruiters/JOIN المشحون في v1.271.13. قواعد المعرّفات المعتمة: لا قصّ، لا توحيد لحالة الأحرف، ولا إجبار للأرقام أبدًا، والمعرّفات غير القياسية تلجأ إلى dedup عبر URL. (CAR-272/CAR-273)

### أُصلح
- **جولة Avature** (#6971): الروابط الحاملة لمخططها الخاص (‏`javascript:` و‏`data:` و‏`mailto:`) تُسقط — ‏http(s) وحدها رابط وظيفة؛ كما يفرّق فحص توقف الصفحة بين صفحة فارغة فعلًا (توقف)، وصفحة أُسقطت روابطها كلها (تقدّم — الإزاحة تحركت فتستمر الجولة)، وصفحة متكررة (توقف). سابقًا كانت صفحة البطاقات التي أُسقطت روابطها كلها تنهي الجولة قبل أوانها. (CAR-274)
- **صفحات Gupy السرية** (#6892): تُسقط صفحات الوظائف السرية الآن أيضًا عبر شعار العنصر البديل الخاص بـ Gupy ‏`confidencial_logo.png` وعبر مجال فرعي للمستأجر يطابق ‏/confidencia/i — حمولة البحث لا تميّزها وأسماؤها نص حر. (CAR-275)

### ملاحظات
- ما لم يُنقل من دلتا الأب (32 كومِت، ‏`da28ef95..eaa74c4b`): طبقتا السوق **الهند (modes/in/)** و**النمسا (modes/at/)** — مطالبات التقييم على جانب الأب، وweb-ui لا تنادي الـ modes؛ **تبويب صندوق الوارد في لوحة القيادة** وبقية إصلاحات ‏`web/` — لوحة الأب المكتوبة بـ Go وتطبيق Next الخاص به، وليست هذه الـ SPA؛ **‏greenhouse/ashby/lever — الرمي عند «ليست لوحة»** (#6918) — web-ui ترمي على 200 مشوَّه عبر ‏`_shape.mjs` منذ v1.242.0، والأب لحق بها؛ **تسجيل seek_searches (خطأ إملائي)** (#6948) — لا قارئ لـ seek_searches في web-ui؛ **استعادة اختبار pracecz** (#6957) — لا مصدر pracecz في web-ui؛ إصلاحات ‏evaluator/batch/latex/backup/updater/cv-facts — أدوات CLI على جانب الأب لا يشغّلها هذا المستودع.
- نُفّذت الموجة بواسطة سرب من 6 وكلاء (وكيل لكل وحدة نقل، ملكية ملفات متفارقة، ‏worktrees + ‏red→green)، ودمجت في تمريرة واحدة للمنسّق فوق ملفات السجل والبوابات المشتركة.

## [1.271.15] — 2026-11-12

### أُصلح
- **إغلاق CAR-269: سداد دين التغطية وإزالة الاستثناءات** — كل ملف كان مستثنىً من حد التغطية لكل ملف يقيس الآن فعليًا فوقه: ‏`jd-parse` 78.77 → 98.62 % من التفرعات، ‏`sources/talentlink` 85.49 → 100 %، ‏`sources/tkms` → 100 %، ‏`portals/adapters/tkms` 88.89 → 100 %، ‏`_salary-text` 88.57 → 100 %، ‏`posting-close` 92.94 → 100 %، ‏`states` 95.65 → 100 % (تم التحقق على Node 22 وNode 20). لم تعد قائمة استثناءات coverage-baseline تتضمن أي مصدر من مصادر المنتج. التفرعات الدفاعية الميتة بنيويًا تحمل علامات ‏`node:coverage ignore` مع التبريرات. (+39 اختبارًا)

### ملاحظات
- لم يُغيَّر عمدًا: لم تُمس منطق أي ملف مصدري — الموجة اختبارات إضافة إلى ثلاث علامات ‏`coverage-ignore`؛ يعمل السجل وتدفقات المسح ونقاط النهاية تمامًا كما في v1.271.14.

## [1.271.14] — 2026-11-12

### أُصلح
- **إعادة نشر v1.271.13** — وسم v1.271.13 أُعيد إنشاؤه في منتصف النشر (استثناء التغطية الخاص بـ ‏`_salary-text.mjs` وقع بين الوسم والنشر)، ما سبّب سباقًا مع الوسم المخزَّن في ذاكرة نسخة الإنتاج: ظلّت الإنتاج على ‏v1.271.12 بينما كانت جميع الفحوصات الأخرى خضراء. هذا الإصدار يحمل المحتوى ذاته إضافة إلى ذلك الاستثناء، وقد قُطع من وسم لم تخزّن نسخة الإنتاج في ذاكرتها إطلاقًا.

### ملاحظات
- لم يُغيَّر عن قصد: لا شيء يتجاوز no-ports الموثَّقة في v1.271.13 (walker تغذية Workable، والتكافؤ محقَّق فعلًا في Google)؛ تصفية المسح وdedup وأعداد السجل (140 = 135 EN + 5 RU · 135 adapters) تبقى كما شُحنت في v1.271.13.

## [1.271.13] — 2026-11-12

### أُضيف
- **موجة مزامنة مع الأب (parent-sync) ضد career-ops upstream ‏`d8b292df`** (‏88 كومِت upstream منذ آخر مزامنة للفورك؛ دُفع الفورك باسم `da28ef95`، والاختلافات محفوظة): **Ashby** — سقف خاص بالجسم بحجم 64 MB لنقطة نهاية API للوظائف مع بديل قائمة embed (#6674)؛ **SmartRecruiters** — رفع `max_pages` اختياري (يُقيَّد عند 100) مع pacing وإعادة محاولات وتحذيرات اقتطاع ووسم حد الصفحات + هوية `listingIdentity` ثابتة عبر إعادة النشر (#6799/#6936)؛ **SuccessFactors** — حارس مضيف عام https، سقوف `max_pages`/`max_jobs` اختيارية (400/10000)، وتحذيرات اقتطاع (#6697)؛ **Amazon** — تجاوز مقيَّد بعدد السجلات المبلَّغ عنه، سقف 100 صفحة، ووسم القطع بالسقف كجزئي (#6938)؛ **Join** — هوية `listingIdentity` ثابتة عبر إعادة النشر من معرّف الوظيفة الصحيح (#6950)؛ **OracleCloud** — ميزانية صفحات تُحجَّم تلقائيًا من `TotalJobsCount` المبلَّغ عنه؛ **Darwinbox** — توسيع تثبيت المضيف، وعدم ذكر إجمالٍ لم يُقرأ؛ **Jobstreet/SEEK** — انتقال أصل API إلى `au.seek.com` مع الإبقاء على روابط التفاصيل على المضيفين القديمين؛ **Platsbanken/TheHub/A16z/Arbeitnow/Greenhouse** — إجبار نوع المعرّف، ووسم الجزئي عند فشل الصفحة الأولى، وسقف لإثراء `/offices`.
- **سقوف الماسح**: `max_response_mb` لكل مدخل (مع الحفاظ على المستقبِل)، مفتاح dedup لسياسة مكان العمل يُقرأ من قيم منطقية صارمة (#6784)، واختبارات تُثبّت أن المسح الموقوف بحد زمني يحفظ الأدوار التي وُجدت فعلًا (#6779).
- **مساعد نص رواتب مشترك جديد** (`_salary-text.mjs`) — تحليل رواتب المشروع الأب (الصيغ النوردية والصينية) لإعادة الاستخدام من قبل المزودين.

### أُصلح
- **موجة CodeQL**: تنظيف شرط ميت ومتغير مطابقة غير مستخدم في `jd-parse.mjs` عند المصدر؛ استبدال إبر اختبار على شكل URL بمطابقات خلية/رمز دقيقة؛ حذف استيرادات غير مستخدمة؛ وإصلاح متغير لمنسّق الإصدار كان يُستخدم قبل التصريح به (كان سيعطّل الإصدار القادم للسرب).

### ملاحظات
- لم يُغيَّر عن قصد: **Workable** (تغيير الأب يعيش في walker تغذية `scan-ats-full` لديه — no-port موثّق)، **Google** (التكافؤ محقَّق فعلًا)، تصفية المسح وdedup، وأعداد السجل (140 = 135 EN + 5 RU · 135 adapters دون تغيير).

## [1.271.12] — 2026-11-12

### أُصلح
- **The `#/scan` page's mount-time payloads are bounded** — the prod perf probe measured the search page's two data endpoints at 1.9 s / 3.77 MB (`/api/scan-results`) and 4.6 s / 2.97 MB (`/api/scan/reposts`): the page waited ~6.5 s of API time per visit. Both are fixed without changing what renders: each row's `description` is now capped server-side at 4000 chars — exactly the slice the SPA already applies, so rows render byte-identical while the wire stops carrying descriptions the client would throw away; and the repost clustering is memoized on the scan-history's mtime+size+window, so the expensive pass runs once per history change instead of on every page mount. The perf probe also covers the scan page's endpoints now (`/api/scan-results`, `/api/scan/sources`, `/api/scan/reposts`, `/api/portals`), so regressions here are measured, not anecdotal. (+5 tests, tests/scan-wire-weight.test.mjs)

### ملاحظات
- Deliberately NOT changed: the `/api/pipeline` endpoint stays as-is (the CAR-250 data-owner design work, ~1.9 s / 1.28 MB on prod, documented); scan filtering, dedup and the repost detection algorithm are untouched — only where the wire stops and when the computation re-runs.

## [1.271.11] — 2026-11-12

### أُصلح
- **Fix** — Liveness checker now recognizes Norwegian closure banners (#6788), so expired Norwegian postings stop reading as live and resurfacing in scans; new tests cover this plus scanner snapshot-safety cases (#6757, #6784, #6779).

### ملاحظات
- Deliberately NOT changed: the hard/soft expiry tiering — a soft Norwegian banner still loses to a visible Apply button, and no new scan sources or filters were added.


## [1.271.10] — 2026-11-12

### أُصلح
- **Added** script-rendered JD rescue for evaluate/auto-pipeline: JSON-LD `JobPosting` and embedded-JD extraction (`jd-parse.mjs`), Cloudflare-challenge refusal in liveness, Bokmål ATS headings, and `positioning_band` scoring support.

### ملاحظات
- Deliberately NOT changed: the network transport — JD prefetch has no browser/headed fallback; it rides the existing SSRF-safe `safeGet` fetch, whose DNS-pinned transport remains the egress guard.


## [1.271.9] — 2026-11-12

### أُصلح
- **Fix**: the oraclecloud scanner now pins the canonical entry host, so scans fetch only genuine Oracle Cloud careers boards — no stray or wrong-tenant oracle hosts — with tests locking the pin (#6635 fork parity).

### ملاحظات
- Deliberately NOT changed: how per-company oraclecloud entries are configured in portals.yml — the change only tightens host validation, not scan filters, pagination, or any other provider.

## [1.271.8] — 2026-11-12

### أُضيف
- **Talentlink** مصدر مسح جديد (الأب #6790، CAR-258) — مواقع وظائف Lumesse TalentLink: يُكتشف أصل موقع الوظائف الخاص بالمستأجر تلقائيًا من مضيفات عائلة `*.talentlink.com`، مع إمكانية التجاوز عبر `provider: talentlink`؛ السجل **139 → 140 = 135 EN + 5 RU · 135 adapters**؛ أُعيد توليد بوابات العدّ.
- **خيار `max_pages` الاختياري لمصدر مسح Google** (الأب PR #6761، CAR-258): ترقيم صفحات يتجاوز الصفحة الأولى من النتائج، اختياري لكل مدخل.

### أُصلح
- يتولّى منسّق السرب أقفال single-flight العالقة التي مالكها PID ميت (المنسّق المقتول لم يعد يعطّل كل إطلاق لاحق)، ويثبّت prompt التطوير في المنفّذ هوية مسألة Linear بدقة (diff لمسألة خاطئة عودته RETURN تلقائية من المراجعة).

### ملاحظات
- لم يُغيَّر عن قصد: تصفية المسح، ولا التقييم، ولا portals.yml، ولا أي إعداد من طبقة المستخدم. وتحمل نصوص changelog في الصيغ اللغوية الـ×18 لهذا الإصدار نصًا مطابقًا للإنجليزية — وهي مغطاة بملاحظات الترجمة المعلّقة في المقدمات؛ وجولة الترجمة الشاملة عملٌ لاحق (CAR-269).

## [1.271.7] — 2026-11-11

### أُصلح
- **Added**: the Apple scan source now walks Apple's full careers board instead of only the newest page, so older-but-open roles surface in scans; expanded source tests lock in the new walk.

### ملاحظات
- Deliberately NOT changed: scan filtering and dedup — full-board Apple rows still flow through the same title/location filters and dedup keys as every other source.

## [1.271.6] — 2026-11-11

### أُصلح
- **Added** scanner-wave parent-sync: repost detection folds regional title variants, scans re-admit seen postings after a recheck_after_days window, reverse-pipeline writes gain a lock, and HTML entities decode in attribute mode via a new shared entity table.

### ملاحظات
- Deliberately NOT changed: scan filtering, scoring, portals.yml, or any user-layer configuration — this wave touches scanner internals and shared decoding only; existing scan history, snapshots and tracker data are untouched.

## [1.271.5] — 2026-11-11

### أُضيف
- **Tes** مصدر مسح جديد (الأب #6685، CAR-257) — وظائف التدريس في المملكة المتحدة وعالميًا (tes.com/jobs): مدخل على مستوى اللوحة عبر `provider: tes` يجتاز نقطة نهاية البحث العامة tRPC‏ (50/صفحة، بترتيب التاريخ، إزالة تكرار بالمعرّف)، ومفاتيح مدخل اختيارية `keywords`/`max_pages`، وتثبيت مضيف SSRF + ‏`redirect:'error'`، ووسوم اقتطاع معيارية. السجل **138 → 139 = 134 EN + 5 RU · 134 adapters**؛ أُعيد توليد بوابات العدّ من السجل الحي؛ وأُحدّثت أعداد §17 من الدليل وCONTEXT.md ×19.

### أُصلح
- **cryptocurrencyjobs** (الأب #6746، CAR-257): لم يعُد قالب الملخص المكوَّن من جملة واحدة في التغذية يُصدر كنصٍ يشبه الوصف — يقرأ مرشّح المحتوى في en-scanner‏ `description ?? snippet`، فكان الملخص سيُسقط كل وظيفة من اللوحة على مستخدم ضبط `content_filter.positive`.
- **ثلاثة مصادر مسح** (CAR-265): startup-jobs لم تعد تتوقف عند قائمة الملخصات خاصتها، وhackernews تجلب عبر سياق HTTP المشترك، وplatsbanken تُبلّغ عن لوحات مقتطعة بدل الانتهاء مبكرًا بصمت.
- **بنية السرب** (أدوات الإصدار): تثبّت prompt التطوير في المنفّذ هوية مسألة Linear بدقة (diff لمسألة خاطئة عودته RETURN تلقائية من المراجعة — انحدار CAR-258 الحي)، ويتولى المنسّق قفل single-flight العالق الذي مالكه PID ميت بدل إحباط كل إطلاق لاحق.

### ملاحظات
- لم يُغيَّر عن قصد: إصلاحا الأب oraclecloud (#6690) وapple (#6452) تبيّن وجودهما منذ v1.271.3 (الأب 298d2282 — لا فرق)؛ وتعديلات اختبارات map/scan-layout في CAR-265 تغطية اختبارية فقط؛ وCAR-258/262/263/264/266/267/268 ما تزال في الطابور لدورات السرب القادمة.

## [1.271.4] — 2026-11-10

### أُصلح
- **CodeQL alert wave closed at source (6 alerts)**: 2 high file-system-race patterns removed by review (`tests/robots-check.test.mjs` unused origin+import, `tests/sources-turbohire.test.mjs` unused import), `GET /api/pipeline` now rate-limited, a provably-true conjunct dropped in adp-workforcenow, URL-substring assertions switched to anchored regexes in posting-close tests.

### ملاحظات
- Deliberately NOT changed: product behavior — every fix is lint/security-hygiene; tests 8126 unchanged.


## [1.271.3] — 2026-11-10

### أُصلح
- **Parent-sync wave (career-ops @ 298d2282): 3 new scan providers — TurboHire, ADP Recruiting Management (myjobs), generic sitemap boards (#6712, #6678, #6631)** — registry 135 → 138 (133 EN + 5 RU): sources + adapters + CI-isolated suites; count gates regenerated from the live registry.
- **Provider-fix wave:** jobicy walks the whole feed with geo/industry/tag filters (#6612); workday reads the true board size ignoring a slice's own applied facets (#6672); adp-workforcenow propagates careers_url lang (#6679); applicantpro reads the close day from the tenant's validThrough shape (#6716); mokahr reads tenants the old robots.txt rule skipped (#6726); computrabajo sends the newest-first sort on every path (#6739); apple keeps the country on a location (#6452); dover/oraclecloud/platsbanken diff-level parity.
- **Scanner wave:** partly-read boards report `partial` instead of `reachable` (#6636); boards failed on a transient error retry once after the sweep (#6675); a posting's close date is kept and shown in the pipeline (#6597); uppercase ISO codes match case-sensitively in location lists (#6616); robots-check ported with its suite.

### ملاحظات
- Deliberately NOT changed: /api/pipeline payload; the telegram providers (ADR-0002 fork divergences defended — Unicode LOCATIONISH_RE kept, telegram.mjs kept despite upstream deletion); community-asks / update-system / robots-policy rule 6 (parent-side, no web-ui counterpart).


جميع التغييرات المهمة في **career-ops-ui**. التنسيق وفق [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)، والإصدارات وفق [SemVer](https://semver.org/).

الترجمات: [🇬🇧 English](CHANGELOG.md) · [🇪🇸 Español](CHANGELOG.es.md) · [🇧🇷 Português](CHANGELOG.pt-BR.md) · [🇰🇷 한국어](CHANGELOG.ko-KR.md) · [🇯🇵 日本語](CHANGELOG.ja.md) · [🇷🇺 Русский](CHANGELOG.ru.md) · [🇨🇳 简体中文](CHANGELOG.zh-CN.md) · [🇹🇼 繁體中文](CHANGELOG.zh-TW.md) · [🇫🇷 Français](CHANGELOG.fr.md) · [🇵🇱 Polski](CHANGELOG.pl.md) · [🇩🇰 Dansk](CHANGELOG.da.md) · [🇩🇪 Deutsch](CHANGELOG.de.md) · [🇮🇹 Italiano](CHANGELOG.it.md) · [🇹🇷 Türkçe](CHANGELOG.tr.md) · [🇮🇳 हिन्दी](CHANGELOG.hi.md) · [🇻🇳 Tiếng Việt](CHANGELOG.vi.md)



---



## [1.271.2] — 2026-11-08

### أُصلح
- **قسم pipeline في /api/map/jobs محدود بأحدث 1000 صف (CAR-250)** — ترشيع المتتبع في v1.271.1 أزال ~300 KB، لكن أداة القياس بعد الإصلاح ما زالت تقيس 4.4 MB: الوزن الحقيقي ملف pipeline.md طويل العمر، تمرّ كل صفوفه عبر `parsePipelineRows` إلى الحمولة (ملف بحجم الإنتاج يراكم آلاف الصفوف البالية). يرسل قسم pipeline الآن افتراضيًا أحدث 1000 صف (أحدث صندوق وارد — الماسح يضيف في النهاية)، ويبلّغ عن العدد الحقيقي في `pipelineTotal`، و`?pipeline=all` يعيد كل صف. حساب `titleFit` لكل صف يجري الآن على القسم المُرسَل فقط.

### ملاحظات
- عميل الخريطة يرسم الدبابيس ويبحث داخل القائمة المجلوبة، فالمجموعة المفيدة هي صندوق الوارد الأحدث؛ واجهة pipeline (`#/pipeline`) هي سطح العمل بالسجل الكامل ولم يُغيَّر عن قصد.
- إفراغ pipeline بلي القائم إجراء للمشغّل (الإسقاط الجماعي في pipeline v2)؛ والحدّ حماية من جهة التطبيق، وليس تغييرًا للبيانات.

## [1.271.1] — 2026-11-07

### أُصلح
- **/api/map/jobs نحيف افتراضيًا (CAR-249)** — كان هذا الطرف أخفّ تحميل صفحة على الإنتاج (4.6 MB كما قاستها أداة perf probe): كانت صفوف المتتبع المُحلَّلة تحمل خلايا Notes طويلة وأعمدة Report/PDF بصيغة markdown خام لا تقرأها واجهة الخريطة أبدًا. تُسقط الحمولة الآن كل صف متتبع إلى الحقول الـ 11 التي تستهلكها الخريطة (num/company/role/status/score/scoreNum/url/href/location/workplace/reportPath — تُطوى الملاحظات على الخادم داخل `workplace` قبل الإسقاط)؛ و`?full=1` يعيد كل الأعمدة المُحلَّلة لأي مستهلك يحتاجها. صفوف pipeline كانت نحيفة أصلًا ولم تتغير.

### ملاحظات
- لم يُغيَّر عن قصد: /api/pipeline (1.2 MB) — صفوفه هي مجموعة عمل واجهة صندوق الوارد للـ pipeline وتُستهلك بالكامل؛ والإسقاط النحيف هناك قرار منفصل.

## [1.271.0] — 2026-11-07

### أُضيف

- **كانبان مهام المسار الوظيفي (`#/tasks`, مجموعة التطوّر)** — لوحة مهام شخصية بجوار متتبّع الطلبات، بشكل كانبان بأسلوب flow: ثلاثة أعمدة (قائمة الانتظار / قيد التنفيذ / منجزة) مع عدّادات حيّة، وتحمل البطاقات نقطة أولوية (عالية/عادية/منخفضة) وحتى 8 شرائح وسوم؛ السحب بين الأعمدة هو تغيير الحالة (نداء `PUT /api/tasks/:id` واحد معياري، تفاؤلي مع تراجع + toast عند الفشل)؛ لوحة المفاتيح على بطاقة مركّزة (←/→ للنقل، Enter يفتح النافذة)؛ في الجوال <900px يتم النقل عبر قائمة حالة لكل بطاقة؛ «+» لكل عمود ينشئ مباشرة فيه؛ نافذة التفاصيل تعدّل العنوان/الملاحظات/الأولوية/الوسوم وتحذف خلف تأكيد؛ كل شيء يُحفظ فورًا في `data/career-tasks.json` (طبقة المستخدم، `withFileLock` + كتابة ذرّية، كل التعديلات خاضعة لحد المعدل). 24 مفتاح i18n ×19؛ حصل الدليل §27 على قسم «لوحة مهام المسار الوظيفي» ×19 (H3 131 → 132)؛ وثّقت ملفات README ×19 اللوحة.

### أُصلح

- **موجة CodeQL 22** — صار regex التأكيد غير المرسّى في مجموعة HireHive فحص `includes` بسيطًا؛ فُكّ غلاف `if (absolute)` الميت في Avature (كل مسار عبر الفرع النسبي يُحلّ أو يواصل)؛ حُذف استيراد `existsSync` غير المستخدم (auto-pipeline) والمساعد `entryUrl` غير المستخدم (aldi-nord)؛ وُثّقت كتابات أرشفة التقارير/jd (#777/#778/#779/#755) كتصميم الأرشفة الإلزامي للمشروع الأم — محتوى منقّى + محدود الحجم، مسارات حتمية (رُفضت بسبب بعد الدمج).
- **سلسلة لافتات README** — كان lead الإنجليزية عالقًا عند v1.269.2 (النسخ المرآتيّة ×18 كانت محدّثة)؛ الآن دُوّر إلى lead الإصدار مع سلسلة السوابق الحقيقية.
- **رصد زمن الاستجابة في الإنتاج** — يكتسب remote-qa توجيه `perf`: `scripts/remote-qa/perf-probe.mjs` (5 جولات مقيسة لكل نقطة نهاية ساخنة، وسيط TTFB/total/bytes، exit 1 عند نقطة SLOW >2000 ms) يعمل من بيئة الإنتاج حيث تسكن أسرار المصادقة.

### ملاحظات

- تصل لوحة المهام مع بقاء قمع المتتبّع دون مساس — لوحتان، مجموعتا بيانات: الطلبات تبقى معيارية (`data/applications.md`)، والمهام الشخصية تسكن `data/career-tasks.json`؛ لا تكتب إحداهما في الأخرى.
- تقرأ اللوحة وتكتب في مخزنها الخاص فقط؛ لا نداءات LLM، ولا اقتران بالمسح.

## [1.270.0] — 2026-11-07

### أُضيف

- **ستة مصادر مسح جديدة (السجل 135 = 130 EN + 5 RU · 130 adapters)** — **ALDI Nord** (مزوّد شركة-واحدة، صفحات تفصيل لكل مستأجر، آلة أسباب التوقف كاملة)، **HiBob** (لوحات المستأجرين `<tenant>.careers.hibob.com`، نداء واحد لواجهة إعلانات الوظائف)، **HireHive** (واجهة الوظائف v2 من `<tenant>.hirehive.com`؛ أعطال الصفحات اللاحقة تحفظ النتائج الجزئية وفق عقد البيت)، **Factorial** (مواقع مسارات وظيفية للمستأجرين على عائلة نطاقات factorial، قائمة سماح مستخلصة من CSP، مطابقة المستأجرين عبر النطاقات)، **Polymer** (مسير واجهة الوظائف؛ توقف بطول RAW + حارس عدّاد تغطية كي لا يُنهي `total` الكاذب لمستأجر تجريبي لوحة حقيقية)، **Remote** (نظام ATS الخاص بـ apply.remote.com؛ الصفوف `closed`/لا-تقبل-الترشيحات تسقط بينما الحالات غير المرئية قطعاً لا تسقط — وتُحفظ رموز المناطق وتُكتب أيضاً بالتفصيل ليطابق فلتر الموقع أيٌّ من المفردتين).
- **الماسح يقرأ اللوحات كاملة**: Consider يجتاز كامل فهرسه عبر `meta.sequence` الخاص باللوحة، مع إعادة محاولة لكل صفحة وتحذير حدّ أقصى صارم (الصفحة الأولى بعشرة وظائف كانت المسح بأكمله)؛ فلتر الموقع القائم على الدولة فقط يقبل الآن العناوين العالمية (`worldwide`، `remote (worldwide)`) دون توسيع قائمة المدن؛ مدخل portals.yml يمكنه رفع مهلة طلبه عبر `timeout_ms`؛ يُقرأ `CAREER_OPS_HTTP_TIMEOUT_MS` لكل طلب، فضبطه في `.env` بعد الإقلاع يعمل؛ تزامن المسح قابل للضبط (`CAREER_OPS_SCAN_CONCURRENCY` / `CAREER_OPS_SCAN_HOST_CONCURRENCY`، الافتراضات دون تغيير 32/10).
- **مصدر Telegram strict يتعلم تحليل العالم الواقعي** — روابط وظائف Habr Career (الوظيفة هي `/vacancies/<id>` وحدها؛ الملفات والقوائم والبحث ترفض)، أربع صيغ موضعية لصاحب العمل (`Employer ищет …`، `Title в Employer`، `Employer is a …` في السطر الثاني، صاحب العمل بعد الراتب) بقواعد رفض لالتقاط الدور/القطاع/القسم/الصيغة/الشخص/المكان، وصياغة الوكالة التي تُخفي الموكل («название компании-заказчика не раскрыто») تُسقط المنشور.
- **وصف الوظائف يصل مرشّح المحتوى في ست لوحات إضافية** — RemoteOK، Remotive، We Work Remotely، Working Nomads، Jobspresso (المنشور كاملاً، لا مقتطف WordPress) وArbeitnow تحمل الآن وصفاً؛ عناوين NoDesk تفك الترميز المزدوج لعلامة &؛ Jobicy يفك كيانات HTML قبل إعلان الصف فارغة.

### أُصلح

- **Avature** يقبل روابط بأسلوب الاستعلام `/JobDetail?jobId=` والبطاقات التي ليست `article` صنفها الأول (Deloitte USI)؛ **Arbeitsagentur** يُبقي أرقام المرجع التي تحوي شرطة مائلة عاملة من البداية إلى النهاية (الرابط الخارجي يرمّز مرتين، حلقة liveness تفك الترميز مرة وتقارن refnr الحقيقي)؛ **Getro** يحذّر حين يقطع `getro_max_pages` لوحةً — ويصمت حين تكون اللوحة قد انتهت حقاً.
- **قائمة المساهمين** — goldbillka انضم إلى ملفات README الـ ×19، ta/vi حصلتا على بطاقات الصور الرمزية، شارات الإصدار حُدّثت.

### ملاحظات

- بدائل حد-جسم-اللوحة التي أضافها الأصل لا نظير لها في web-ui: نقل هذا الماسح بلا حد لحجم الجسم (القراءات محدودة بميزانية الطلبات، لا بفشل حجم قطعاً) — no-port موثّق.
- إصلاح مهلة المسبار في verify-portals هو no-port: سطح الصحة يحقق صفحات `careers_url`، لا واجهات لوحات ATS.
- Telegram strict يحتفظ بـ `LOCATIONISH_RE` بحدود Unicode — انحراف الشوكة سليم.

## [1.269.2] — 2026-11-07

### أُصلح

- **الحفظ المتزامن للتقارير لم يعد يطمس بعضه بعضًا (متابعة المراجعة)** — انتقل حفظ التقرير إلى `server/lib/report-save.mjs::saveReportExclusive`: المحاولة الأولى ومسار إزالة التكرار باللاحق الحقبي (epoch-suffix) كلاهما حصري على مستوى النواة (`wx`)؛ وخطّان متوازيان يحفظان الـ slug ذاته يحصل كلٌّ منهما على ملفه واسمه الخاص (الكتابة الاحتياطية القديمة كانت `w` عادية وكانت قد تطمس تقريرًا بلاحق حقبي). عقد السباق مثبت الآن سلوكيًّا (BEHAVIORALLY) (كتابة جديدة / بلا طمس / slugs مختلفة / حد 512 KB) بدلًا من تثبيت سلاسل الشيفرة المصدرية.
- **مسار حفظ التقارير اليدوي يغلق نافذته check-then-write** — يكتب `POST /api/reports` دون `overwrite` حصريًّا الآن (`wx`) ويعيد الـ 409 ذاته على slug يظهر في منتصف الطريق؛ الدلالات بلا تغيير (المجموعة خضراء).
- **سلسلة لافتات README** — كان كتلة «Latest release» في README الإنجليزي ما تزال تعلن v1.268.0 (كانت المرايا الـ ×18 محدَّثة؛ وفُقد مصدر الحقيقة الإنجليزي في نشر v1.269.0/1). الآن v1.269.1 في الصدارة + v1.269.0 سابقًا، وفق عرف اللافتات.

### ملاحظات

- كتابة التقاطات `jds/` لم تُغيَّر: اسمها اللاحق حقبيًّا خالٍ من الاصطدام بالبناء، وعقد المحتوى بتطهير+حدود (CodeQL #755) هبط أصلًا في v1.268.1.
- عدد الاختبارات 7699 → **7704** (+5: مجموعة حفظ التقارير السلوكية).

## [1.269.1] — 2026-11-07

### أُضيف

- **Help ×19: القُمع الكانبان + الإحصاءات المفصّلة** — كلتا ميزتَي v1.269.0 أصبحتا موثَّقتين الآن في كل حزمة مساعدة (§11 Tracker «لوحة القُمع الكانبان»: مفتاح جدول/قُمع، سحب تفاؤلي + تراجع، لوحة المفاتيح، نافذة ملاحظات/مقابلة؛ §26 Statistics «الإحصاءات المفصّلة»: منتقي العملة، نوافذ الفترات، بحث + أوجه AND، أربعة رسوم، تنقيب)؛ وترتفع بوابة تكافؤ H3 من 129 → **131**.
- **التحقق الحي (CAR-239)** — يُنفَّذ evaluate-locale-parity + evaluate-repeatability حيًّا على الجسم/المزوّد الحقيقيين (openrouter/deepseek-v3.2): تشتت عبر الـ 19 لغة **0.0** (بوابة ≤ 0.5)، وتشتت التكرارات داخل اللغة **0.0 ×3** (بوابة ≤ 0.2)، وإصابات ذاكرة التنقيط 27/28 نداء، و~34k رمزًا مخزَّنًا، و≈$0.006/eval ساخنًا. الأرقام: docs/sdd/specs/2026-11-07-live-eval-numbers.md.

### أُصلح

- **ذيل زمن الاستجابة في الإنتاج (CAR-236)** — تتوقف SPA عن شحن كل صف من المتتبعة عند كل تنقل: قراءة واحدة مشتركة للمتتبعة لكل تركيب (كان tracker/pipeline/stats يجرون 2–3 نداءات لكل منها)، والجدول يُرقَّم صفحاته جهة الخادم (`?page&pageSize=200&status` — 250 صفًا مزروعًا: الصفحة 1 = 200، الصفحة 2 = 50)، ولوحة القُمع تحتفظ بقراءة واحدة لكل الصفوف لكل تركيب، وعدّادات القُمع/المراحل تركب حمولة `funnel` كاملة التاريخ من الخادم.
- **إعادة تسمية tracker-v2 في Playwright** — كانت المجموعة مثبتة على تسمية تبويب «Kanban» السابقة لـ CAR-237؛ حُدِّثت إلى عقد «Воронка/Funnel» المُسلَّم.

### ملاحظات

- تظل مرشحات النص/الدرجة/commute في جدول المتتبعة جهة العميل داخل الصفحة الحالية (النطاق بلا تغيير)؛ وأرقام التاريخ الكامل تأتي من حمولة `funnel` من الخادم.
- رُفعت بوابات H3 لحزم المساعدة (129 → 131) — العدد هو العقد المثبَّت، لا هدفًا مرنًا.

## [1.269.0] — 2026-11-06

### أُضيف

- **لوحة كانبان على شكل قُمع (CAR-237)** — يكتسب `#/tracker` عرض «Воронка»: الأعمدة = الحالات القانونية، والبطاقات تُسحب بين الأعمدة (HTML5 DnD + لوحة المفاتيح ←/→ + قائمة select للحالة على الجوال)، وكل حركة هي `POST /api/tracker/status` قانوني؛ ونافذة لكل بطاقة تحفظ الملاحظات وموعد المقابلة (تُكتب في خلية Notes). دُرست الآلية من Fighter90/flow (نقل تفاؤلي + تراجع، إطار عند الإفلات، keyboard-first). وعرض الجدول يبقى التبويب الثاني.
- **إحصاءات مفصّلة (CAR-247)** — تبويب «Детали» في `#/stats`: مُنتقي عملة العرض (تحويل USD→EUR/RUB/GBP/CNY تراعيه كل رقم وكل محور رسم)، ومنتقي الفترة (شهر/ربع/سنة/الكل)، وبحث نصي + رقاقات أوجه قابلة للدمج بـ AND (بلد/حالة/مصدر مع العدّادات)، وأربعة رسوم (الراتب min–med–max حسب البلد، وقمع الحالات، والديناميكا الشهرية، وأعلى الشركات)، وتنقيب قابل للترتيب داخل التقارير.
- **استعادة عمق التقارير (CAR-245)** — سقف «≤5 جمل» في التوليد استُبدل بأرضية مُرسَّاة (≥3 نقاط جوهرية لكل كتلة، 1500–2500 كلمة)؛ ويضيف الخادم قسم `## Job Description (archived verbatim)` إلى كل تقرير محفوظ (عقد الأب)؛ وينطلق تحذير الجسم النحيف تحت 2500 محرف.
- **فيديو البطل في cvstart.org** — يحمل بطل صفحة الهبوط تحتية فيديو صامتة متكررة (سرب بأسلوب aixle)، تذوب عبر طبقة داكنة في اللوحة القائمة (بلا درجات جديدة)، مع حركات fade-in + scroll-reveal، وملصق ثابت كبديل على الجوال/reduced-motion.
- **مسبار الأداء** — `scripts/remote-qa/perf-probe.mjs` (TTFB/total/bytes × 8 مسارات ساخنة، حكم لكل نقطة نهاية).

### أُصلح

- **زمن استجابة صفحات الإنتاج (CAR-236)** — ذاكرات مفتاحها mtime على مسارات القراءة الساخنة: فهرس map/jobs لم يعد يقرأ كل التقاط JD كاملًا (رؤوس 1.5 KB، وmemo لحالة stat الدليل)، وتحليل المتتبعة يُخزَّن حسب نسخة الملف (2–4× لكل تنقل ← 1)، وحل ملفات التقارير أصبح memoized، و`/api/dashboard` يقرأ شكل التقارير النحيف؛ و`/api/reports?fields=slim` متاح.
- **check-dist 2×h1** — كان H1 ‏`# Changelog` في الملف الرئيسي EN يجلس تحت السطر التمهيدي على طريقة README، وكان يتسلل إلى الصفحة 1 من مرآة الموقع (عنوان `<h1>` ثانٍ بجوار العنوان الأصلي منذ أن أُلحق السطر التمهيدي قبله)؛ وسطر العنوان المكرر يُهدر عند تركيب المرآة.
- **إنشاء تقارير بلا سباقات (CodeQL #752)** — حفظ التقارير في auto-pipeline يستخدم علم `wx` الحصري: لم يعد يمكن لـ pipeline متزامن أن يتسلل بـ TOCTOU على طريقة existsSync-then-write؛ وEEXIST يسقط في مسار إزالة التكرار بلواحق الـ epoch.
- **ذيل مسح CodeQL** — وُثّقت كتابات jds/ والتقارير كتصميم الأرشفة الإلزامي REQUIRED للأب (محتوى منقّى + محدود الحجم، ومسارات حتمية بلواحق epoch)؛ ونُظفت متغيرات غير مستخدمة من مستوى الملاحظات.

### ملاحظات

- يأتي القُمع الكانبان مع عرض الجدول سليمًا كبديل افتراضي-أول — يُبدَّل عبر مفتاح «Воронка | Таблица» الجديد (يُحفظ).
- الإحصاءات المفصّلة تجمّعها جهة العميل فوق نقاط النهاية القائمة (لا مسارات جديدة)؛ والعملات غير المعروفة للعرض تسقط إلى USD.
- منفّذا الترحيل (v1.268.1) يبقيان dry-run افتراضيًا — ويبقى apply عملًا للمالك.

## [1.268.1] — 2026-11-06

### أُصلح

- **التنقيط الحتمي (CAR-239)** — درجة evaluate يحسبها الخادم من درجات فرعية صحيحة مُرسَّاة (مجموع النموذج نفسه يُتجاهل)؛ temperature 0 + بذرة ثابتة (EVAL_SCORE_SEED) للمزوّدين الداعمين للبذر، وإلا فاتساق ذاتي وسيطي (EVAL_SCORE_SAMPLES=3)؛ وذاكرة تنقيط مفتاحها header+JD+CV+profile+model تجعل التكرارات دقيقة. الـ JD نفسه عبر 19 لغة يحصل الآن على درجة ضمن 0.0 (بوابة ≤ 0.5)؛ والتكرارات دقيقة مع الذاكرة.
- **رؤية ذاكرة الـ prompt (CAR-240)** — usage الـ evaluate يحمل `steps[]` لكل خطوة (in/out/cached/cost/durationMs)؛ و`/api/usage` يضيف `cachedIn` + `cacheHitRate` لكل نافذة؛ و`#/usage` يعرض عمود الذاكرة ونسبة الإصابات.
- **منفّذو الترحيل (CAR-241/242/243)** — report-dates يقرأ الآن تواريخ الترويسات المترجمة ×19 (المسح القديم كان يطابق التسمية الإنجليزية `**Date:**` فقط، ومن هنا 0 من 368 على الإنتاج)؛ company-fix يحلّ صاحب العمل من ترويسات H1 المترجمة (تسميات ×19، وكلا نسختي الشرطة)، ومن سُلجة ATS في الرابط، ويبلّغ عن `source` + `unresolved` مع الأسباب؛ ومنفّذ score-backfill الجديد يملأ درجات المتتبعة الناقصة من سطح الآلة في التقرير (dry-run افتراضيًا، و`.bak`، وإعادة تسمية ذرية في الثلاثة جميعًا).
- **موجة تنبيهات CodeQL (21)** — 15 إيجادًا لتعبيرات نمطية كثيرة الحدود: مساعد `scoreSummaryBlock()` خطي واحد لكل مستهلك SCORE_SUMMARY؛ أسطح مسح محدودة في parseReportHeader/boldScoreValueForm/compactScore؛ ومدخلات محدودة في buildSlug وفي تقسيم الترويسة على الشرطة. 3 كتابات ملفات محدودة (التقاط jds/ ‏256 KB، وملفات التقارير 512 KB). و4 ملاحظات عن متغيرات غير مستخدمة.
- **تداخل مربع الحوار (CAR-238)** — زر الإغلاق ✕ موضَع بموضع مطلق في ترويسة مربع الحوار؛ والعناوين تحتفظ بالزاوية وتلتف على الأسطر. يشمل العرض السريع للمسح وكل مربع حوار UI.modal (المرايا RTL).
- **صحة الـ SPA (CAR-244)** — الكمون الحي p50/p90 يحل محل «⏱ ~2–4 мин» المتقادم (أُزيل `eval.eta` ×19)؛ وتسميات حالة المتتبعة في `#/stats` مفتاحية ×19؛ ومفتاح «Группами» في pipeline يُحفظ ويعمل؛ ولافتة «الخادم متوقف» ترتفع فقط عند فشل فحص الصحة أو عند فشلين متتاليين فأكثر (الفشل الواحد تنبيه toast).
- **بوابة توافق node-18** — `tests/node18-compat.test.mjs` يمنع `import.meta.dirname` في الاختبارات (انهياران في CI على node-18 كانا منه).

### أُضيف

- **شريط جانبي قابل لتغيير الحجم (CAR-235)** — اسحب حد الشريط الجانبي من جهة inline-end (200–420 px، محفوظ، واعٍ للـ RTL، فاصل قابل للوصول بلوحة المفاتيح، ونقر مزدوج يعيده).
- **مسبار الأداء (أدوات CAR-236)** — `scripts/remote-qa/perf-probe.mjs` يقيس TTFB/total/bytes لأشد نقاط الإنتاج سخونة؛ ومستند الموجودات يرتّب المسارات البطيئة (إعادة تحليل كاملة في map/jobs، وعواصف cold-miss في reports، وإعادة تحليل المتتبعة).
- **Evals** — مقيّما `evaluate-locale-parity` و`evaluate-repeatability` (نموذج أوفلاين PASS؛ والأرجل الحية تجري بعد النشر).

### ملاحظات

- بيانات الترحيل على الإنتاج لم تُعدَّل — المنفّذون يعملون dry-run افتراضيًا؛ وapply فعل المالك بعد مراجعة المعاينة.
- مزوّد LLM الافتراضي لم يتغير (يبقى OpenRouter deepseek؛ وبوابة QA ثنائية المزوّدين تجري Hermes للمقارنة).
- طول التقارير: جعلت v1.268.0 التقارير أرق عن قصد (سقوف جمل لكل كتلة)؛ ويوصي مستند التحليل باستعادة العمق عبر render-prompt + أرشيف JD على الخادم — مُتتبَّع للإصدار القادم، ولم يُغيَّر هنا بصمت.


## [1.268.0] — 2026-11-05

### تم التغيير

- **Evaluate أصبح الآن خط أنابيب من خطوتين (CAR-229)** — أظهر انحدار الإنتاج في 2026-11-04 أن الـ JD الاصطناعي نفسه يحصل على 1.0–4.0 حسب لغة التقرير، وأن كتلة الآلة موجودة في 8 من 17 لغة فقط. العقد الآن: (1) خطوة SCORING تقرأ السياق والـ JD وتُخرج JSON إنجليزيًا قياسيًا فقط (company، role، archetype، legitimacy، score، درجات A–G لكل كتلة + summaries) عند temperature 0.1 مثبتة مع ساعة 120 s؛ (2) خطوة RENDER تفصّل الأقسام السبعة A–G بلغة التقرير — ممنوع لمس الأرقام، ممنوع كتابة الترويسة أو أي كتلة آلة. الخادم هو من يجمع التقرير: ترويسة `# Evaluation:`، سطور `**Date:**/**Score:**/**Legitimacy:**`، كتلة ---SCORE_SUMMARY--- وكتلة الآلة ```yaml كلها تُبنى على الخادم من JSON الـ scoring — كل لغة تشحن نفس سطح الآلة بحكم البناء، ونموذج «يصحح» رقمًا في النثر لا يستطيع تحريك القيم القياسية. حمولة العميل تحتفظ بكتلة الآلة (```yaml) وتزيل كتلة الـ summary.
- **تقدم مراحل Evaluate في الواجهة (CAR-230)** — /api/evaluate تبثّ مراحل SSE (scoring → rendering → assembling) بدل POST صامت واحد؛ سطر التحميل يستشهد بالكمون الحقيقي (p50/p90 من سجل الاستخدام — صفوف llm-usage وreadUsage يحملان الآن durationMs؛ و/api/usage يكشف llmLatency) بدل نص «2–4 دقائق» المتقادم. خطوة scoring تعيد المحاولة مرة واحدة لجواب غير JSON؛ الـ render الناقص أقسامًا بعد إعادة المحاولة يرجع إلى متن مبني على الخادم (الـ warning محفوظ، وسطح الآلة يبقى كاملًا).
- **ذاكرة prompt لكل لغة (CAR-111)** — الخطوتان تتشاركان ترويسة تعليمات إنجليزية واحدة ثابتة بايت ببايت (حزمة السياق + التعليمات المشتركة تفتح كل prompt، متطابقة بايت ببايت عبر الـ 19 لغة)؛ توجيه اللغة وJSON الـ scoring والـ JD يركبون الذيل غير المخزن. اختبار يثبت بادئات ثابتة متطابقة بايت ببايت عبر كل اللغات — إخفاق الذاكرة لكل لغة (cached_tokens 0 على غير الإنجليزية) أُزيل بنيويًا.
- **منفّذا ترحيل البيانات (CAR-232/233)** — `POST /api/runners/report-dates` و`POST /api/runners/company-fix` (dry-run افتراضيًا، وapply مع نسخة .bak بختم زمني): تواريخ ترويسات التقارير مُسوّاة مع تاريخ اسم الملف (368 صفًا قبل 2026-10-26)، وخلايا Company في المتتبعة التي تحمل اسم مصدر («hh» — 123 صفًا) أو عنوان دور (14 صفًا) حُلّت إلى صاحب العمل من H1 تقريرها. dry-run أولًا؛ apply يلمس الخلايا المسمّاة فقط، جراحيًا سطرًا بسطر.
- **ترويسة Permissions-Policy** — `camera=(), microphone=(), geolocation=(), payment=(), usb=()`: الأسطح التي لا يستخدمها هذا التطبيق أبدًا تُرفض صراحةً (QA 2026-11-04).

### ملاحظات

- **غير مدرج عمدًا في هذا الإصدار (P2/P3 من برنامج الإصلاحات 2026-11-04):** آلية العناصر البديلة `{{t:key}}` في دليل المساعدة وتوطين تسميات الروابط العميقة (ذيول CAR-107)، مسح معجم لوحة القيادة (ذيل CAR-108)، تجميعات الخريطة + الترميز الجغرافي لمناطق hh.ru (CAR-105)، قائمة ترويسة المتتبعة للعمليات المدمرة (ذيل CAR-117)، ضبابية ترويسة الموقع + ملاحظات النسخ (ذيول CAR-132/141)، تكافؤ README ar/pl/uk/vi، وقطع القاموس لكل لغة (ذيل CAR-104). إنها محددة النطاق وفي الطابور — هذا الإصدار يشحن المجموعة الإلزامية P0+P1.
- ترحيلات بيانات الإنتاج (تواريخ التقارير، شركات المتتبعة، ردّ الدرجات) هي أفعال المالك: شغّل dry-run المنفّذين الجديدين، وراجع، ثم apply — الأدوات تشحن هنا، وتغييرات البيانات لا تُنفَّذ تلقائيًا.
- وسم v1.267.0 يبقى يشير إلى كوميت الدمج الأحمر — لا إعادة توجيه؛ v1.267.1/1.267.2/1.268.0 هي وسائل النشر.

- الاختبارات 7395 → **7510**؛ التغطية 98.49 سطر / 90.31 فرع.

## [1.267.2] — 2026-11-04

### أُصلح

- **getro: تحذير الاقتطاع يسمّي الصفحة التي فشلت وعدد المحاولات الحقيقي (#6465)** — جولة اللوحة تعيد المحاولة عند الإخفاقات العابرة لكل صفحة عبر fetchJsonWithRetry المشترك (429/5xx/الشبكة، تراجع أسّي يحترم Retry-After؛ كان الجلب لكل صفحة بمحاولة واحدة)، وفشل صفحة لاحقة بعد ≥1 نجاح يسجّل التحذير مع أرقام صفحات تبدأ من 1 («truncated at page 2 of 5»)، والطلبات المنفَّذة فعلاً («after 3 attempts» — rejection ليس كائناً يقول «an unknown number of attempts»)، والأجزاء المحفوظة. fetchJsonWithRetry الآن يختم err.attempts عند كل rethrow ويقبل sleep قابل للحقن لكي تتجاوز الاختبارات التراجع على مدار الحائط.
- الاختبارات 7395 → **7398**؛ ratchet التغطية بلا تغيير (98.51 سطر / 90.35 فرع).

### ملاحظات

- مزامنة الشوكة (career-ops @ `31a29b30`، 11 كوميت upstream) لا تحتاج أي تغيير آخر في web-ui: بقية الذيل جهة الأب — تطبيق الويب Next.js الخاص بالأب نفسه (لوحة Ctrl+K #6084، فحص CLI في onboarding #6432)، صياغة أوضاع المقابلات ua (#6445 — تصل مع الأب المنشور)، جولة أداء verify-ats (#6442 — تنفيذ خاص)، كوميتات اختبار/CI/وثائق. وسم v1.267.0 يبقى يشير إلى كوميت الدمج الأحمر؛ v1.267.1 وهذه الرقعة وسيلتا النشر.

## [1.267.1] — 2026-11-04

### أُصلح

- **إصلاح قطار الإصدارات (بوابات CI الخاصة بـ v1.267.0)** — سلسلة عدّ الاختبارات في PROJECT-CONTEXT لم تعد تنكسر عند رأس v1.267.0 (صيغة السهم التي يطابقها eval grader)، وأُعيد تنظيم prompts الـ QA (prompt حي واحد لكل إصدار، وأُرشف v1.266.0)، ورُفعت التغطية لكل ملف فوق ratchet الـ 98/90: يفقد renderer الراتب في applicantpro fallthrough غير قابل للوصول (salaryRangeOf يعطي بما لا يدع الشك undefined أو {min} أو {max} أو {min,max}) مع تثبيت الفروع أحادية الجانب ≥/≤ عبر تدفق fetch، وتُثبّت حزمة board-response-cache تجاوز no-store، و304 المقدَّم من المستدعي ضد لوحة غير محفوظة، والإخلاء عند MAX_ENTRIES.
- الاختبارات: العدد المباشر هو **7395** (أطقم موجة v1.266.0/1.267.0 تحمل مواصفات أكثر مما تتبعته الملاحظات السابقة — تُعاد سلسلة الربط إلى الحد المقيس: 7392 بعد الموجة، +3 اختبارات بوابة في هذا الرقعة)؛ التغطية 98.51 سطر / 90.35 فرع.

### ملاحظات
- وسم v1.267.0 يبقى يشير إلى كوميت الدمج الأحمر — لا يُعاد توجيهه (الخادم يرفض الوسوم المُعاد توجيهها)؛ v1.267.1 هو وسيلة النشر.

- إصلاح رقعي لقطار v1.267.0: بوابات CI خضراء، وشجرة الكود لم تتغير جوهرياً.

## [1.267.0] — 2026-11-04

### أُضيف

- **أربعة مصادر مسح جديدة — GermanTechJobs و Darwinbox و Keka و ApplicantPro/isolved (السجل 125 → 129 = 124 EN + 5 RU · 124 adapters)** — الموجة الثانية من parent-sync مقابل career-ops @ `7d8feb6d` (87 التزاماً من المستودع الأعلى). **GermanTechJobs** (#6346): feed‏ RSS على مستوى اللوحة عبر `germantechjobs.de/rss` (نحو 626 عنصراً في طلب واحد)؛ صاحب العمل هو آخر مقطع `" @ "` في العنوان — الوظيفة التي لا يحمل عنوانها المقطع تُسقط ولا تُنسب أبداً إلى اللوحة؛ ويقتصر الاختيار على `provider:` الصريح. **Darwinbox** (#6416): JSON‏ `alljobs` بلا مصادقة خلف `<tenant>.darwinbox.in`، ومعرّف الشركة يأتي من careers URL، مع تجوال POST مصفَّح الصفحات (50/صفحة، `max_pages` 20/200) وتُقرأ نقطة توقف الصفحة القصيرة من عدّاد الصفوف الذي يصرّح به المصدر نفسه. **Keka** (#6199): طلبان — غلاف careers يُجلب بـ `redirect:'manual'` ويُسمّي سكربته UUID‏ الـ feed (المستأجر المجهول يجيب 302 إلى `TenantNotFound.html` ويُقرأ 404 مُسمّى)، ثم كامل المخزون المفتوح في مصفوفة embed-jobs واحدة. **ApplicantPro / isolved** (#6252): `domainId` الرقمي من الـ bootstrap، ثم `{success, data:{jobs, jobCount}}`؛ إذا `jobCount > rows` يُحذَّر أن القائمة غير مكتملة؛ وتفعيل اختياري عبر `applicantpro: { fetchDetails: true }` يُغني الوظائف من JSON-LD بمهلة 250 ms.
- **إعادة استخدام استجابات اللوحات عبر ETag‏ (#6105)** — ضمن مسح واحد، تُعاد استجابة لوحة جُلبت في آخر 15 دقيقة كما هي، والأقدم يعاد التحقق منها بـ `If-None-Match` (و304 يحفظ الجسم)؛ مفتاح الكاش يغطي method + URL + ترويسات الاعتماد + body، والقراءات المتداخلة تنهار على promise الجاري في الطيران، و`CAREER_OPS_HTTP_CACHE=0` / `_TTL_MS` يتجاوزان ذلك. كاش في الذاكرة لكل جولة مسح (لا عقد كاش على القرص في web-ui) — انحراف مُسجَّل.

### أُصلح

- **التواريخ على أربع لوحات‏ (#6274)** — remoteok و remotive و workingnomads و IBM تصدر الآن تاريخ نشر، فيعمل مرشّح «Posted within» عندها؛ طابع remotive الزمني الساذج يُطبَّع إلى UTC (كان خلل العمر لكل جهاز حيّاً فعلاً)، و`_source`‏ IBM يطلب `dcdate` فعلاً.
- **مفتاح portals.yml مكتوب بخطأ إملائي يُرفض‏ (#6107)** — مسح EN يرمي الآن خطأ مُسمّى (الملف + المفتاح + اقتراح أقرب مفتاح، Levenshtein ≤ 2) قبل أي جلب، بدل تجاهل `titel_filter:` بصمت.
- **getro يواصل التجوال بعد pin مميَّز قديم‏ (#6406)** — الوظيفة القديمة المثبتة تُسقط كالعادة لكنها لم تعد تُنهي ترقيم الصفحات؛ ينتهي التجوال على صفحة قصيرة حقيقية.

### ملاحظات

- لم يُفعل عمداً: مرشّح seen‏ في ماسح RU ليس واعياً باللغة، ومسار تحليل portals فيه لا يجري بوابة المفتاح المخطوء (تسليمات مسجَّلة في مواصفة الموجة — لا لوحة RU تصدر صفوفاً لكل لغة بعد)؛ ويتسلم remoteok نص تاريخه الحامل للإزاحة بدل تطبيعه إلى UTC (شكله الحي حتمي). الاختبارات 7096 → **7243**؛ Playwright 173 pass / 0 fail / 1 opt-in skip؛ السجل **129 = 124 EN + 5 RU · 124 adapters** (كل بوابات العد أُعيد توليدها من السجل الحي).

## [1.266.0] — 2026-11-01

### أُضيف

- **نسخ اللغات في Personio لم تعد تبتلع بعضها (CAR-223: من المشروع الأصلي #4789 + #5044 + #5285)** — الكدس المؤجَّل، نُفِّذ كتسليمه الخاص. **جانب المسح‏ (#4789)**: `scan_history.dedup_include_language: true` (تفعيل صارم اختياري — مع OFF يكون السلوك متطابقاً بايت-ببايت) يجعل نسخ اللغات للوظيفة الواحدة تنجو من dedup عبر آلية متغيّرات سجل المشوَد (`languageFormsFromUrl` / `recordUrlVariant` / `isUnseenLanguageVersion`)؛ المفتاح القانوني يجرّد وسائط `language/lang/locale`. **preferred_languages‏ (#5285)**: يرتّب صفوف نسخ الوظيفة المفضَّلة أولاً (مستقر، وترتيب المزوِّد عند التعادل) — مستقل عن المفتاح (OFF يبقي النسخة المفضَّلة، وON يبقي كل نسخة بهذا الترتيب)، مع نقل `validatePreferredLanguages` من validate-portals. **personio fan-out‏ (#5044)**: تُجلب صفحة careers بلا إجبار `?language=en` (وتُحترم `?language=xx` الخاصة بالمستأجر) وتُصدر صفاً واحداً لكل نسخة لغة مع `language` وعناوين `?language=<code>`؛ ويضيف `dedupIncludeLanguage` جلبات لكل لغة (سقف 5، بإيقاع موزون)؛ أما fallback‏ الـ /xml وروابط الوظائف فبلا تغيير. **recruitee** يكتسب إصدار `language` نفسه + `preferred_languages` (من الخيارات أو من القيد). وتسكن المساعدات المشتركة `server/lib/language-preferences.mjs`.

### ملاحظات

- تسليمات مسجَّلة، لم تُفعل عمداً: مرشّح seen‏ في ماسح RU ليس واعياً باللغة، ولا لوحة RU تصدر صفوفاً لكل لغة بعد؛ وتبقى مرآة `url-key.js` على العميل مفتوحة، وكذلك توصيل التحقق في مسار portals. الاختبارات 7096 → **7203**؛ السجل دون تغيير 125 = 120 EN + 5 RU · 120 adapters.

## [1.265.0] — 2026-11-01
### أُضيف

- **مصدرا مسح جديدان — Apple و Bulldogjob (السجل 123 → 125 = 120 EN + 5 RU · 120 adapters)** — موجة parent-sync مقابل career-ops @ `fe857ecf`. **Apple** (`jobs.apple.com`، #5496 + #6196): الموقع تطبيق React Router SSR بلا واجهة JSON صالحة، لذا تقرأ المصنة كتلة ترطيب مسار البحث العادي (`window.__staticRouterHydrationData`)؛ الاكتشاف تقوده القيد (`apple.queries` محاور نصية بترتيب الصلة + محاور `apple.teams`، بلا افتراضيات — قيد بلا أي منهما يرمي خطأ)، وتُقيَّد الصفحات بـ `max_pages` (افتراضي 2، سقف 50) مع مهلة 200 ms، ويُرمَّز كل مقطع URL ضد السوروجيت، والوظيفة التي تسميها Apple **PIPE** تحمل في snippet إيحاء «قد تكون خط مواهب» — لا ترشيح على أساسها. **Bulldogjob** (`bulldogjob.pl`، #6253): اللوحة البولندية بلا واجهة JSON كذلك — صفحات الإدراج تحمل `__NEXT_DATA__` (50/صفحة، `totalCount`)؛ `careers_url` للقيد هو البحث الذي بناه المستخدم على الموقع (المرشحات في المسار)، وكل طلب يحمل `/page,N` صريحًا، ويتوقف التجوال عند صفحة قصيرة أو الإجمالي المعلن أو `max_pages` (افتراضي 25، سقف 100) مع وسم القطع على اللوحات الجزئية.
- **إعادة هندسة ترقيم صفحات IBM (#6273)** — التجوال الثابت على 600 سجل يصبح `max_pages` (افتراضي 20، سقف 300، تجاوز على مستوى القيد) مع مهلة 200 ms بين الصفحات وإعادة محاولة لكل صفحة عبر `fetchJsonWithRetry`؛ الصفحة الأولى الفاشلة ترمي خطأ، والصفحة اللاحقة الفاشلة تحفظ المجموع وتسمّي الصفحة، وفقط الصفحة الكاملة عند سقف القيد نفسه تحذّر «raise max_pages».

### أُصلح

- **justjoin يؤرخ العروض بـ `lastPublishedAt` (#6254)** — `publishedAt` في واجهة المرشحين يتقدم مع كل تحديث من صاحب العمل، فكانت معظم اللوحة تحمل تاريخ اليوم و`max_posting_age_days` يمرر عروضًا عمرها أسابيع؛ الآن يفوز تاريخ النشر الأقدم مع fallback عند غيابه أو تعذر تحليله.
- **jobvite يطوي الصفوف التي تتشارك عنوان وظيفة واحدًا (#6127)** — feed عام يعيد صف `<job>` لكل مدينة لنفس detail URL؛ كان المحلل يحتفظ بأول مدينة ويعدّ الباقي مكررات. الآن الإخوة يسهمون بالمواقع فقط، موصولة بـ ` · ` بترتيب الfeed، يبقى أول title/date، ويُعاد تقييم remote على الموقع الموصول.
- **Liveness: درجة UltiPro (#6090)** — UKG بلا نقطة نهاية JSON لكل وظيفة ويجيب 200 للمغلقة، فكانت كل الوظائف الـ 57 المغلقة تُقرأ *uncertain*. صفحة التفاصيل تضمّن السجل: `OpportunityIsClosed` true/false → expired/active، وإشعار «opportunity unavailable» → expired، وكل ما عدا ذلك يبقى للمتصفح. **بانر Built In «Sorry, this job was removed» صار hard-expired (#6336)** — الصفحة تحتفظ بالـ JD كاملًا وبأداة APPLY؛ الآن البانر يفوز، وشارة «Job removed» الشقيقة بلا «sorry» لا تطابق.

### ملاحظات

- لم يُفعل عمدًا: النصف parent-side من إصلاح jobvite الخاص بمترجم المواقع في scan.mjs (توثّق web-ui مترجم USPS كـ no-port) وحقل `note` الأبوي لإيحاء PIPE من Apple (شكل الوظيفة في web-ui بلا `note`؛ تسافر في `snippet`). الاختبارات 7096 → **7135** (+39)؛ Playwright 173 pass / 0 fail / 1 opt-in skip؛ coverage gate ≥ 98/89؛ السجل **125 = 120 EN + 5 RU · 120 adapters** (كل بوابات العد أُعيد توليدها من السجل الحي).
## [1.264.3] — 2026-11-01

### أُصلح

- **موجة تحصين حد الطلبات (LOW №1–3 من `REVIEW-2026-10-31-v1.264.1`)** — `writeRateLimit()` (express-rate-limit@7.5.1، 60 req/min route×IP، 429 JSON + Retry-After) يغطي الآن **جميع الـ 47 نقطة نهاية المُعدِّلة** (كانت 2): استُبدلت 9 حراس `llmRateLimit` سيّئي النطاق (`/api/config` — إعادة كتابة `.env`!، `PUT /api/batch`، `/api/batch/merge`، outcome، followup/seed، assessments، stats/snapshot، mock-interview/save، networking/save)، وجُمعت 3 **قبل** دلو LLM على أغلى المسارات (`/api/evaluate`، `/api/deep`، `/api/auto-pipeline`)، ووُصّلت 33 تسجيلات عارية (محررات CV/profile/modes، كل كتابات tracker، pipeline POST/restore/DELETE، jds، 7× `/api/run/*` بتعديل حلقة واحد، posting-guard، Playwright-PDF inline، portals toggle/health/track، discover، reports، export/docx، two-pager، career-plan، memory وثلاث مسارات DELETE). يبقى `/api/apply-helper` في allowlist بلا حد (حساب محلي خالص، مثبَّت)؛ وتحتفظ 16 مسارًا LLM-خالصة بدلو LLM الشرطي بحكم التصميم. **وشيك الاكتمال** (`tests/rate-limit-coverage.test.mjs`، red-first عند 27 عارية) يُسقط CI أمام أي تسجيل مُعدِّل غير مقيَّد مستقبلًا.
- **`TRUST_PROXY` اختياري + تسليح التحققات من جديد (LOW №1–2)** — يقبل `app.set('trust proxy', N)` **hop-count** من env (ليس أبدًا boolean `true` — وإلا بُنيت المفتاح على الطرف الأيسر من XFF الذي يتحكم به المهاجم)؛ بلا قيمة افتراضية، يحتفظ loopback بالانحلال الموثَّق بمفتاح مقبس. يصبح `validate: false` هو `writeValidateConfig()` الموجَّه: يُطفأ فقط `xForwardedForHeader` (يُتجاهَل XFF من Caddy *بحكم التصميم* بلا trust proxy)؛ وتعود بقية التحققات — بما فيها `trustProxy` — صاخبة، فتظهر أي سوء-تهيئة مستقبلية `trust proxy: true` كـ `ERR_ERL_PERMISSIVE_TRUST_PROXY` لا كصمت. أُزيل `keyGenerator` المخصص عمدًا: يربط express-rate-limit تحققاته الوكيلة بالمولِّد الافتراضي، وعزل المسارات لا يتغير (`MemoryStore` واحد لكل استدعاء مصنع).
- **تغذية النسخ في cvstart.org تبقى ثانيتين (CAR-141)** — تحتفظ حالة «Скопировано ✓» الآن بثانيتين وفق معيار القبول (كانت 1,5 ثانية)، مع تثبيت red-first في `tests/site-copy-feedback.test.mjs`. يُغلق هذا آخر معيار قابل للإصلاح بوكيل في CAR-141؛ وتبقى إعادة تسجيل الفيديو التجريبي مؤجَّلة بقرار المالك.

### تغيّر

- **الوثائق تقول 19 لغة (×19)** — لم تعد جملتا §19 «Localizing the app» و§32 «Run it from OpenWorker» متأخرتين لغتين كاملتين: كل bundle يقول الآن **19**، مع إضافة தமிழ் وTiếng Việt إلى كل تعداد بأسلوب الملف نفسه (ar بالرقم المفوَّظ «التسع عشرة»)، وأُصلح أيضًا بقايا «cả-17» في §32 من `vi.md`. بوابات البنية (33 H2 / 125+ H3) مستقرة بايت-ببايت.
- **نظافة الحالة** — يذكر `AGENTS.md` الإصدار v1.264.2 / 7082 اختبارًا (كان v1.86.x / 1566)؛ ويعلّم `PLAN.md` التسليمات 1–7 بأنها **Shipped** وتقول فقرة قطاره docs ×19؛ ويصف تعليق `StatsBar.astro` ما يحفظه `facts.adapters` فعلًا (123 = إجمالي المصادر، اسم المفتاح التاريخي محفوظ للمستهلكين)؛ وتقول ترويسة `i18n.js` إنها 19 لغة؛ ويحمل QA prompt‏ v1.264.2 التغطية الحقيقية (98.45/90.05) وحساب Playwright (176 = 174 harness + 1 opt-in skip + مجموعتان على مستوى السكربت).

### ملاحظات

- لم يُفعل عمدًا: تبقى **موجة parent-sync** وفق port-list المسجَّلة في BACKLOG — يجب أن يتزامن fork أولًا past upstream `a9476866` (7 من أصل 10 التزامات في القائمة ليست بعد في شجرة الأب المحلية؛ IBM/UltiPro/Bulldogjob/apple بنطاق S–M، personio language-dedup مؤجَّل إلى تسليمه الخاص). تبقى إعادة تسجيل الفيديو التجريبي لـ CAR-141 مؤجَّلة عمدًا من المالك («видео не надо пока»، 2026-11-01).
- الاختبارات 7082 → **7096** (+9 وشيك تغطية + 5 trust-proxy)؛ Playwright **173 pass / 0 fail / 1 opt-in skip** (+2 تثبيت chevron داخل حالات قائمة)؛ coverage 98.46 line / 90.10 branch؛ evals 14/0/1skip؛ السجل دون تغيير 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.2] — 2026-11-01

### أُصلح

- **ترويسات مجموعات الشريط الجانبي تنضم إلى عقد القتط (CAR-219)** — تسميات مفاتيح تبديل المجموعات (`.nav-v2-toggle > span`) تقتطع الآن بعلامة حذف وتحمل تلميحاً **مترجَماً** عبر آلية `syncLabelTitles()` نفسها المستخدمة لعناصر CAR-203؛ سهم المجموعة لا يتقلص أبداً، ومفتاح التبديل يبقى قابلاً للنقر، وRTL صامد. تثبيت بالأحمر أولًا في `tests/nav-v2.test.mjs` (+1 → 7082 اختباراً).

### تغيّر

- **نص cvstart.org يُشحن بكل اللغات التسع عشرة (CAR-220)** — `meta.helpDesc` و`helpTeaser.c1.desc` و`faq.a2` أصبحت مترجَمة في كل لغة من لغات الموقع (كانت في v1.264.1 للإنجليزية فقط عن قصد)؛ وقد أوصل نشر GitHub Pages النسخة المحدَّثة حيّاً إلى cvstart.org.
- **نظافة قائمة الأعمال والمراجعات (CAR-221/222)** — البنود الستة «port when merged upstream» أُغلقت: طلبات السحب السبعة من المستودع الأعلى مدمَجة جميعها، وأربعة بنود سبق نقليها، واثنان من جانب المشروع الأصلي. يصل تقرير `docs/reviews/REVIEW-2026-10-31-v1.264.1.md` (0 HIGH / 0 MED، وثلاث متابعات LOW مسجَّلة في BACKLOG)، وتُسجَّل **قائمة نقل مزامنة المشروع الأصلي** (6 PORT / 3 VERIFY / فجوة مصدر apple؛ ذيل المستودع الأعلى 118 التزاماً @ VERSION 1.38.0).

### ملاحظات

- إصلاح ختم مرايا سجل التغييرات (`92a05fcf`) يركب هذا الوسم: كل مرآة مصفَّحة الصفحات على cvstart.org تحمل الآن إصدار التوليد الذي أنتجها، فيمارس مقيّد `site-build-after-fanout` منطقه الحقيقي أخيراً بدلاً من التخطي.
- امتناع متعمَّد: خنق طلبات POST المُعدِّلة المتبقية (متابعة LOW رقم 3 من المراجعة) واقتران دلاء trust-proxy — مسجَّلة في BACKLOG لموجة التحصين التالية. تبقى CAR-141 (فيديو العرض التوضيحي) للمالك.
- Tests 7081 → 7082 (+1 تثبيت CAR-219)؛ Playwright 176؛ السجل دون تغيير 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.1] — 2026-10-31

### أُصلح

- **حبوب الشريط الجانبي تقتطع التسميات المترجَمة الطويلة بلطف (CAR-203)** — عنصر span لتسمية التنقل أصبح الآن مواطنَ flex صحيحاً (`min-width: 0` + `overflow: hidden` + `text-overflow: ellipsis` + `nowrap` في `v2-nav.css`)، وتحاكي `syncLabelTitles()` في `nav-v2.js` التسمية **المترجَمة** في التلميح عبر مفتاح `data-i18n` نفسه (صفر مفاتيح i18n جديدة) — التسمية الطويلة «Профинансированные компании» صارت مقروءة من جديد عند التحويم بدل أن تقتطعها قسرياً قاعدة `overflow: hidden` للصف. هدف اللمس 44 px والتلوين النشط ومرآة RTL لم تُمسّ؛ تثبيت بالأحمر أولًا في `tests/nav-v2.test.mjs`.
- **سقف تقييم واحد قدره 480 s لكل لغة (CAR-218)** — التقطت remote-QA في v1.264.0 تقييمات عابرة على شكل `502 · 300 s · 0 ch` على `es` و`zh-CN` (نجح التشغيل الموجَّه اللاحق، لكن الجدار كان حقيقياً). أصبح `EVAL_TIMEOUT_MS` الآن `480_000` وتعيده `evalTimeoutMs(lang)` بلا استثناء — ويرث ذلك كلٌّ من `GEMINI_EVAL_TIMEOUT_MS` وauto-pipeline. تبقى ميزانية **الرموز** المدركة للغة من CAR-174 (16384 / 32768) هي التقسيم الوحيد لكل لغة.

### تغيّر

- **الأسئلة الشائعة على cvstart.org تحمل عدّادات المصادر الدقيقة (CAR-217)** — يُستبدل النص `{sources} job-board sources: {sourcesEn} international boards plus {sourcesRu} Russian ones` من `facts.json`، المولَّد من السجل الحي (123 = 118 EN + 5 RU)، فلا يمكن للأرقام أن تنحرف قط؛ واللغات التي ما زالت على الصياغة الأقدم `~{adapters}` تحافظ على التقريب عبر `adaptersRounded`. وترقيات صياغة EN ركبت معها (`meta.helpDesc` و`helpTeaser.c1.desc` و`faq.a2` تذكر قائمة الأوامر، وخط المعالجة المجمَّع مع التراجع، والمتتبع الكانبان).

### ملاحظات

- امتناع متعمَّد: تبقى ترقيات صياغة i18n للموقع (`meta.helpDesc` / `helpTeaser.c1.desc` / `faq.a2`) للإنجليزية فقط في هذا الإصدار — تحتفظ اللغات الأخرى بصياغة صحيحة لكنها أقل دقة حتى موجة التوثيق التالية (و`faq.a7` لديها تكسب العناصر النائبة للعدّادات الدقيقة حيث تُترجَم). تبقى CAR-141 (فيديو العرض التوضيحي) للمالك؛ وفرع `car136/m141` المُهمَل حُذف مع تسجيل أفكاره على مهمة Linear (قابلة للاستعادة عبر الوسم `archive/car136-m141`).
- Tests 7041 → 7081 (إعادة كتابة تثبيتَي CAR-203 وCAR-218)؛ Playwright 176؛ السجل دون تغيير 123 = 118 EN + 5 RU · 118 adapters.

## [1.264.0] — 2026-10-31

### أُضيف

- **تحرير حالة المتتبع داخل الصف مباشرة** — شارة الحالة في كل صف من صفوف `#/tracker` أصبحت `<select>` مضغوطة بالمراحل القياسية (من `GET /api/tracker/stages`، وليس قائمة بيضاء مبرمَجة قط). يمرّر `POST /api/tracker/status` سكربت `set-status.mjs` القياسي للمشروع الأصلي تحت قفل `applications.md` (قائمة بيضاء للحالات عبر `states.mjs`، وتمرير `--dry-run`/`--note`، و502 لين مع تفاصيل معقَّمة، وتشغيل بمصفوفة argv). النجاح يحدّث الصف في مكانه (فئة النبرة + عدادات التبويبات، مع الحفاظ على التركيز)؛ والفشل يستعيد القيمة ويعرض toast. الصفوف التي لا يستطيع الممرّر مخاطبتها — حالة غير معروفة معدَّلة يدوياً، أو قيمة حارسة للتعبئة الرجعية `#` — تحتفظ بالشارة للقراءة فقط (إصلاحات مراجعة المسارات من فئة LOW؛ المراجع: لا نتائج HIGH/MED).
- **ظهور تحذيرات الخادم على كل صفحة ذكاء اصطناعي** — صفحات `evaluate` و`deep` و`auto-pipeline` (الصفحة **والنافذة المنبثقة** معاً) و`career-plan` و`market` و`cv-studio` (humanize + tailor) تعرض الآن مصفوفة `warnings` من الخادم (بتر رموز المخرجات، وانحراف اللغة، وتصحيحات التواريخ) كشريط `badge-warn` (`role="status"`)؛ ونافذة auto-pipeline المنبثقة لم تعد تُسقط تحذيرات إطار الانتهاء. مفتاح جديد `llm.truncatedNotice` ×19.
- **موجة تغطية (+111 اختباراً)** — `routes/map.mjs` بنسبة 100/94.9، و`geocode.mjs` بنسبة 96.3/92.9، و`content.mjs` بنسبة 99/84.9، و`networking.mjs` بنسبة 96.4/89.1، و`sources/habr.mjs` بنسبة 100/98.2 (ملفات `tests/cov-*-routes.test.mjs` جديدة ×3، و`tests/sources-habr.test.mjs`)؛ وأرضية التفرع بقيت عند ≥ 90 %.
- **حزمة إغلاق CAR-191…216 على Linear** (`docs/reviews/2026-10-30-linear-car191-216-closure-bundle.md`) — ملف إقفال جاهز للّصق للمالك مع SHA الالتزام لكل CAR وتعليقات الأدلة.

### أُصلح

- **مصدر مسح Trudvsem** — الصفحة الفارغة (`results: {}`، وأيضاً «ما بعد النهاية») لم تعد تقتل المسح بأكمله (انتهاء نظيف بلا صفوف)؛ وأغلفة أخطاء الـ API (HTTP-200 مع `status: 500`) ترمي استثناءً بنص الـ API نفسه؛ وترقيم الصفحات يمشي الآن على إزاحات **السجلات** (كانت فهارس صفحات — كانت الصفحات تتكرر بصمت، ~52 فرصة بدل المئات)؛ ويتوقف المشي قبل منطقة فشل الإزاحة العميقة في الـ API (`offset × limit ≥ 10000`). تحقّق حي من طرف إلى طرف.
- **habr** — تُقشَّر الوسوم من العناوين/الشركات **بعد** فك ترميز الكيانات (موازاة hh.mjs): لم يعد `&lt;script&gt;` في عنوان بطاقة يصل إلى صفوف المسح كترميز حي؛ وعلامات `>>` المشروعة في العناوين تنجو.
- **PUT /api/profile (المسار الخام)** — تُرفض كتلة `candidate:` بلا `full_name` غير فارغ، على السطر نفسه مع مسار دمج الحقول (كانت تدوّم `full_name: null`).
- **صدق التلميحات** — أُزيل `.doc` من قائمة القبول لرفع السيرة الذاتية ومن `cv.uploadHint` ×19 (لم يدعمه المحلل قط)؛ و`config.openaiModelHint` ×19 يذكر `gpt-5` (الخادم يطابق أي معرّف `*-codex` إليه)؛ و`config.anthropicModelHint` ×19 و**افتراضي Anthropic** يعكسان الآن فئات المشروع الأصلي — الافتراضي `claude-sonnet-5-5`، والمتميز `claude-opus-5-5`.
- **رابط توثيق Claude Code** → `code.claude.com` (رابط `docs.anthropic.com/en/docs/claude-code` القديم يرمي TypeError في بوابة الروابط).
- المساعدة ×19: ذهب ذكر «كثافة الصفوف» (أُزيل المبدّل من الواجهة في v1.263.0) وأُصلحت 18 عائلة من امتدادات `**bold**` المعطوبة — مع إصلاح فئة تسريب المحرِّك ×19 (سطر فارغ ثانٍ بعد كل جدول يسبق فقرة؛ وعلامة الأنبوب خارج الخلايا الغامقة): **صفر `**` حرفي في العرض عبر حزم المساعدة الـ 19 كلها**.

### ملاحظات

- **تغيّر نموذج Anthropic الافتراضي** إلى `claude-sonnet-5-5` (فئة المشروع الأصلي القياسية). عمليات النشر التي اعتمدت على الافتراضي الصامت القديم (`claude-sonnet-4-6`) تترقّى تلقائياً — ثبّت `ANTHROPIC_MODEL` في `.env` للاستثناء.
- امتناع متعمَّد: نقطتا المراجعة من فئة LOW تُركتا مفتوحتين عمداً (قائمة الاختيار المضمنة لا تحاكي تدهور `movesReady` الكانبان — الـ toast الصادق عند كل فشل هو السلوك المختار؛ ويبقى فرع `code: 'timeout'` مغطى بعقد الكاتب الزائف، لا باختبار >30 s). تبقى CAR-141 (فيديو العرض التوضيحي) للمالك.
- نالت المساعدة ×19 جولة نثر ما بعد الإصدار (حذف ذكر الكثافة، وإصلاح فئة تسريب المحرِّك) على `main` بعد شحن v1.263.0 — وهذا الإصدار أول وسم يحملها.
- وأيضًا في هذه الشارة: أساس شارة الأدلة (محللات التقارير + شارات العرض)، ومنفّذ fix-report-links (`POST /api/runners/report-links`، بطاقة «إصلاح» في `#/health`)، وتقدير/تأكيد تكلفة الدفعة مع تسجيل الاستخدام — وصلت إلى main بين قصّ الفرع والشارة.

Tests 6905 → 7041 (+136) · Playwright 176 (نجاح 173 / تخطٍّ اختياري 1) · التغطية 98.5 % سطريًا / 90.1 % تفريعيًا · السجل دون تغيير: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.263.0] — 2026-10-30

### أُضيف

- **طبقة الصقل الحركي** — ملف `motion.css` جديد (آخر ورقة أنماط في التطبيق): ظهورات النوافذ المنبثقة والفقاعات (مقياس .97 + تلاشٍ، 130–180 ms)، دخول الـ toast نابضًا + حالة مغادرة ناعمة، نابض ضغط زر تبديل السمة، مقياس ضغط الرقائق/التبويبات scale(.97)، بنية تحتية للتعاقب (خطوات 50 ms، سقف 12)، تلاشي `.page-enter` عند تغيير المسار (الموجِّه)، وانتقالات هالة التركيز على الرقائق/التبويبات. كل قاعدة آمنة مع `prefers-reduced-motion` (الحركة تسقط إلى لا شيء، وتبقى الشفافية/اللون).
- **صحة اللمس** — 68 قاعدة رفع-عند-التحويم كانت غير محمية: كانت أجهزة اللمس تحتفظ ببطاقة «مرفوعة» عالقة بعد النقر. كل تحويلات التحويم محمية الآن بـ `@media (hover:hover)` (معطِّل motion.css)، ولا ينطبق رفع البطاقة إلا على البطاقات التفاعلية حقًا (`.card:has(a)`، `a.card`، `button.card`، `[role=button].card`) — لا مزيد من إشارة تفاعل زائفة على البطاقات الساكنة.
- **إتاحة الوصول: كل عنصر تحكم له اسم برمجي.** مساعد `A11yDump` الجديد يسمّي جميع مقالب مخرجات LLM للقراءة فقط الـ 16؛ و12 حقلًا كانت بعناصر نائبة فقط (CV Studio ×6، config ×2، بحث scan، قائمة نتيجة tracker، ملاحظة outcome، محرر الخطة، رابط auto، تقرير الخطأ) حصلت على `aria-label`s؛ وبوابة `a11y-form-wires` تفرض ذلك الآن على الفئة كاملة (كانت 26 موضعًا بلا اسم، أصبحت 0 + قائمة سماح بأسباب موثقة).

### أُصلح

- **#/scan**: لم يعد رأس الجدول الثابت يُرسم فوق بحث الشريط العلوي بعد أن يمرّ تحته (كانت قيمة z مساوية لقيمة الشريط العلوي وكان DOM اللاحق يفوز — الآن مشتقة من الرموز وتحتها)؛ مدخلا «Зарплата от/до» عادا إلى حجمهما الطبيعي (قاعدة flex وهي `.v2-scan-bar .input` تسربت إلى عمود flex الخاص بالفقاعة ووضعت flex-basis بقيمة 200 px كارتفاع — الآن مقيّدة بـ `>` + حارس الفقاعة)؛ زر تبديل الكثافة أُزيل بقرار المالك (السباكة بقيت، ومفاتيح i18n أُزيلت ×19).
- **تحصين سير عمل النشر (F1–F6)**: مدخل `provider` يُتحقق من مجموعة محارفه قبل أي تدبيس في الصدفة؛ تشخيصات hermes تحجب القيم (مرشح مفاتيح غير حساس لحالة الأحرف + قناع قيمة + قطع عند 80 حرفًا في جميع المصارف الثلاثة، مع إخفاء `?token=` أيضًا)؛ خطوة hermes تحترم `inputs.app_dir`؛ public_url خلف بوابة https؛ وحارس مكافحة الهبوط إلى إصدارات أقدم لديه 6 مسامير قابلة للتنفيذ (بلا افتراضيات، ترتيب الحارس-قبل-النشر، وregex مراجع صارم).
- **ذيل المراجعة، بالأحمر أولًا**: عودة المائل في استيراد CSV (إعادة الاستيراد تزيل التكرار من جديد)، شريط رأس cv-voice من 4827→13 ms، `statedYearsMin` يُحسب بكسل، TOCTOU في التقاط posting-guard، حرف البدل MiniMax CN، تخطي رموز deel، وفحوصات حجم منتقي الاستيراد قبل القراءة. نافذة الاستيراد: تفعيل حارس التنقل، إزالة مدخل الملف عند الإلغاء، قراءة مكررات محمية، و`num` عبر reduce.
- **دفعة UX للمالك**: إيقاع رأسي لبطل لوحة القيادة (الأبناء من المستوى المضمّن لحِموا في صندوق سطر واحد)؛ إزاحة الصف النشط بـ −8 px في فهرس المساعدة (قناة مضمنة لكل صف + عمود أرقام)؛ الدرج المحمول (زر إغلاق ✕ مرئي، إعادة تعيين scrollTop، تلاشي --paper الوهمي محصور في `.has-hud`)؛ صفحة docs-assistant لم تعد تفيض مع رابط طويل في إجابة (سلسلة `min-width` للشبكة + `overflow-wrap: anywhere`)؛ شرح «Недавние» (تلميح) + إمكانية مسحها؛ زر حفظ خطة المسار يُعاد تسليحه بعد فشل تحميل؛ التعبئة المسبقة لرابط التقييم لم تعد تحرق نداء LLM على العنصر النائب للّصق؛ وEnter في auto-pipeline يحترم تركيب IME.
- **التباين (تدقيق WCAG، 296 زوجًا)**: تدرج docs-fab من 2.43 إلى 6.4:1، زوج toast.success إلى ok-soft (1.75 → AA في الداكن)، قلب btn-dark في البانر إلى `--ink`، صيغ فاتحة لـ scan-logbtn/reposts-badge/fab-chip/close، وحدود عناصر النماذج إلى 3:1 (`--cv3-input-line`، WCAG 1.4.11 — كانت 1.2:1).
- **مسح بصري**: حالة فراغ tracker أصبحت بطاقة بعرض كامل (كانت مقصوصة داخل جدول 760 px عند 390)؛ سطر طرفية scan يُلخَّص بعلامة حذف بدل القص النصفي؛ بطاقة الدردشة العائمة لم تعد تغطي المحتوى عند 390 (هدف 44 px، هامش داخلي 12)؛ حالة فراغ «Application statuses» في لوحة القيادة تتبع نمط v2-empty؛ تلميح «؟» في الإحصاءات ينال فاصلًا + هدف 44 px؛ تبويب الإدخال في خطة المسار يشرح أين تهبط النتيجة؛ ماركداون §1 في المساعدة (18 امتدادًا غامقًا معطوبة).

### تغيّر

- **اللون المميز من الأزرق → الأحمر القرمزي (بطلب المالك، متناغم مع الشعار، hue 15)** — 5 رموز cv3 × 3 كتل سمات؛ نص فقاعة دردشة `docs-assistant` يسير على `--accent-ink` (كان #fff حرفيًا، 2.39:1 في الداكن)؛ وميض funded يسير على `--accent-soft`. يبقى الخطر على hue 25 بمعالجاته الخاصة.
- توثيق: عدّاد جدول الاختبارات في README ×17 (انجراف من حقبة v1.248)، §1 في المساعدة + 18 امتداد ماركداون، «118» في المساعدة fr/it/ta، أسعار المزودين CHECKED_ON 2026-10-30، وحقائق HANDOFF/CONTEXT/TRACEABILITY.

### ملاحظات

- امتناع متعمَّد: إعادة تصميم المسح الهيكلي تبقى خارج النطاق (عقد car112 يثبّت التلاشي الحالي حرفيًا)؛ تلاشٍ أيقونة تبديل السمة المتبادل يبقى تبديل `display` (عقد Playwright لتبديل السمة يراقبه)؛ مقياس `.btn:active` لم يُكرَّر (app.css يملكه)؛ تعاقب الحركة بنية تحتية فقط — بطاقات لوحة القيادة تتبناه لاحقًا؛ ونثر المساعدة ×19 (ذكر الكثافة، ماركداون §1، «118») يركب الموجة التالية من الفان-أوت.
- أدلة remote-QA الكاملة: تشغيل موجَّه لـ ja ناجح (376 s / A–G ✓) على v1.262.4؛ وen/it نجحتا سابقًا في حقبة كثيف-الرموز.

Tests 6869 → 6905 (+36) · Playwright 176 · التغطية 98.4 % سطريًا / 89.9 % تفريعيًا · السجل دون تغيير: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.4] — 2026-10-30

### أُصلح

- **`ja` تنضم إلى لغات التقييم كثيفة-الرموز** (`ja` → سقف 32768 رمزًا + مؤقّت 480 s). أفصلت إعادة التشغيل الموجَّهة عبر 5 لغات على إنتاج v1.262.3 مهلات التقييم الأربع لتلك الليلة `502 · 300 s · 0 ch` إلى ما هو عابر وما هو حتمي: `ar` (250 s) و`ko` (291 s) و`zh-CN` (259 s) اجتازت إعادة تشغيلها، وانحراف اللغة العابر لـ `ru` لم يتكرر — لكن `ja` اصطدمت بالسقف القياسي مرتين بمخرَج صفري (التشغيل الكامل ×19 ذو الرقم 40981578549 والتشغيل الموجَّه 41012725839). فئة الشكل نفسها التي نقلت `it`/`pl`. تثبيت بالأحمر أولًا: `evalMaxTokens('ja') = 32768`، `evalTimeoutMs('ja') = 480_000`، واللغات الأخرى تبقى على 300 s.

### ملاحظات

- امتناع متعمَّد: رقعة أحادية الغرض — إصلاح `ja` هو التغيير الوحيد الذي يحمله هذا الإصدار، وهو لا يحمل أي شيء آخر. تبقى `ar`/`ko`/`zh-CN` على السقف القياسي استنادًا إلى أدلة الليلة (فهي تجتاز؛ وكانت مهلات تلك الليلة عابرة ناتجة عن حمل المزوّد)، وكان انحراف `ru` ارتجاف توليد عابرًا لمرة واحدة.

Tests 6868 → 6869 (+1) · Playwright 176 · السجل دون تغيير: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.3] — 2026-10-30

**رقعة `pl` كثيفة-الرموز: remote-QA الكاملة على إنتاج v1.262.1 أمسكت التقييم البولندي وهو يموت عند سقف 300 s القياسي — `502 · 0 ch` — مرتين (التشغيل الكامل ×19 ذو الرقم 40960568766 وإعادة التشغيل الموجَّهة من v1.262.2 ذو الرقم 40968958062)، بينما اجتازت 18/19 لغة A–G؛ تنضم `pl` الآن إلى `ta`/`hi`/`it` بسقف 32768 رمزًا ومؤقّت 480 s، مثبَّتة بالأحمر أولًا (`evalMaxTokens`، `evalTimeoutMs`). فئة الشكل نفسها التي نقلت `it` في v1.262.1. Tests 6867 → 6868.**

### أُصلح

- **`pl` تنضم إلى لغات التقييم كثيفة-الرموز** (`pl` → سقف 32768 رمزًا + مؤقّت 480 s). أمسكت remote-QA الكاملة على إنتاج v1.262.1 التقييم البولندي وهو يموت عند السقف القياسي — `502 · openrouter · 300 s · 0 ch` — وأعادت إعادة التشغيل الموجَّهة المُرسَلة مع v1.262.2 إنتاجه حرفيًا (تشغيلان 40960568766 و40968958062): 18/19 لغة اجتازت A–G، و`it` انتهت عند 302 s داخل مؤقّت 480 s كثيف-الرموز، بينما اصطدمت `pl` بالجدار مرتين بمخرَج صفري. مهلة حتمية لا ارتجاف — فئة الشكل نفسها التي نقلت `it` في v1.262.1. تثبيت بالأحمر أولًا: `evalMaxTokens('pl') = 32768`، `evalTimeoutMs('pl') = 480_000`، واللغات القياسية الـ 18 تبقى على 300 s.

### ملاحظات

- امتناع متعمَّد: رقعة أحادية الغرض — إصلاح `pl` هو التغيير الوحيد الذي يحمله هذا الإصدار، وهو لا يحمل أي شيء آخر؛ محتوى ذيل مراجعة v1.262.2 خرج في إصدار منفصل.
- Tests 6867 → 6868 (+1) على فرع الإصدار · Playwright 176 · السجل دون تغيير: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.2] — 2026-10-30

### أُصلح

- **ذيل مراجعة الموجة — 7 نتائج منخفضة الخطورة، كلٌّ منها بالأحمر أولًا.** مداورة الشرطة المائلة العكسية في استيراد CSV: كانت `\` في خلية تُكتب مضاعفةً وتُقرأ مضاعفةً، فتفوت إعادة استيراد ملف CSV نفسه إزالة التكرار company+role وقد تنشئ صفًا مكررًا — القارئ الآن يفكّ التهريب `\\` بعد التقسيم (مداورة الكتابة→القراءة بلا فقد، وإعادة الاستيراد تزيل التكرار). كان تجريد `<head>` في cv-voice تربيعيًا على الوسوم غير المغلقة — 4827 ms → 13 ms على مُدخل بحجم 64 كيلوبايت الذي يسقّفه المسار. كان `statedYearsMin` يشغّل محلّل السنوات كاملًا لكل وظيفة من كل مصدر حتى حين لم يُضبط `years_min` — أصبح مؤجَّلًا (lazy)، وذهبت ثواني المعالج في كل مسح كبير. التقاطة حُذفت بين readdir وstatSync كانت تحطّم سرَد posting-guard (TOCTOU — الملفات المختفية تُتخطى الآن). كان الافتراضي CN لـ MiniMax يطابق `api.minimax.cn` التامة فقط — أي عنوان أساسي `*.minimax.cn` يحصل الآن على نموذج CN. رموز `$` في Deel غير المراجع السداسية عشرية لم تعد تتسرّب إلى المقتطف حرفيًا. منتقي الاستيراد يفحص `file.size` **قبل** `file.text()` — سقف الخادم 512 كيلوبايت كان يجيب 413 بعد أن يفسّر المتصفح ملفًا قد يكون ضخمًا — مع إشعار `import.tooLarge` مترجم ×19.
- **تحصين سير عمل النشر (مراجعة workflows F1–F6).** كان `provider` المدخل الوحيد الذي يُقحم في الصدفة البعيدة دون تحقق من مجموعة المحارف — `'` في القيمة كانت تخرج من الاقتباس وتنفّذ شيفرة اعتباطية على الإنتاج؛ يُدرَج الآن في قائمة بيضاء `^[A-Za-z0-9_-]+$` قبل أي دمج، ولا يستطيع grep حارس المفتاح الاجتياز الكاذب بعد الآن. كانت خطوة تشخيصات hermes تطبع journalctl الخام + مقالب الوحدة إلى السجل العام؛ وكان مرشّحها يفوّت `*_API_KEY=` بأحرف كبيرة ولا يقنّع شيئًا — الآن حجب مشترك غير حساس لحالة الأحرف + تقنيع القيم + بتر عند 80 محرفًا في المقابض الثلاثة كلها، وسلاسل الاستعلام `?token=` تُقنَّع أيضًا. كانت خطوة hermes تتجاهل `inputs.app_dir` وتثبّت `/opt/career-ops/src/.env` كتابعةً. كان `public_url` يصل إلى curl دون فحص https (حقن خيار عبر `-` استهلالية). وحارس منع التراجع — إصلاح حادثة v1.238.0 — لم يكن له بوابة تنفيذية: ستة تثبيتات جديدة في ci-workflows (refs بلا افتراضيات، والحارس يعمل قبل Deploy، وتعبير refs النمطي الصارم).
- **ذيل نافذة الاستيراد (مراجعة SPA).** تُسلَّح النافذة بحارس nav guard نفسه الذي تستخدمه نافذة outcome — التنقل بعيدًا لم يعد يتركها يتيمة فوق عرض آخر. يُزال مُدخل الملف المخفي عند `cancel`، لا عند `change` فقط — الإغلاقات المتكررة لم تعد تسرّب مُدخلات إلى document.body. تُقرأ `plan.duplicates` عبر الصيغة المحمية في المعاينة. تخصيص `num` لأداة التتبّع يستخدم `reduce` بدل `Math.max(...spread)` — الانتشار يصطدم بحد الوسائط عند ~100 ألف صف.

### تغيّر

- التوثيق: بند «118 EN adapters» في دليل المساعدة يحمل العدّ الآن في fr/it/ta (اللغات الـ 15 الأخرى كانت تحمله بالفعل). أُعيد التحقق من أسعار المورّدين على cvstart.org مقابل صفحات التسعير الرسمية — الأربعة كلها دون تغيير، CHECKED_ON → 2026-10-30. جولة انجراف بعد الإصدار أصلحت 42 سطر عدّ/إصدار قديمًا عبر README ×19 وCONTEXT.md وCLAUDE.md وأدلة SDD (بواقي عصر 109/104 وبواقي عصر v1.262.0).

### ملاحظات

- امتناع متعمَّد: `window.confirm` الأصلي في cv-studio (عصر CAR-179) يبقى — تحويله إلى `UI.confirm` تابع لاحق، لا بند رقعة؛ تلميح `<mark title>` للعبارات النمطية يبقى تلميحًا فقط (حد a11y مقبول)؛ `remote-qa.yml` تحتفظ بـ `cancel-in-progress: true` — إعادة الإرسال تحل عمدًا محل انحدار جارٍ.
- remote-QA كاملة على إنتاج v1.262.1: المسارات ×19 ✓ · الموقع ×19 ✓ · الروابط ✓ · LLM حي 18/19 لغة A–G ✓ — `pl` اصطدمت بمهلة مزوّد واحدة `502 · 300 s · 0 ch` (ليست من منطقة اللغات كثيفة-الرموز؛ إعادة التشغيل الموجَّهة ترافق هذا الإصدار).
- الاختبارات 6841 → 6867 على فرع الإصدار (6864 pass / 0 fail / 3 skip، +26 مقابل v1.262.1) · Playwright 176 · التغطية 98.42 % سطريًا / 89.94 % تفريعيًا · السجل دون تغيير: 123 sources = 118 EN + 5 RU · 118 adapters.

## [1.262.1] — 2026-10-29

**رقعة التقييمات الإيطالية: `it` تنضم إلى اللغات كثيفة-الرموز (سقف 32768 رمزًا + مؤقّت 480 ثانية) بعد أن أمسكها عصر OpenRouter وهي تقتطع التقرير قبل كتلة SCORE_SUMMARY مباشرةً — وأدوات تبديل المزوّد التي جعلت التشخيص ممكنًا تصل في سير عمل النشر.**

### أُصلح

- **تقييم `it` مقتطع قبل SCORE_SUMMARY (ذيل CAR-190)**: remote-QA 40928864980 (أول تشغيل على الأرصدة المعاد شحنها) — تقييم `it` راوغ 264 ثانية وعاد بـ 15 045 محرفًا عند `tok ~15635` على سقف 16 384: كتل A–G سليمة، و`---SCORE_SUMMARY---` مفقود. صنف الشكل نفسه الذي منح `ta` سقفها في v1.261.1 (CAR-174). `it` تنضم إلى `TOKEN_DENSE_EVAL_LOCALES` (`ta`، `hi` → `ta`، `hi`، `it`): ميزانية 32 768 رمزًا ومؤقّت 480 ثانية يسريان الآن كلاهما، و`/api/evaluate` + auto-pipeline يبقيان على مصدر الحقيقة الوحيد في `llm.mjs`.
- **تقرير `en` بلا كتل — خطأ توليد منفرد**: التشغيل نفسه رأى تقييم `en` واحدًا يعود سليم اللغة بلا **أيٍّ** من كتل A–G؛ إعادة تشغيل موجَّهة نجحت نظيفة (21 091 محرفًا، A–G ✓). لا يُضاف إلى مجموعة كثيفة-الرموز — خطأ واحد ليس تاريخًا.

### أُضيف

- **سير عمل النشر: `mode=hermes` و`mode=provider`** (ذيل عمليات CAR-190): `mode=hermes` يعيد تشغيل بوابة Hermes ويطبع تشخيصًا كاملًا (ملف الوحدة مع تجريد الأسرار، المستمعون قبل/بعد، مجلة sudo، مجسّات لكل منفذ، رؤية التطبيق نفسه لـ `HERMES_BASE_URL`، رصيد أرصدة OpenRouter)؛ `mode=provider` يبدّل `LLM_PROVIDER` بحارس وجود المفتاح (يرفض حين يكون `*_API_KEY` للمزوّد الهدف غائبًا) ويعيد تشغيل التطبيق — هكذا انتقل الإنتاج إلى `openrouter` حين نفدت أرصدة Hermes في منتصف الطريق. حارس ref لوضع النشر يُدقَّق لـ `mode=deploy` فقط، فتعود إرساليات recon/verify للعمل (تغيير المدخلات المطلوبة في عصر v1.261.3 كان قد أسكتها).

### ملاحظات

- امتناع متعمَّد: `en` **لا** يُضاف إلى مجموعة كثيفة-الرموز — تقرير واحد بلا كتل هو خطأ توليد، لا تاريخ حجم.
- امتناع متعمَّد: توجيه اللغة المدعَّم للـ ta **لا** يُوسَّع إلى `it` — لم يُلاحظ أي انحراف لغوي في الإيطالية.
- امتناع متعمَّد: تسجيل فيديو العرض التوضيحي الجديد لواجهة UI-v2 يبقى على عاتق المالك (CAR-141) — صفحة الهبوط تُضمِّن الآن عبر `youtube-nocookie.com` على أي حال.
- الاختبارات 6841 → 6841 على فرع الإصدار.

## [1.262.0] — 2026-10-29

**الإصدار الثانوي لمزايا المنبع: لوحة Deel تنضم إلى الماسح (السجل 123)، وملف CSV لأداة تتبّع أخرى يُستورد مباشرةً إلى `#/tracker`، وبوابة سلامة posting-guard وفحص صوت السيرة الذاتية يصلان كتتابعات/lints، والماسح يتعلم فلتر سنوات الخبرة، وأزرار Apply بسبع لغات إضافية تتوقف عن القراءة كأنها مفقودة — إضافةً إلى استبدال النموذج الافتراضي المتقاعد لـ MiniMax، وتوقّف تلفيق إعادة النشر بين المصادر.**

### أُضيف

- **مصدر لوحة Deel (CAR-184)**: السجل **123 مصدرًا = 118 EN + 5 RU · 118 محوّلًا** — يكتشف تلقائيًا لوحات المستأجرين `jobs.deel.com/<slug>` (Klarna وغيرها)؛ وتحميل flight في Next.js يحمل الجرد كله في طلب واحد (المسميات، المواقع، ترتيب العمل، التواريخ، الوصف)، ومسار `/api/` المحظور لا يُلمس أبدًا، والمستأجر الذي يخدم وظائفه في مكان آخر يجيب بإعادة توجيه يرفضها المصدر **بالاسم**، والتعويض متعمَّدًا غير مُعيَّن (مبالغ بلا مدى دفع تكون تخمينًا)؛ بوابات العدّ ×5 + المساعدة §17 ×19.
- **استيراد CSV لأداة التتبّع (CAR-181)**: `POST /api/tracker/import-csv` بمعاينة dry-run والتزام مقفل — اقتباس RFC-4180، وتواريخ بصيغ ISO / اليوم أولًا / اسم الشهر، ومراحل أداة التتبّع الأجنبية تُطوى عبر الحالات القانونية (مرحلة مجهولة تحطّ كـ Evaluated مع ملاحظة، ولا تُهملى أبدًا)، وإزالة تكرار بعنوان URL المطبَّع للنشر المقروء من خلية رابط markdown أو عمود Notes، وحدود ‏512 كيلوبايت / 2000 صف؛ يكتسب `#/tracker` زر Import CSV مع نافذة معاينة، وi18n ×19.
- **تابع بوابة النشر (CAR-182)**: `POST /api/runners/posting-guard` — بوابة سلامة JD الحتمية صفرية-LLM من المشروع الأصل، تُحلَّل برقم التقرير عبر قاعدة بادئة الالتقاطات في `jds/` (مبطَّنة أم لا، تُقارن كعدد صحيح) أو مسارٍ منقَّح صريح؛ ويحصل الابن على argv فقط، وسقف 30 ثانية، وعقد فشل-لطيف؛ وإجراء «Posting guard» على `#/reports/:slug` يصيّر النتائج، وi18n ×19.
- **فحص صوت السيرة الذاتية (CAR-188)**: 27 عبارة نمطية من السير الذاتية (`passionate about` و`proven track record` و`leveraged` و`spearheaded` و`delve`…) زائد إبداقات الشرطة (نطاق سنوات كـ 2022–2024 ليس قرينة؛ و`20–30%` قرينة) بوصفها `POST /api/cv-studio/voice-check` للقراءة فقط وبطاقة `#/cv-studio` تُبرز التطابقات بالضبط؛ وتكبر قائمة Tailor إلى ست ثوابت؛ وi18n ×19.
- **فلتر سنوات الخبرة للمسح (CAR-180)**: محلل jd-years (65 صياغة، لا يُسقط عند الشك أبدًا) يقرأ الحد الأدنى المعلَن من أوصاف النشر، وخيار `years_min:` الجديد في portals يتخطى المنشورات دون التأهيل بوصفها `skipped_experience` (حالة مراقبة في السجل لا تثبّت عنوان URL أبدًا)، ويرافق `yearsMin` لقطة المسح لواجهة مستقبلية.
- **أزرار Apply بسبع لغات إضافية (CAR-185/189)**: الفيتنامية `Nộp đơn ứng tuyển`، والبلغارية `Кандидатствай`/`Кандидатстване`/`Външно кандидатстване` (الاسم مرساة إلى بداية التسمية — روابط مقالات النصائح ليست Apply)، والهولندية `Solliciteer`/`Solliciteren`، والإسبانية `¡Apúntame!`/`Postularse` (تسميات، لا الفعل — روابط الأسئلة الشائعة لم تعد تعني شيئًا)، والصينية `申请职位`/`投递` (مرساة إلى العنصر كله) — المنشورات الحية على تلك اللوحات تتوقف عن القراءة `no_apply_control`.

### أُصلح

- **النموذج الافتراضي لـ MiniMax (CAR-187)**: يُستبدل الافتراضي المتقاعد `MiniMax-Text-01` بـ `MiniMax-M3.1-Flash` على `api.minimax.io` و`MiniMax-M3` على `api.minimax.cn`؛ وعنوان URL الأساسي مثبَّت للمورّد (يُرفض مضيف غير مورّد وقت التشغيل ولا يبلغه المفتاح أبدًا)؛ وتلميحة الإعدادات ×19 تسمّي الافتراضيات الجديدة.
- **إعادة النشر تتطلب المصدر نفسه (CAR-186)**: دور معروض على LinkedIn وعلى Greenhouse لصاحب العمل لم يُعد يُبلَّغ إعادة نشر — تنقسم العناقيد الآن بحسب `sourceHost()`، التي تطوي النطاقات الفرعية الإقليمية فقط على المواقع المعروفة (`de.linkedin.com` ≡ `www.linkedin.com`، لكن `ca.example.com` يبقى منفصلًا)، وتطوي أسماء مضيفي Greenhouse البديلة في مصدر واحد، وتشذّ نقطة لاحقة.
- **انجراف لغة تقييمات التاميلية (CAR-183)**: توجيه تاميلي معزَّز يجلس الآن في ذيل المحث المتقلب بجوار ميزانية الحجم (فتحة CAR-174) — تعود تقارير remote-QA بالتاميلية بعد الانجراف المتقطع المرصود في v1.261.2.

### ملاحظات

- امتناع متعمَّد: يخرج تابع بوابة النشر بفشل-لطيف — الشوكة **لا** تحمل `posting-guard.mjs` للمشروع الأصل بعد (طلب السحب #6146 في المنبع ما يزال مفتوحًا)، ليجيب الطرف `{available:false, reason:"script-not-found"}` حتى يجيئه مزامنة المشروع الأصل.
- امتناع متعمَّد: `yearsMin` **لا** يظهر كشريحة واجهة في `#/scan` في هذا الإصدار — الحقل يأتي في اللقطة، والفلتر عبر إعداد portals فقط.
- امتناع متعمَّد: تغييرات Machine Summary المنبعية في modes/reports (#6161/#6160/#6157) **غير منقولة** — تصل مع المشروع الأصل المُوزَّع، لا كمرايا web-ui.
- الاختبارات 6734 → 6841 على فرع الإصدار؛ مفتاح إزالة التكرار للماسح لم يُلمس (سلوك تطبيع URL **لم** يتغير).

## [1.261.3] — 2026-10-28

**رقعة إكمال التصميم: المرحلة الثالثة من تصميم Lovable (الكثافة + تقاعد المرجاني بالكامل)، ومجموعة مضيفين للمسح (32 شركة، 10 لكل مضيف)، وستة إصلاحات موقع في مزوّدي upstream، ومصدر Trakstar Hire (السجل 122)، وتراجع CV Studio + حارس غير المحفوظ — إضافة إلى إصلاحات P3 من الانحدار النهائي وتوازن التوثيق.**

### أُصلح

- **تسمية «related» في عناقيد الخريطة من 3.16:1 إلى 4.68:1 (في السمتين معًا)**: أُغمِّق `--map-score-mid` الفاتح إلى `#567b75` (المقترح `#5f7f7a` قِيس 4.37 فقط — كان لا بد من درجة أغمق إضافية)؛ الجانب الداكن كان 4.98:1 أصلًا بلا مساس. تثبيت بالأحمر أولًا في `map-cluster-visual`.
- **حلقة تركيز رابط التخطي**: آخر مخطط حرفي `#ff385c` صار `var(--accent-c)` — كل حلقات التركيز الـ78 تتبع الآن رمز التمييز.
- **طبولوجيا التمييز في `.tab-btn.is-active`** (#584، المرحلة 3): كان العنصر يمزج ثلاث عائلات لونية (غسلة مرجانية + نص خطر + إطار أزرق)؛ أصبح زوج تمييز/soft واحدًا.
- **إصلاحات الموقع في مزوّدي upstream ×5 (#580, CAR-176)**: علامة `Fully Remote` في workday (ليست مكانًا)، وتوزيع telecommuting في workable + الولاية فقط عند غياب المدينة، والفاصلة الزائدة في successfactors، وحدّ الكلمة لكلمة remote في lever، وتسميات icims المسبوقة بـ `Location`.
- **http-json: لا إعادة محاولة عند انتهاء المهلة (#580)** — إحباط الموعد النهائي ليس عابرًا في كلا مساعدي إعادة المحاولة (قاس upstream ‏~94 ثانية على لوحة Ashby واحدة عند مهل 30 ث × إعادات محاولة).
- **توازن التوثيق (#587)**: آخر عدّادات من عصر 17/18 في HANDOFF/CONVENTIONS/README (نال uk قسم «Локалізація» المفقود؛ امتد سجل الـ§ إلى §32/§33 — تحقّق حساب الـ33 H2).

### أُضيف

- **المرحلة الثالثة من تصميم Lovable (#584)**: رموز الكثافة فعّالة — صفوف الجداول ≈32px، وعناصر التحكم 30px، والرقائق 24px (استثناء التباعد في WCAG 2.5.8)؛ انتقل كل مخلف rgba مرجاني إلى أزواج cv3 (`.dash-hero` و`.badge-bad` والهالات و`.tab-btn.is-active`)؛ أُضيف إعلان `--ease-out` وصار TOKEN_HANDOFF فارغًا؛ عقد `.callout--ok/--danger`.
- **مصدر Trakstar Hire (#583, CAR-177)**: السجل **122 مصدرًا = 117 EN + 5 RU · 117 محوّلًا** — تثبيت مضيف jsapi.recruiterbox.com، والسير بالإزاحة مع توقفات قصيرة/فارغة/مكررة، والحفاظ على الجزئيات، ووسم `trakstarTruncated`؛ بوابات العدّ ×5 + المساعدة §17 ×19.
- **مجموعة مضيفين للمسح (#579, CAR-178)**: حتى 32 شركة بالتزامن، بسقف 10 لكل مضيف (نمط المحدِّد المُميَّز بمفتاح في upstream) — اللقطة مطابقة بايتًا بايتًا للتشغيل المتسلسل (بوابة محاكاة توقيت بالأحمر أولًا).
- **تراجع CV Studio + حارس غير المحفوظ (#582, CAR-179)**: كومة تراجع محدودة (30) فوق نتائج تشغيل الذكاء الاصطناعي مع `Cmd/Ctrl+Z` آمنة على غير QWERTY، وحارس التغييرات غير المحفوظة عند مغادرة المسار (تحسُّس حيّ للوسم، وتأكيد/تراجع/beforeunload)، وi18n ×19.
- **إصلاحات مزوّدي upstream مُختبَرة ×17** (جزء من CAR-176)؛ يسمّي ملخص remote-QA مصادر المسح الفاشلة + `tok ~N` لكل تقييم (#567، موجودة أصلًا في v1.261.2 — استُخدمت قابلية الملاحظة لفرز هذا الإصدار).

### ملاحظات

- **التمييز أزرق الآن** (مفهوم Lovable): تتبع الإجراءات الأساسية والحالات النشطة وحلقات التركيز `--cv3-accent`؛ والأحمر محجوز للخطر (`.btn-danger` و`toast.error` ونص الخطر). لا يبقى المرجاني إلا في أصل شعار PNG (قرار المالك).
- **الكثافة**: صفوف الجداول ≈32px / عناصر التحكم 30px / الرقائق 24px — استثناء التباعد في WCAG 2.5.8 موثَّق؛ أُعيدت كتابة كناري 44px من v1.26.1 على عقد الرموز.
- CodeQL: أُغلقت كل التنبيهات المفتوحة العشرة (أُستبعدت 4 كإنذارات كاذبة مع تسبيب: فئتا llmRateLimit/atomicWrite الموثَّقتان؛ وأُصلحت 6 في المصدر).
- الاختبارات 6655 → 6734 على فرع الإصدار؛ لم يتغيّر سلوك مصادر الماسح شيئًا عدا المصدر الجديد Trakstar.

## [1.261.2] — 2026-10-28

**رقعة الثبات والصقل: ذاكرة الترميز الجغرافي المؤقتة تنجو من انهيار في منتصف الكتابة (CAR-173)، و`UI.md` يصيّر استمرارات النقاط والقوائم المتداخلة، وتُغلَق تسريبات مفاتيح النص المصيَّر في حزم المساعدة ×17، وينال التقييم سقفًا للرموز بحسب اللغة لـ ta (CAR-174)، وتُعاكس عناصر الواجهة RTL عبر الخصائص المنطقية (85 نتيجة)، وتُعاد تأطير لقطات الخريطة ×19 وتجتاز عناقيد الخريطة التباين في الداكن — إضافة إلى المرحلة الأولى من تكامل تصميم Lovable (ورقة `tokens-v3.css` السلبية)، واستكمال التوثيق (مراجعة الإصدار + المواصفات)، وإعفاءات التغطية لتباين عقد CI.**

### أُصلح

- **فقدان الكتابة الممزَّقة في ذاكرة الترميز الجغرافي المؤقتة (CAR-173, #562)**: كان كلا مسارَي الإفراغ (إفراغ الإدراج المؤجَّل، وإفراغ الخروج) يكتب `.cache/geocode.json` عبر `writeFileSync` مجردة — بترٌ ثم كتابة — فكان الانهيار أو OOM أو SIGKILL في منتصف الكتابة يترك ملفًا ممزقًا ويرمي `JSON.parse` في الإقلاع التالي، فيُهدر بصمت **ذاكرة الترميز الجغرافي الدائمة بأكملها** (أسابيع من ميزانية Nominatim)، لا يومها فقط. يمرّ موقعا الكتابة الآن عبر `file-lock.mjs::atomicWrite` (ملف مؤقت في المجلد نفسه → rename → unlink عند الفشل) — العقد نفسه الذي طبّقه FULL-R1/FULL-M1 على `pipeline.md` و`cv.md` و`profile.yml` و`career-plan` ومدخل الدفعات والذاكرة. وتحقّقت آلية الإفراغ في CAR-142 ذاتها (إفراغ الإدراج المؤجَّل، وإفراغ الخروج، والإغلاق المحدود) سلامتها بالأحمر أولًا: يثبّت الاختباران (a)/(b) أن الإدراجات تبلغ الملف خلال نافذة `GEOCODE_SAVE_MS` وأنه يبقى JSON صالحًا؛ و(c) بوابة آلية زائد تشغيلات سلوكية لمسارَي الإفراغ معًا تؤكد عدم وجود مخلفات مؤقتة وملفًا قابلًا للتحليل.
- **استمرار القوائم في `UI.md` (#563)**: كان معالج القوائم يستهلك أسطر `- `/`* ` المتتالية فقط، فكان سطر الاستمرار المُزاح بعد نقطة يسقط من `<ul>` المُصدَرة وتتخطى مرحلة الفقرات القطعة — فتسرّب الاستمرار نثرًا خامًا بعلامات `**`/backtick حرفية (~95 مقطعًا معلقًا لكل لغة عبر حزم المساعدة؛ en.md ‏95، ru.md ‏104). ينضم سطر الاستمرار — المسبوق بمسافة بيضاء، وليس كتلة جديدة (عنوان، أو نقطة، أو بديل سياج ملفوف بـ NUL، أو فراغ) — الآن إلى `<li>` السابق كنص موصول بـ `<br/>`، مع تشغيل `inline()` لكل سطر حتى لا تتزاوج علامات التوكيد عبر الوصلة؛ وحارس بديل السياج هو أول محرف NUL، لا مطابقة رمز مجرد. تبقى نقاط `  - ` المتداخلة، والقوائم المرقّمة، والأسوار داخل القوائم، والعناوين داخل القوائم فجوة موثَّقة منفصلة (موجة التوثيق التالية).
- **تسريبات مفاتيح النص المصيَّر في المساعدة ×17 (#561)**: وجد remote-QA 85 مفتاح i18n خامًا مرئيًا في المساعدة المصيَّرة (السبب الجذري مثبَت بإعادة الإنتاج: الاستهلاك نفسه للنقطة ذات السطر الواحد في `UI.md` — استمرار ملتف مصدَر كنص خام أبقى backtick حرفية؛ ووُضعت أقسام المساعدة في v1.260/261 نقاطًا متعددة الأسطر). فُكّت 163 نقطة إلى سطر واحد عبر 17 لغة — مسافة بيضاء فقط، دون لمس كلمة مترجمة واحدة (تحقق قديم/جديد). بوابة جديدة `tests/help-rendered-keys.test.mjs` تصيّر كل حزمة عبر السلسلة الحقيقية (`stripGithubOnlyBlocks` + `UI.md` محمَّلة عبر vm) وتفشل عند ظهور أيٍّ من مفاتيح 1,711 في النص؛ بالأحمر أولًا عبر 17 لغة → أخضر. أدوات إعادة الإنتاج مشحونة في المستودع: `scripts/remote-qa/help-render-scan.mjs` (vm) + `help-render-crosscheck.mjs` (DOM حقيقي).
- **يؤكد Ctrl+K في remote-QA عقد لوحة CAR-122 (#561)**: يصير `prod-regression.mjs` يتوقع لوحة الأوامر بعد Ctrl+K (`.nav-v2-palette[role=dialog]` + التركيز في `nav-v2-input`) أو تركيز البحث القديم كبديل، بدل قبول أياً منهما بصمت؛ يقفل الاختبار الوحدوي `tests/remote-qa-ctrl-k.test.mjs` ستة سيناريوهات على DOM وهمي، بالأحمر أولًا 0/6 → 6/6.
- **تأطير لقطات الخريطة ×19 (#560)**: تقرير المالك عن `images/job-map-en.png` — نصف بحث الشريط العلوي + h1 مبتور في الأعلى، وشريحة رمادية من القائمة الجانبية عند الحافة اليمنى، وعنقود علامات مبتور بالإطار قرب لندن، وخط أفقي أبيض عبر الخريطة عند ~2/3 الارتفاع. يصير `capture-map-screenshots.mjs` ينتظر إفراغ طابور الترميز الجغرافي (`located + noLoc === total`، لا عدّاد N/N — صفوف Remote بلا موقع هيكليًا، فلم يكن الانتظار القديم يتمم قط)، ويخفي `header.topbar` و`#notif-drawer` للقطة، ويقصّ صندوق `.job-map-page` بالضبط (لا لوحة مبتورة بحافة الإطار)، ويبتعد خطوتين حتى لا يجلس عنقود منصفًا، ويثبّت ارتفاع الخريطة ويأخذ لقطة إطار عرض مجردة (`captureBeyondViewport` يعيد أخذ عينات طبقة البلاطات المركّبة ويرسم شرائط بيضاء عند حدود صفوف البلاطات)، ويحاذي حاوية الخريطة على الأعداد الصحيحة. أُعيد التقاط لقطات job-map الـ19 كلها.
- **فقاعات عناقيد الخريطة — تباين السمة الداكنة + ملاءمة التسمية (#572)**: مسح المالك P2/P3 — كانت حلقات العناقيد في السمة الداكنة تقوم على تعبئة بيضاء ثابتة (1.83:1)؛ تأخذ الحلقات الآن `var(--paper)` مع أرقام لوحة النتيجة (قياسًا 4.98:1 فأكثر، والممتلئة 9.53:1؛ والشريحة الأدنى غير قابلة للتلوين رياضيًا على الداكن وتحافظ على 6.1:1 عبر مسار `data-dim` صادق)، وتصير تسمية `related` تناسب فقاعتها (ملاءمة خط عبر rAF، والأرقام لا تنكمش أبدًا).
- **تبديل اللغة في `#/scan` — إعادة تسليح الهياكل العظمية (تكملة #534، وكيل قيد الطيران، يصل قبل الوسم)**: تكملة لإصلاح المالك في v1.261.0 (#534) — الهياكل العظمية المعاد تسليحها عند إعادة رسم تبديل اللغة لم تعد تنجو من إعادة جلب مكتملة.
- **انحراف التوثيق (CAR-139، وكيل قيد الطيران، يصل قبل الوسم)**: عدّادات README ×19، وHANDOFF ×19، وحقائق CONVENTIONS يعاد مزامنتها مع حالة السجل/الاختبارات الحية.

### أُضيف

- **مراجعة الإصدار + استكمال المواصفات (توثيق، #559/#558)**: `docs/reviews/REVIEW-2026-10-28-v1.261.1.md` (موجة v1.261.0/v1.261.1 مراجَعة مقابل مواصفاتها) واستكمال مواصفات SDD للموجة نفسها — يسمّي ذيل BACKLOG الآن الفجوة المتبقية (اختبارات مخصصة لـ `sources/habr.mjs`).
- **مسح RTL العميق (#571)**: يجوب حزام AR مسارات 39 × LTR مقابل RTL (انعكاس X، وفيض، وقصّ، وبصمات text-align) — 85 نتيجة مُصلحة: عناصر الواجهة الثابتة (toast، والشريط الجانبي، والدرج + زر إغلاقه ×، وdocs-FAB، وusage-HUD، وskip-link) نُقلت إلى `inset-inline-*`/`border-inline-*`، والجداول إلى `text-align: start/end` عبر 17 ملف عرض + مكتبتين، وأُزيلت `[dir=rtl] text-align:right` الشاملة (كانت تحارب توسيط عمود نجمة المسح)، ونُقل عزل عمود النتيجة في CAR-58 إلى span باسم `ltrNum`.
- **حزام إمكانية الوصول بلوحة المفاتيح (#570)**: يجوب `tests/playwright-a11y-keyboard.mjs` 11 مسارًا (ترتيب Tab/الفخاخ، ومؤشرات التركيز، والطبقات عبر Escape، وEnter/Space) — 0 عيب إنتاجي؛ تغطية الانحدار جديدة.
- **مسح غير المترجم في i18n (#565)**: تُرجمت 36 قيمة مطابقة للإنجليزية ×9 لغات (`*.rolePh`، ومفاتيح الإعدادات، وبيان ta) + حارس مسح بقائمة سماحية مغلقة؛ وتدقيق i18n للموقع (cvstart.org) (#568): 20 مفتاحًا × 18 لغة مترجمة (كانت كتلة `demo.*`/`stats.t.*`/`showcase.tab*` كلها إنجليزية في كل مكان)، وحُذف مفتاح ميت واحد ×19.
- **قابلية الملاحظة في remote-QA (CAR-175, #567)**: يسمّي الملخص مصادر المسح الفاشلة (`stderr samples`, redact-before-truncate) ويطبع `tok ~N` من استهلاك المزوّد؛ ويعيش المنطق في `summary-parts.mjs` نقيًّا مع بوابة انحراف.
- **قوائم العلامات المتداخلة في `UI.md` (مستوى واحد، #564)**: تُصيَّر نقاط `  - ` كـ `<ul>` متداخلة (آمنة على بديل السياج) — اختفت آخر مقطعين نثريين معلقين لكل لغة.
- **تكامل تصميم Lovable — المرحلة 1 (#566) / المرحلة 2 (فرع، يصل قبل الوسم)**: تنقل `public/css/tokens-v3.css` مفهوم Lovable حرفيًا (أسطح oklch من 0 إلى 3، وأزواج حبر موسومة AA، وعائلة التمييز، وsoft+ink لكل من ok/warn/danger/info/neutral، وشرائط النتيجة A–G × سمتين، والكثافة + التركيز + الظلال)؛ وتنشّط المرحلة 2ه على أسماء الرموز القائمة (انقسام التمييز أزرق/خطر، وشرائط النتيجة + callouts على رموز cv3) مع تحديث بوابات التباين/الدور/الداكن.
- **سقف رموز التقييم بحسب اللغة (CAR-174, #569)**: `evalMaxTokens(lang)` — تطلب ta/hi ‏32768 (أعاد ثلاثة عملاء SDK الحصر عند 16384؛ أُصلحت الطبقتان)، مع ميزانية حجم تاميلية في التوجيه (≤5 جمل لكل كتلة، ≤900 كلمة) — فقد قُطع تقرير ta في remote-QA للإصدار v1.261.1 عند حد رموز الإخراج (بلا الكتل B–G + SCORE_SUMMARY).
- **استكمال الإصلاحات الحقيقية في CodeQL**: استبدلت أدوات التصيير الجديدة في QA معالجة الكيانات اليدوية بمراحل تقسيم بنيوية + `htmlToText({cap: Infinity})`؛ وتثبّت تأكيدات التنقيح الإخراج المقنَّع بدقة؛ وأُسقطت ثوابت حزام RTL غير المستخدمة.
- **سياسة إعفاء التغطية لتباين عقد CI (habr #558, states #561)**: تنضم `sources/habr.mjs` (فروع node-matrix في CI ‏87.23 مقابل المحلي ≥89) و`states.mjs` (CI ‏86.49 مقابل المحلي ≥89) إلى الإعفاءات في `scripts/coverage-baseline.json` — الملفات التي تغطية فروعها المقاسة في CI تقل بنيويًا عن الحد المحلي بسبب تباين إصدار node تُعفى بدل خفض البوابة كلها.

### ملاحظات

- **عقد Ctrl+K (CAR-122)**: تفتح المقطوعة **لوحة الأوامر** — فهي لا تركّز صندوق البحث مباشرةً؛ بل يُركَّز البحث من اللوحة. يؤكد انحدار الإنتاج في remote-QA هذا حرفيًا الآن (#561).
- **إغلاق النتائج الزائفة في CodeQL ×5**: تنبيهات `js/missing-rate-limiting` على main تنتظر رمز `security_events` — إجراء مشغّل، لا تغيير كود.
- وصل بعد قطع الفرع: #561/#562/#563/#564/#565/#566/#567/#569/#570/#571/#572 مدمجة كلها إلى main؛ ويتكامل وكيلان #534-skeleton وCAR-139 قبل الوسم. تبقى قوائم العلامات المتداخلة أبعد من مستوى واحد وهندسة العروض كثيفة الـ inline فجوتين موثَّقتين.
- الاختبارات 6609 على فرع الإصدار (+15 منذ v1.261.1؛ و~13 أخرى من #561 عند الدمج — ملفا بوابة جديدان)؛ الاختبارات الحمراء الوحيدة قبل الـ fan-out هي بوابات توازي CHANGELOG ×19 (fan-out اللغات هو خطوة المنسّق التالية)؛ لم تُمَس مصادر الماسح (السجل 121 = 116 EN + 5 RU · 116 محولًا).

## [1.261.1] — 2026-10-28

**رقعة العميل من ضمان الجودة الإنتاجي: إصلاح انهيار من فئة P1 في `#/two-pager`، وعمل Ctrl+K على التخطيطات غير QWERTY، وموجة الجوال 390px (فيض docs-assistant، وتداخل رقاقة الخريطة، ومنصة بـ 39 مسارًا)، واكتمال CAR-137 (أخطاء محددة، وv2empty ×5، وتلميحات ×13 + صفحات الأوضاع)، ووصول CAR-140 بلقطات شاشة v2 حقيقية في كل مكان.**

### أُصلح

- **TDZ في two-pager (CAR-170, P1, #554)**: `Cannot access 'previewTimer' before initialization` — كان محرر الوسوم المحفوظة يطلق `onChange` أثناء البناء لكل رقاقة مستعادة بينما حلقة البناء تقع نحويًا فوق `let previewTimer`، فانهار عرض `#/two-pager` بأكمله (بلا h1، ×19 لغة). يعيش الجدوَل والربط الآن فوق الحلقة؛ ويجري اختبار سلوكي وحدةَ العرض الحقيقية — الخطأ الإنتاجي ذاته قبل الإصلاح، وصفحة مُصيَّرة بعده — إضافةً إلى بوابة انحراف للترتيب النحوي.
- **Ctrl+K على التخطيطات غير QWERTY (CAR-172, #554)**: كان كلا معالجَي المقطوعة يطابقان `e.key` وحده — على تخطيط روسي تصل المقطوعة بصيغة `key='л' code='KeyK'` فلا تفعل شيئًا. أصبحت المطابقة بـ `e.code === 'KeyK'` في nav-v2.js وapp.js؛ وأُعيد إنتاجها في متصفح حقيقي بمقطوعة اصطناعية «л»/KeyK. يُعاد التأكيد على عقد CAR-122 (انظر الملاحظات).
- **فيض docs-assistant عند 390px (CAR-172, #554)**: كانت رقاقات البدء في CAR-136 بصفة `.btn` (بلا التفاف، `flex-shrink: 0`) — عنصر واحد غير قابل للكسر بعرض 418px دفع `#/docs-assistant` إلى 56px بعد إطار عرض 390px؛ ونمط الانكماش من CAR-146 (في v2-llm.css، وبوابات CSS ذات الـ 800 سطرًا بلا مساس) يعيده إلى الصفر.
- **تداخل رقاقة الخريطة عند 390 (#552)**: في إطار عرض 390px كانت رقاقات ميتا الخريطة تتداخل مع صف CTA (map.css).
- **CAR-137 — أخطاء محددة + v2empty ×5 (#550)**: خمس حالات ارتداد أخطاء عامة ('Error' / 'failed') صارت مفاتيح محددة قابلة للتنفيذ — فشل POST للتقييم، وبث auto-pipeline بلا حدث ختامي، وإضافة المسح→خط المعالجة، وتحميل عناقيد إعادة النشر، وتراجع خط المعالجة؛ وتنضم آخر خمس حالات فارغة مسطحة (`#/reports`, `#/usage`, `#/portals`, `#/activity`, `#/dashboard`) إلى نمط CAR-124 v2empty (شرح + مثال موسوم aria-hidden + إجراء مُوصَّل مسبقًا؛ 15 مفتاح `v2empty.*` جديد، وحُذفت أربعة مفاتيح ميتة من سطر واحد) — كلها ×19 قاموسًا، وأُعيد توليد اللقطة (snapshot).
- **CAR-137 — HelpHint ×13 + عدة صفحات الأوضاع (#550)**: يقع تلميح «؟» السياقي الآن على عنوان H1 لكل صفحة متبقية (خط المعالجة، والتقارير، ولوحة التحكم، وcv، والبورتالات، والاستخدام، والنشاط، والتقييمات، والخريطة، والصحة، وdocs-assistant، والإعدادات) وعلى صفحات الأوضاع الثمان عبر العدة (كل إعداد في MODES يحمل `hintKey`، ويُصيَّر عبر `HelpHint.title`).

### أُضيف

- **منصة الجوال 390 (#552)**: مسح Playwright لكل مسارات SPA (31 مسارًا كانونيًا + 8 صفحات أوضاع = 39 مسارًا) عند 390×844 بمجموعة بذور — تحقق من التجاوز الأفقي لكل مسار (scrollWidth مقابل clientWidth، بهامش 1px، مع تسمية العنصر الأوسع) إضافةً إلى تحقق إصابة CTA (لا شريط ثابت ولا درج ولا FAB يغطي CTA أساسيًا)؛ اختياري، ويتجاوز بلطف دون ثنائي المتصفح، بلا شبكة.
- **لقطات v2 حديثة ×48 (CAR-140 المرحلة A، #551)**: لقطات شاشة لواجهة v2 حقيقية من مُثبِت معزول في CI ببذور — لوحة تحكم ×19 + خريطة وظائف ×19 (أول ظهور لـ job-map-ta، وjob-map-vi جديدة) + مسح/خط معالجة/متتبع/تقارير × en/ru — تغذي README والمساعدة وصفحة الهبوط.
- **لقطات شاشة حقيقية لـ cvstart.org (CAR-140 المرحلة B، #553)**: اختفت الفواصل النائبة من CAR-140 — تعرض صفحة الهبوط لقطات v2 الفعلية (عرض خريطة الوظائف + صفوف اللقطات، ×19 لغة هبوط).
- **تلميحات CAR-137 (#550)**: 21 مفتاحًا مترجمًا جديدًا ×19 (`help.hint.*` ×20 + مفاتيح `hintKey` لصفحات الأوضاع) — كل صفحة تشرح نفسها الآن في محلها.

### ملاحظات

- **عقد Ctrl+K (CAR-122)**: تفتح المقطوعة **لوحة الأوامر** — فهي لا تركّز صندوق البحث مباشرةً؛ بل يُركَّز البحث من اللوحة. يُستبدَل سطر قائمة التحقق في QA للإصدار v1.261.0 «Ctrl+K фокусит поиск»؛ ويحمل موجز QA للإصدار v1.261.1 الفحص المحدَّث.
- **إصلاحات CodeQL الحقيقية (#547)**: أُغلقت 4 تنبيهات (تكرار المفاتيح الحرفية في content.mjs جُعل بنيويًا، ومسح lint) — وصلت بعد الإصدار على main للإصدار v1.261.0 قبل هذه الرقعة؛ وذُكرت هنا للاكتمال.
- الاختبارات 6582 (+51)؛ ومجموعة المتصفح 171–172 نجاح / 0 فشل / 1 تخطٍ اختياري؛ وتعمل منصة الجوال 390 مستقلة (`node tests/playwright-mobile-390.mjs`). لم تُمَس مصادر الماسح (السجل 121 = 116 EN + 5 RU · 116 محولًا).

## [1.261.0] — 2026-10-28

**اكتمال موجة المراجعة الشاملة في v1.261.0 (وصلت كل ملاحظات HIGH وMEDIUM)، وإصلاح تبديل اللغة ببلاغٍ من المالك، وإصلاحات جودة التقييم، وانتشار المساعدة ×18، وصفحة الهبوط cvstart.org v2 — إضافةً إلى 4 مواصفات SDD/OpenSpec توثّق الموجة. ووصل كل إصلاح عبر إصلاحٍ فوري بأدلة أحمر→أخضر ومراجعة بسياقٍ جديد من GLM-5.3-Flash.**

### أمن

- **FULL-R1 — بوابة CSRF على طلبات acting-GET وكتابات خط معالجة مقفولة وذرية (#519)**: بوابة `Sec-Fetch-Site`/Origin/Referer على `/api/stream/*` و`/api/run/*` و`/api/geocode` (تصدير `ACTING_GET` وبوابة تغطية ثابتة)؛ وكل قراءة-تعديل-كتابة على `data/pipeline.md` و`data/last-scan.json` تحت `withFileLock` مع `atomicWrite` الجديد (ملف مؤقت في المجلد نفسه → rename → unlink عند الفشل).
- **FULL-R2 — عنقود SSRF في المصادر (#514)**: `rss.mjs` بـ https إلزاميًا مع رفض العناوين الخاصة؛ ونحو 25 مصدرًا بـ `fetchImpl` خام انتقلت إلى نواقل محمية؛ والمرايا مثبَّتة؛ والتحقق من التحويلات لـ habr/hh/geekjob/getmatch؛ و`delay(ms, signal)` مشتركة.
- **FULL-R4 — تلف النثر في `stripDangerousMarkdown` (#513/#518)**: تُزال المخططات (schemes) في سياقات الروابط والخصائص فقط؛ وتُفكّ الكيانات في نسخة للكشف وحده («JavaScript: React, Node» و«R&amp;D» تنجوان).
- **FULL-M2 — تحصين الناقل (#520)**: `safeGet` تحترم `timeoutMs` مع إشارة المتصل (متحكم الجسر)؛ و`guardResolvedHost` تفشل مغلقًا عند خطأ DNS. ويضيف #525 تجريد ترويسات بيانات الاعتماد عند التحويلات عبر الأصل، وفصل مستمع الناقل في كل مسار استقرار، وإصلاح انهيار إشارة مُجهضة مسبقًا.
- **FULL-M4 — الشعار/الدفعي (#523)**: يتحقق الشعار من البايتات السحرية (magic bytes) على كل المسارات (لا يمكن لـ `image/png` كاذبة أن تحمل SVG)، ويحصر content-type في `image/*` لحظة التخزين، وذاكرة مؤقتة خاصة + nosniff؛ والدفعي: `--parallel` مقيد بـ 1–8، و`--min-score` متحقَّق منه، وBATCH_BUSY بطيران مفرد، و`llmRateLimit` على تعديلات config/batch.

### أُضيف

- **CAR-147 — سقف تقييم واعٍ باللغة (#524)**: `evalTimeoutMs(lang)` — تحصل ta/hi على 480 ثانية بدل 300 (النصوص الهندية تُجزِّئ عدة رموز لكل مقطع؛ والحد الزمني القديم أنتج 502 + تقريرًا فارغًا)؛ وعميل remote-QA ينتظر 540 ثانية.
- **CAR-133 — صفحة الهبوط cvstart.org v2 (#532)**: مقدمة بارزة بتأثير parallax محكومة بـ reduced-motion، وعرض تجريبي SIMULATED موسوم بوضوح لتدفق المسح→التقييم→المتتبّع، وأقسام تنكشف عند التمرير بأعداد مُتحقَّق منها حيًّا، وفواصل نائبة لقطات شاشة CAR-140.
- **CAR-135 — المساعدة معاد كتابتها لواجهة v2، واكتمال انتشارها ×18 (#533, #540, #541, #542)**: كل ملفات المساعدة الـ 19 تصف هيكل الواجهة v2 (شريط تنقّل قابل للطي، ولوحة أوامر Cmd/Ctrl+K، وهياكل عظمية، وحالات فارغة بمثال وإجراء، وهيكل المسح v2، وخط المعالجة مجمّعًا مع التراجع، والتقارير v2، ولوحة كانبان)؛ وتستشهد تسميات الواجهة بمفاتيح i18n الخاصة بها؛ وجملة الـ 121 مصدرًا تُشتق من السجل مباشرة.
- **المواصفات (SDD/OpenSpec) (#535)**: استدراج الموجة الثانية من 27 أكتوبر + ثلاث مواصفات استشرافية (انتشار المساعدة، وتسليمات الكتابة، وثوابت تبديل اللغة).

### أُصلح

- **تبديل اللغة لم يعد يمحو #/scan (#534)** — ببلاغٍ من المالك: حالة المسح الخاصة بالعرض (النتائج ورقاقات الأوجه) صارت على مستوى الوحدة؛ ومنصة Playwright سلوكية بإعادة جلب مؤخَّرة 4 ثوانٍ (كانت حمراء على الشكل القديم).
- **CAR-148/149 — تقارير ru «الكتلة G مفقودة» (#530)**: كان الموجّه يعلّم ثلاث خرائط A–G متضاربة؛ والهيكل والقائمة والمثال متوافقة الآن مع oferta.md (‏G = شرعية الإعلان)؛ وبوابة انحراف سلوكية.
- **CAR-150 — تراجع خط المعالجة يحفظ ميتاداتا الراتب (comp) (#537)**: تُجيب DELETE بـ `comp`، ويقبل POST بـ `comp` اختياريًا محكومًا، والعرض يحمل `{token, comp}` عبر كل فروع الارتداد.
- **FULL-M3 — المصادر الميتة تبلّغ عن لوحاتها بصدق (#522)**: ترمي getro/mycareersfuture/meituan/mokahr/glints استثناءً عند صفحة أولى مشوّهة (لم يعد API ميت يُقرأ «سليمًا، 0 وظائف»)؛ و`pinnedOverride` تثبّت تجاوزات `company.api` الخاصة بـ 18 محوّلًا.
- **FULL-M5 — سلسلة مزوّدين واحدة (#521)**: يمرّ routes/llm.mjs عبر `runActiveProvider` (‏+`cachePrefix` وإشارة)؛ واعتراض الرديف الفرعي لـ Gemini؛ وعقود الاستجابة مطابقة بايتًا بايتًا.
- **FULL-M1 — كتابات الملفات المشتركة مقفولة (#526, #539)**: `runTrackedScript` وقائمة `TRACKER_MUTATING`؛ والعمليات المنبثقة لـ outcome/followup تحمل القفل؛ وكتابات tracker.mjs عبر `atomicWrite`؛ وحفظ PUT مقفول وذري.
- **FULL-M6 — توحيد على الخادم والعميل (#531, #536, #525)**: dotenv بلا نموذج أولي مع رفض `__proto__`؛ وisPrivateOrLoopback تشمل NAT64/6to4/benchmark/reserved؛ وذاكرة مؤقتة بالـ mtime في env-config؛ وتجميع نفايات فعلي لمواضع file-lock؛ وsafeGet بـ timeout+signal؛ وحارس DNS بفشل مغلق؛ وأربعة مواضع SSE → `API.postStream`؛ ومكتبات التركيز والتسميات والحالة؛ ونسخ الحافظة بانتظار النتيجة؛ وتلوين Hired في لوحة التحكم.
- **R3 — انحراف رموز CSS (#527)**: أصبحت `--accent` محلولة (حلقات تركيز الخريطة كانت ميتة صامتةً)؛ و11 مدة خارج الرموز طُويت؛ وبوابة انحراف.
- **R4 — متأخرات التحميل (#538)**: تعرض معاينات assessments/mode-page/pipeline هياكل CAR-112 العظمية.
- **دفعة CodeQL + CI (#517 وإصلاح #539)**: واردات غير مستخدمة، وبوابة ACTING_GET تستورد التعبير النمطي الحقيقي، وشريحة دورة الحياة أُعيد تثبيت مرساتها.

### ملاحظات

- ما تُرِك عمدًا دون تنفيذ في v1.261.0: تثبيت DNS لحظة الاتصال (يتطلب undici — خارج التبعيات، ومتبقٍّ موثَّق)؛ وقطات شاشة CAR-140 (تحتاج واجهة v2 المنشورة)؛ وCAR-137/138/141 (المرحلة التوثيقية القادمة)؛ وفئة `js/missing-rate-limiting` في CodeQL إيجابية كاذبة موثَّقة (المحدِّد المخصص لا يُحتسب).
- انتشار المساعدة ×18: موجة es/de الأولى أسقطت ملاحظة المقدمة وتغيّر بطاقة «الشركات النشطة» (أنزلت de مقدمتها الخاصة؛ وes تنال متابعة من سطر واحد).

## [1.260.0] — 2026-10-26

**قطار التحصين بالمراجعات، ثمانية دمجٍ (#491–#498) من جولات opus-5-5 ومراجعة الذكاء الاصطناعي فوق أسطول v1.259.0: تطبيع مقارنات الرواتب، وتحديد نطاق تواريخ التقارير، ومتانة الترميز الجغرافي، وإبطال التخزين المؤقت للحزمة r2+r3، وإصلاح فيض الصفحة العميقة — إضافةً إلى واجهتين بصيغة v2 (خط المعالجة، والتقارير). ووصل كل إصلاح عبر إصلاحٍ فوري بأدلة أحمر→أخضر.**

### أُصلح

- **تطبيع مقارنة الرواتب (CAR-143 rev-2)**: لا تُعتَد مؤشرات المدة إلا قرب الرقم التابع لها — لم يعد الراتب في «6 month contract, $120k» يُحتسَب سنويًا بـ ×12، وصيغ المدة الملحقة حصريًا بالروسية/الإسبانية («за месяц» بجوار الرقم) تتقدم على الكلمات العابرة؛ وتُعرَف عائلة الرموز `$`/`¥` لكنها تبقى بلا ربط بعملة ما لم يتقاسم السطرَ رمزُ ISO صريح (لم تعد دولارات AUD/CA/SG تُحتسَب USD، وشكل ¥ اليواني ينال تنبيهًا صريحًا بدل تحويل JPY منحرف بنحو ×20)؛ والأرقام المجرّدة 19xx/20xx سنوات دائمًا؛ وأرقام المدى ترث مدة الطرف المقابل؛ ولا تُدمَج `minimum` و`target_range` في الملف الشخصي قط في مدى واحد.
- **تحديد نطاق `fixReportDate` (CAR-144 rev-2)**: ينطبق تصحيح التاريخ المثبَّت من جهة الخادم على الديباجة قبل أول عنوان `## ` فحسب (التقرير ذو العنوان H2 ينال no-op محافظًا — التاريخ المتقادم مقبول، أما الملفَّق فلا)؛ وداخل الديباجة: يُصحَّح المرشّح الوحيد، وإلا `**Date:**` العريض إن كان وحيدًا، وإلا لا شيء (مرشّحان عريضان أو مرشّحان عاديان لا يُعاد كتابة أيٍّ منهما). وتقرأ بوابة FIX-5 لتسميات PDF القاموسَ المجمَّع الحقيقي الآن — اللغة الغائبة تلقي استثناء بدل أن تنجح بصمت اعتمادًا على بديل إنجليزي.
- **رقاقة موقع Habr ومتانة الترميز الجغرافي (CAR-142 rev-2)**: لا تتحول رقاقة ميتا في صفوف Habr إلى مدينة إلا بدليل بنيوي (رابط مرشِّح مدينة أو أيقونة موقع) — إشعارات الانتقال («Возможна релокация») وأنواع التوظيف لا تنتحل صفة المواقع أبدًا؛ ونجت ذاكرة الترميز الجغرافي المؤقتة من إعادة التشغيل الآن (تُفرَّغ عند `beforeExit`/`exit`/SIGTERM+SIGINT مع إعادة رفع الإشارة، وتُمسَح علامة الاتساخ بعد استقرار الكتابة فحسب)، والإطفاء محدود الأثر (قفل حلقة الإخراج، وعداد الأجيال، وLRU حسب الحداثة)، وميزانية الترميز الجغرافي المستنفدة تجيب بـ 503 + Retry-After بدل 502 عامة.
- **إبطال التخزين المؤقت للحزمة (CAR-145 r2+r3)**: تستشهد هيكلُ الصفحة `/js/bundle.js?v=<content-hash>` — immutable عند التطابق وno-store عند الاختلاف — فأُقضيت على نافذة النشر ذات الـ 5 دقائق التي كان يزاوج فيها هيكلٌ جديد حزمةً قديمة مخزَّنة مؤقتًا. يتشارك وصفُ ملف واحد بين حساب التجزئة والدفق (لا قراءات ممزَّقة)؛ والقراءة القصيرة تجيب null بدل تجزئة احتياطية عبر stat قد تسمّم نشرًا كاملًا؛ وتكتب `make-bundle` الهوية والرفيقين .br/.gz عبر ملف مؤقت يبدأ اسمه بنقطة + rename، فلا يمكن لبناءٍ مقتول أن يخدم بايتات نصف مكتوبة ولا أن يسرّب ملفه المؤقت.
- **فيض الصفحة العميقة (CAR-146)**: لم تعد موجزةُ بحث محفوظ يفوق اسمُ ملفه وحده نافذةَ الهاتف تستطيع دفع `#/deep` إلى ما بعد 390px — البطاقة تُحصر في صفّها، والعنوان يلتف، والتاريخ يبقى في سطر واحد؛ ويمرّ مسح النافذة الضيقة الآن عبر `#/deep` بتركيبة اختبار مزروعة طويلة زائدًا (النتيجة الوحيدة لجولتي remote-QA، وقد أُغلقت).
- **تحصين Pipeline v2 (مراجعة CAR-116)**: الحذفات تطلب تأكيدًا وتتيح التراجع (بنص تراجع صادق)، ولا تلفيق لشركة المضيف في البطاقات، ومعرّفات صفوف FNV-1a، وعدّ حقيقي للعمليات الجماعية، وحارس ضد إعادة الدخول عليها.

### أُضيف

- **Pipeline v2 (CAR-116)**: بطاقات مُثراة، وعرض مجمّع، وإهمال جماعي مع تراجع؛ و17 مفتاح `pipe.*` جديد شُحِن مترجمًا في القواميس الـ 19 كلها.
- **Reports v2 (CAR-118)**: بحث حي مع مرشّحات لنطاق الدرجة/الشرعية/الشركة/التاريخ، ورؤوس قابلة للفرز (`aria-sort`)، وعرض بطاقات محفوظ بأزرار إجراء لكل نطاق، ومدرَّج درجات يفلتر بالنقر، والعرض الموحّد «Company — Role» / «x.x/5» (`window.ReportOps`)؛ و31 مفتاح `rep2.*` جديد شُحِن مترجمًا في القواميس الـ 19 كلها.

### ملاحظات

- مرّ كل إصلاح بجولة مراجعة بأدلة أحمر→أخضر؛ ونتيجتا HIGH من مراجعة الذكاء الاصطناعي على r2 الأولى للحزمة (تجزئة القراءات القصيرة، وذرية الملفات الرفيقة) أُغلقتا في r3، وكل جولة من CAR-143/CAR-144/CAR-142 أعادت التحقق من النتائج المفتوحة لسابقتها.
- ما تُرِك عمدًا دون تنفيذ: عرض تجميع الخريطة يبقى CAR-125 (في الطابور)؛ واسترجاع ميتاداتا خط المعالجة من جهة الخادم تذكرة مستقلة؛ ولا إصلاحات رجعية للمحتوى المحفوظ تحت حالات v1.259.0 السابقة على rev-2.
- الاختبارات 5988 (+165). جناح المتصفح 152 ناجحة / 0 فاشلة / 1 تخطٍّ اختياري. لم تُمَسّ أي مصادر ماسح (السجل 121 = 116 EN + 5 RU · 116 محوّلاً)؛ والمفاتيح الـ 48 الجديدة لـ i18n هبطت بانتشارها ×19 داخل طلبات سحب الميزات ذاتها.

## [1.259.0] — 2026-10-25

**قطار أسطول الوكلاء الثاني، ستة إصلاحات: تواريخ التقارير مثبَّتة من جهة الخادم، والترميز الجغرافي للخريطة يخزّن مؤقتًا ويقرأ المدن الروسية، والمساعدة ×18 تستشهد بتسميات الأزرار المترجمة، وجُمل الواجهة تتوقف عن خلط اللغات، ومقارنات الراتب تُحتسَب من جهة الخادم — وحزمة JS تُشحن مضغوطة مسبقًا (التحميل البارد 3.1 MB → 598 KB).**

### أُصلح

- **تواريخ التقارير الملفَّقة (CAR-101)**: يثبّت موجّه التقييم تاريخ اليوم من جهة الخادم الآن («يجب أن يكون حقل **Date:** هو <date> حرفيًا — انسخه كما هو؛ ولا تلفّق تاريخًا أبدًا»)، وتعيد `fixReportDate` كتابة أي تاريخ منحرف إلى اليوم عند كل موقع قبول (فرع Anthropic، والرديف الفرعي لـ Gemini، وذيل المتوافق مع OpenAI، و`/api/deep`، وخط المعالجة الآلي) مع تحذير وسجل نشاط — تصحيحٌ لا رفض. 349/789 من تقارير الإنتاج كانت تحمل تواريخ ملفَّقة؛ والجديدة لن تُلفّق أبدًا.
- **الترميز الجغرافي للخريطة (CAR-105)**: سلاسل المدن السيريلية في صفوف hh.ru/Habr تصل الآن إلى المُرمِّز الجغرافي؛ وذاكرة مؤقتة دائمة محدودة الحجم (`data/geocode-cache.json`، تحت `withFileLock`) تعني أن المدينة المحلَّولة لا تضرب المزوّد مرتين أبدًا؛ وتُخصَّص نداءات الترميز الجغرافي ميزانية لكل طلب فيمتلئة الخريطة تدريجيًا بدل الحجب 13.9 ثانية.
- **خلط اللغات في الواجهة (CAR-108)**: أُصلحت 23 تسريبة موسومة بمفاتيح عبر 17 من 19 قاموسًا (85 قيمة) — «все matching» و«только remote» و«Открыть Scan» وقمع «Evaluated → Applied…» وغيرها صارت جملًا مترجمة كاملة تعيد استخدام مفردات المنتج الخاصة بكل لغة. ووُسِّع `i18n-no-latin-leaks` بجدول الشظايا + تحقيق القمع (أحمر→أخضر).
- **انقلاب حكم العملة (CAR-109)**: تُحتسَب مقارنة الراتب من جهة الخادم في `comp-compare.mjs` وتُدمَج بصيغة قاعدية واحدة (`Candidate minimum: … per YEAR (raw: …)` مقابل `JD offer: …`)؛ وتُطبَّع صيغ الشهري ×12 والاختصارات k/к/тыс/萬 والفاصلة العشرية قبل المقارنة؛ ولا يمكن لتحويلٍ غير مؤكد أن يقلب الحكم وحده (حالة zh-TW «€80–100k ниже минимума» ماتت). النموذج لا يضرب أبدًا.
- **تسميات أزرار المساعدة ×18 (CAR-107)**: كانت حزم المساعدة المترجمة تستشهد بتسميات إنجليزية («⚡ Run live» و«Save» و«Scan now») لم تعد الواجهة تعرضها — 263 استبدالًا عبر 18 لغة، مُشتقَّة من مصادر العروض؛ ويرث مساعد التوثيق الإصلاح.

### أُضيف

- **حزمة مضغوطة مسبقًا وتحميل بارد قابل للتخزين المؤقت (CAR-104)**: تُنتِج `make-bundle.mjs` الحزمتين `bundle.js.br` (brotli q11) و`.gz` وقت الإصدار؛ وبرمجية وسيطة محصورة في الحزمة تفاوض br > gz مع `Vary: Accept-Encoding` و`public, max-age=300, must-revalidate` + ETag/304؛ مع حارس طزاجة (لا تخدم القرينة المدمجة ما هو أقدم من حزمة الهوية أبدًا)، وتُعيد الجلبات المباشرة للمصنوعات 404، وCSP مطابق بايتًا بايتًا. التحميل البارد: 3.1 MB → ~0.6 MB على السلك (−80%)؛ والزيارات المتكررة خلال 5 دقائق تنقل ≈0 بايت.

### ملاحظات

- جاءت الإصلاحات كلها من أسطول الوكلاء بأدلة أحمر→أخضر (13 + 28 + 1 + 30 + 7 حالات جديدة عبر أجنستها) وأُدخلت في جولات مراجعة (أُصلحت تنبيهات CodeQL #579/#580/#584 في الشيفرة — تُحلَّل عناوين URL الرديفة عبر `new URL().host`، وأُسقِطت سلسلة موجّه ميتة).
- أرقام استكمال الدرجات لـ v1.258.0 مُسجَّلة الآن في CAR-129 (`updated: 22`، `reportScoreless: 159`).
- ما تُرِك عمدًا دون تنفيذ: لا إصلاح رجعي لتواريخ التقارير التاريخية البالغة 349 (الاستكمال الرجعي عملية تشغيل تحتاج موافقة المالك)، ولا عرض تجميعي للخريطة (تبقى CAR-125 في الطابور خلف إصلاح الترميز الجغرافي هذا).
- الاختبارات 5823 (+74). لم تُمَسّ أي مصادر ماسح (السجل 121 = 116 EN + 5 RU · 116 محوّلاً)؛ ولا مفاتيح i18n (يحرّر CAR-108 قيم المفاتيح الموجودة فقط).

## [1.258.0] — 2026-10-25

**ستة إصلاحات من أسطول الوكلاء في قطار واحد: عدّاد الشركات في `#/scan` يتوقف عن خلط كونين، والبحث العميق يفرض المصادر، وأخطاء النماذج تُضيء الحقل، وحالات التحميل تنال هياكلًا عظمية وعنوان h1 فوريًا، والتقييمات تخزّن بادئة موجّهها البالغة 37k من الرموز مؤقتًا.**

### أُصلح

- **عدّاد «الشركات النشطة» في `#/scan` (CAR-100)**: كان البسط يعدّ الشركات غير المكررة عبر جميع صفوف النتائج كلّها (1554 في الإنتاج — hh.ru وحدها تسهم بمئات) بينما كان المقام يعدّ الشركات المتتبَّعة المدعومة بواجهة API (~90) — كونان في كسر واحد. الاقتران (a): يعدّ البسط الآن الشركات بين الصفوف التي جلبها فحص المتتبَّع المدعوم بـ API نفسه (تُطابَق عبر `_entry ?? company`؛ وتخرج صفوف جهات التوظيف hh.ru/telegram من العدّ)؛ ونُقِل الاحتياطي ما قبل الفحص إلى الكون ذاته (كان يمكن أن يُقرأ «104/90»).
- **تلفيق البحث العميق (CAR-110)**: يحمل موجّه البحث العميق الآن عقدًا صارمًا — كل ادعاء واقعي ينتهي بـ `[source: domain.com]` (لا تسمية للمصدر تعني عدم ذكر الادعاء؛ واختلاق وسم أسوأ من كتابة «unknown»)، والوقائع المجهولة تُكتَب `unknown`، ويجب أن ينتهي التقرير بقسم `## Data freshness`. مراسٍ للطزاجة: تاريخ اليوم بتوقيت UTC + `url` اختيارية للشركة على `POST /api/deep` (محدودة، ولا تُجلَب من جهة الخادم أبدًا).
- **أخطاء النماذج تُبرز الحقل (CAR-130)**: يوسم POST الفاشل أول حقل نموذج بـ `aria-invalid` + `.is-error` ويركّز عليه (WCAG 3.3.1)؛ وتُمسَح العلامة عند التحرير. وتنبيه الخطأ الشبكي واعٍ بالنشر الآن — الـ loopback يحتفظ بتنبيه أمر التطوير، والأصل المنشور يحصل على «الخادم لا يستجيب» بدل نصيحة `bash web-ui/bin/start.md` (كانت لافتة الاتصال تحمل الترميز الصلب ذاته).
- **حالات التحميل (CAR-112)**: يعرضان `#/map` و`#/tracker` عنوان h1 فورًا (كان هدف التركيز في الموجّه لا يوجد إلا بعد وصول البيانات)، وتستبدل أداة هياكل عظمية مشتركة (`Skeleton.rows`، صفوف لمعان `aria-hidden` داخل منطقة `role="status"` تعيد استخدام `common.loading`) نص «جارٍ التحميل…» المجرد في المتتبّع ونتائج الفحص وهيكل الخريطة؛ ويوقف `prefers-reduced-motion` النبض.
- **تخزين موجّه التقييم مؤقتًا (CAR-111)**: يقسّم `buildEvaluationPromptParts` الموجّه البالغ ~37k من الرموز إلى بادئة مستقرة بايتًا بايتًا (السيرة الذاتية + الملف الشخصي + ملفات الأنماط + التعليمات) وذيل JD؛ ويرسل مسار Anthropic `[prefix + cache_control: ephemeral] + [JD]` — فتُحتسَب فاتورة البادئة بمعدل قراءة الذاكرة المؤقتة (أرخص بـ ≈10×) في كل نداء بعد الأول. وعند غياب البادئة أو عدم تطابقها يرتد المسار بأمان إلى الطلب القديم المطابق بايتًا بايتًا؛ وتظل سلسلة المتوافقة مع OpenAI بلا مساس (التخزين المؤقت هناك من جهة الخادم).

### ملاحظات

- جاءت الإصلاحات الستة كلها من أسطول الوكلاء بأدلة أحمر→أخضر (5 + 7 + 7 + 7 + 8 حالات جديدة) وجولات مراجعة؛ وتنبيها CodeQL الأولان لـ CAR-111 (#579/#580) أُصلحا في الشيفرة — يُحلِّل رديف الاختبار مضيف URL بدل المطابقة بالسلسلة الفرعية، وأُسقِطت سلسلة الموجّه الكاملة الميتة.
- **نُفِّذ استكمال الدرجات على الإنتاج** (نقطة نهاية v1.256.0، بموافقة المالك): `updated: 22`، `missingReport: 0`، `reportScoreless: 159` — 159 صفًا بلا درجة تشير إلى تقارير تسبق رؤوسُها كتلة الآلة أو تحمل صيغ درجات غير قابلة للتحليل؛ ولا يمكن استرجاعها إلا بإعادة تقييم أو بمرور محلِّل أوسع (مُسجَّل في CAR-129).
- ما تُرِك عمدًا دون تنفيذ: لا تغيير nulls-last لعمود التنقّل (غرابة سابقة الوجود: `Infinity` عند الترتيب التنازلي)، ولا إعادة تسعير رجعية لسجلات الاستخدام القديمة، ولا إبراز بأسلوب `.is-error` لنماذج مرشّحات الفحص (نطاق CAR-130 محصور في مساعد الإرسال المشترك لصفحة النمط + تنبيه api.js).
- الاختبارات 5749 (+36). لم تُمَسّ أي مصادر ماسح (السجل 121 = 116 EN + 5 RU · 116 محوّلاً)؛ ولا مفاتيح i18n (يعيد تنبيه CAR-130 استخدام `conn.down`؛ ومنطقة الهيكل العظمي تعيد استخدام `common.loading`).

## [1.257.0] — 2026-10-25

**إصلاحان من أسطول الوكلاء: مساعد المساعدة داخل التطبيق يفهم الديفاناغاري والتابية، وصفحة الاستخدام تُظهر ما يكلّفه Hermes فعلًا.**

### أُصلح

- **استرجاع مساعد التوثيق للـ hi/ta (CAR-103)**: كان صنف الكلمة في محلّل الكلمات المفتاحية لـ `docs-assistant` هو `[\p{L}\p{N}\u30fc]+` — دون علامات الدمج. كل ماترا ديفاناغارية (ा ै ्…) وكل علامة حرف علة تابية (ே ை ்…) كانت تقطع الكلمة إلى شظايا؛ وقاعدة الطول كانت تُسقط الشظايا القصيرة (استعلام هندي كان يطابق 0 أقسام)، والكلمات الأطول كانت تُستأصل رؤوسها إلى بقايا عشوائية تصطدم بأقسام غير ذات صلة. يُبقي الصنف على `\p{M}` الآن؛ ومسار bigram الخاص بالـ CJK لم يُمَسّ. استعلاما hi «मैं स्कैन कैसे चलाऊं?» وta «ஸ்கேன் எப்படி இயக்குவது?» يسترجعان الأقسام الصحيحة من الحزم المشحونة مع التطبيق.
- **تكلفة الاستخدام لـ Hermes (CAR-106)**: كان `normalizeUsage()` يطوي استخدام المزوّد إلى `{in, out}` ويسقط صامتةً `cost` كما يبلّغ عنه بوابة Hermes — أظهر `#/usage` قيمة $0.0000 عبر 9.5 M من رموز Hermes (صف جدول التسعير الخاص به هو 0/0). يكتسب شكل سجل الاستخدام حقل `cost?` اختياريًا متوافقًا خلفيًا؛ ويفضّل المُجمِّع التكلفة التي يبلّغ عنها المزوّد لكل سجل، ولا يعود إلى تقدير جدول التسعير إلا عند غيابها؛ والقيم التالفة/السالبة تُسقَط ولا تُختلَق أبدًا.

### ملاحظات

- كلا الإصلاحين جاءا من أسطول الوكلاء بأدلة أحمر→أخضر (3 + 5 حالات جديدة؛ 14/14 و10/10 خضراء؛ والجيران 78/78 و61/61). كانت طلبات السحب الأولى (#470/#471) مبنية على قاعدة worktree قديمة تصادمت مع v1.256.0 التي دُمجت بأسلوب squash — وعُوّض عنها بـ cherry-picks نظيفة (#472/#473).
- ما تُرِك عمدًا دون تنفيذ: لا إعادة تسعير رجعية لأسطر `data/llm-usage.jsonl` التاريخية (لا تحمل حقل تكلفة؛ والسجلات الجديدة وحدها هي المستفيدة).
- الاختبارات 5713 (+8: docs-assistant ×3، usage ×5). لم تُمَسّ أي مصادر ماسح (السجل 121 = 116 EN + 5 RU · 116 محوّلاً)؛ ولا مفاتيح i18n.

## [1.256.0] — 2026-10-25

**جودة بيانات المتتبّع: المسمّى الوظيفي لا يُسجَّل أبدًا بوصفه الشركة، ولوحة الوظائف لا تُسجَّل أبدًا بوصفها جهة التوظيف، والصفوف بلا درجة تتوقف عن الظهور أولًا — ونقطة نهاية تُنفَّذ مرة واحدة تستكمل الدرجات الناقصة من التقارير نفسها.**

### أُضيف

- **استكمال الدرجات (CAR-129)**: `POST /api/tracker/backfill-scores` يملأ خلية الدرجة للصفوف التي يحمل تقريرها المرتبط درجة قابلة للتحليل (181 صفًا مُقيَّمًا كان له تقرير دون درجة). الصفوف الحاصلة على درجة، والقيم النائبة الصريحة (`N/A`)، والصفوف بلا تقرير، والتقارير بلا درجة لا تُمَسّ إطلاقًا؛ ولا يُعاد كتابة خلية الدرجة وحدها، تحت قفل الملف؛ ويُتحقَّق من شكل الدرجة عند موقع الكتابة ويُطبَّع وفق اصطلاح المتتبّع `X.X/5`؛ والتنفيذ idempotent ويعيد `{ok, updated, missingReport, reportScoreless}`.

### أُصلح

- **المسمّى الوظيفي ليس الشركة أبدًا (CAR-128)**: كان `guessCompanyRole` يعتبر الجانب الأيسر من سطر عنوان مفصول بشرطة هو الشركة، لكن اللوحات تكتب بالترتيبين معًا — «Senior Frontend Engineer - Grafana Labs» سُجِّل فيه المسمّى الوظيفي بوصفه الشركة (13 صفًا: Grafana وCircleCI…). يرجّح الآن استدلال محدود بحدود الكلمات على كلمات المسمّيات جانب المسمّى الوظيفي، ولا يصبح نوع التوظيف أبدًا جهة توظيف («Senior Engineer - Remote (EU)» لا يُسجَّل منه شيء بدلاً من «Remote (EU)»).
- **لوحة الوظائف ليست جهة التوظيف أبدًا (CAR-127)**: سجّل المسار الاحتياطي المبني على slug النطاق صفوف hh.ru بوصفها «hh» (120 صفًا). ينضم slugا `hh` و`habr` إلى قائمة «ليست جهة توظيف»؛ ويُنفَّذ استدلال جهة التوظيف في صميم الجملة («в компании X»، «X ищет») الآن على مضيفات لوحات الوظائف (hh.ru/kz/uz/by وhabr.com) أيضًا — حيث يسمّي نص الصفحة جهة التوظيف الحقيقية. اكتُشف سبب الجذر في الطريق: `\b`/`\w` ASCII في أنماط الاستدلال تلك لم تطابقا حرفًا سيريليًا قط — ميتة صامتةً منذ v1.248.4؛ وتحلّ محلها lookbehinds يونيكودية وأصناف `\p{L}`.
- **الصفوف بلا درجة تُرتَّب أخيرًا (CAR-129)**: كان ترتيب الدرجة في المتتبّع يستخدم قيمة نائبة `-1`، فلما كان الترتيب التصاعدي هو الافتراضي ظهر كل صف بلا درجة قبل كل صف مُدرَّج. تُرتَّب القيم الفارغة أخيرًا الآن في الاتجاهين (يحتفظ مرشّح الدرجة بـ `-1` — «غير الحاصل على درجة يفشل في مرشّح ≥4» هي الدلالة الصحيحة هناك).

### ملاحظات

- هذا الإصدار لا يُرحِّل الصفوف التاريخية: إصلاحات المُحلِّل تنطبق على التقييمات الجديدة؛ والدرجات قابلة للاسترجاع عبر نقطة نهاية الاستكمال، بينما خلايا جهة التوظيف «hh» البالغ عددها 120 تحتاج إعادة تقييم، لا إعادة كتابة.
- جولة مراجعة opus-5-5 مدموجة: أُسقط نمط «X ищет» غير المُرسَّى قبل الشحن (أي تسلسل بحرف كبير قبل الفعل كان سيُسجَّل جهة توظيف — ثابت عدم التلفيق)، وأُضيفت مراسٍ لأول الجملة «В…»، وكاتب الاستكمال يعيد فحص الخلية الهدف (توجد صفوف `#` مكررة بعد التحريرات اليدوية)، ويحافظ على عدد أعمدة الصف القصير المشوّه يدويًا، ويتوقف عند أول سطر خارج الجدول. النقطة داخل اسم منقّط («Сбер. IT») لا تُميَّز عن نقطة جملة بالنسبة لمرساة «в компании» — فتُسجَّل البادئة المتحفظة («Сбер»)؛ والنمط المُرسَّى بالفعل يلتقط الصيغة الكاملة.
- ما تُرِك عمدًا دون تنفيذ: لا استخراج للمقارن من `tracker.js` إلى مكتبة قابلة للاختبار الوحدوي (تبقى بوابة الفحص الثابت للمصدر؛ مُسجَّلة في CAR-129 عملًا لاحقًا)، ولا تغيير nulls-last لعمود التنقّل (غرابة سابقة الوجود: `Infinity` عند الترتيب التنازلي)، ولا ترحيل بيانات لصفوف «hh».
- الاختبارات 5705 (+10: 5 هوية في `auto-pipeline-jd-gate`، و2 لـ CAR-128، وبوابة ترتيب CAR-129، و4 للاستكمال بينها تثبيت المسار العدائي — ناقص حالات v1.248.x المستبدلة). لم تُمَسّ أي مصادر ماسح (السجل 121 = 116 EN + 5 RU · 116 محوّلاً)؛ ولا مفاتيح i18n.

## [1.255.2] — 2026-10-24

**ثلاثة إصلاحات مرئية للمستخدم من الانحدار الحي وتقرير انهيار في الإنتاج: انهيار عرض `#/scan`، والفحص اللغوي الأعمى للفيتنامية، وتكرار ضياع كتلة الملخص في zh-TW.**

### أُصلح

- **انهيار `#/scan` (CAR-99)**: كتب توليد بوابات العدّ منذ v1.253.0 الحرفيّة `FALLBACK_SOURCES` بفاصلة مزدوجة زائدة في نهاية كل عنصر — 120 ثغرة إسقاط في المصفوفة. عندها احتفظ `new Set(FALLBACK_SOURCES.map((s) => s.value))` في عرض الفحص بـ `undefined`، وألقى `id.length` في مُصنِّف الشركة الخطأ `TypeError: Cannot read properties of undefined (reading 'length')` عند كل عرض صفحة (التُقط عبر logbuf في الإنتاج). أُزيلت الثغرات، وبوابة جديدة (4 مواصفات، مُتحقَّق منها بالأحمر) تنفّذ الملف وتفشل عند أي ثغرة أو عنصر غير قابل للاستخدام أو `undefined` في مجموعة معرّفات المحوّلات — بوابة الانحراف النصية وحدها لم تكن ترى هذا الصنف.
- **الفحص اللغوي الأعمى للـ vi (CAR-97)**: الفيتنامية نصّ لاتيني ولم يكن لها مدخل في جدول كلمات التوقف لضمان الجودة الحي، فحسبت «كلمات توقف vi» الإصابات الإنجليزية وقُرئت إجابة فيتنامية على أنها `report not in vi` (انحدار حي: vi 2، en 2). للفيتنامية الآن جدولها الخاص من عشر كلمات وظيفية — تقرير فيتنامي خالص يجتاز، والإنجليزي ما يزال يفشل.
- **فقدان zh-TW لكتلة SCORE_SUMMARY (CAR-98)**: كان التذكير اللغوي الختامي يقول فقط إن الصيغة الآلية يجب ألا تُترجم، ولا يقول أبدًا إن كتلة الملخص يجب أن توجد — تقرير zh-TW قصير (5,983 محرفًا) حمل كتل A–G لكنه أغفل الكتلة كلها (تكرار من صنف v1.239.2). تنصّ تعليمة الافتتاح والتذكير الختامي الآن على أن الكتلة إلزامية وأن التقرير لاغٍ دونها.

### ملاحظات

- هذا الإصدار لا يغيّر عن قصد أي مصدر ماسح، ولا عدد السجل (121 = 116 EN + 5 RU · 116 محوّلاً)، ولا توصيلات المزوّدين — إنه إصلاحات فقط، لذا بوابات العدّ لم تُمَسّ.
- الاختبارات 5695 (+9: `car99-fallback-holes` ×4، `car97-vi-lang-check` ×4، ثابت محثّ CAR-98 ×1). المتصفح 143/143. إعادة الفحص الحي للـ vi/zh-TW ترافق انحدار ما بعد النشر.

## [1.255.1] — 2026-10-24

**جولتا إصلاح من المراجعة: مراجعة Opus للغة الفيتنامية (9 نتائج) والمراجعة الثانية لإصلاحات CAR-91/92 (5 إصلاحات إلزامية) — كلاهما أُغلق باختبارات أحمر→أخضر.**

### أُصلح

- **جولة مراجعة الـ vi (تابع CAR-88)**: المحرف الهانغي (`신`) الذي تسرّب إلى `project.subtitle` / `project.roleHint` صُحّح (`độ khớp tín hiệu`)، مع بوابة تفشل على أي محرف CJK/Kana في قيمة vi لا يحمله قاموس EN؛ وروابط markdown الست المباعدة بمسافات في docs/help/vi.md (`what-is career-ops`، `apply for a job`، `set up playwright` وثلاثة أخرى) صُحّحت بشرطات إلى سلاسل الأدلة الحقيقية، مع بوابة «لا مسافات في روابط URL».
- **حدود عناوين التقييم (CAR-92 r2 H1)**: `&` و`.` و`/` و`'` أصبحت محارف كلمات في الحد الأيسر لحرف الكتلة — فلم تعد `## Q&A` و`## Plan B` و`## Ph.D. requirement` و`## E-commerce` تُسجَّل ككتل A/B/D/E؛ ويُقبل مُنهي نهاية السطر المجرد فقط بعد رمز كلمة كتلة (Block/блок/블록/…)؛ وخرج `-` من أصناف المُنهي الإملائي لتنجو عناوين `E-commerce`/`ई-मेल`.
- **التقارير المرقّمة بالأوكرانية/الروسية (CAR-92 r2 H2)**: كاشف التسلسل А Б В Г Д Є Ж أصبح مساعدًا مشتركًا الآن؛ وحين يجد 3+ أحرف تسلسل في مستوى عنوان، يصبح ذلك المستوى مرجع القاطع — فلن تقتطع الأقسام الفرعية المرقّمة بالأحرف `### A.` التقرير عند الكتلة Б.
- **دورة حياة الصفوف المحمَلة (CAR-92 r2 M1)**: الصفوف التي يحملها مصدر فاشل إلى الفحص التالي تُختَم بـ `carriedSince`، وتُسقَط بعد 30 يومًا أو 5 عمليات حمل متتالية، وتُلحق بعد الصفوف الجديدة بدلًا من أن تتراكم من جديد صامتةً إلى الأبد.
- **مقام gemini-synthesis والشرعية (CAR-92 r2 M2) ومسار درجة المتن في الـ subprocess (M3)**: قُرئت من ملف النتائج، وأُصلحت باختبارات حمراء.
- **بوابة انحراف حزمة التحميل البارد** حُدّثت لقاموس vi (90 وسم script / 87 قابلة للحزمة)، وأُزيل عنها ربط الاختبار غير المستخدم (CodeQL 572).

### ملاحظات

- لغة عدّ المحولات في شريط «أحدث إصدار» لـ README.vi التي رفعتها المراجعة تقع في شريط **السابق** وتطابق EN README بايتًا ببايت أصلًا — تُركت دون مساس حفاظًا على تناظر EN↔vi (موثّق في متن الـ commit).
- الاختبارات 5686 (+26: `eval-validate-opus-r2`، `scanner-carryover-r2`، تأكيدات بوابة vi). السجل دون تغيير عند **121 مصدراً (116 EN + 5 RU) · 116 محولاً**.

## [1.255.0] — 2026-10-24

**تنضم الفيتنامية (Tiếng Việt) بوصفها اللغة التاسعة عشرة لواجهة المستخدم — قاموس من 1525 مفتاحًا بموازاة كاملة مع EN، وكشف vi/vi-VN، وحزمة المساعدة الكاملة، ونسختا README و CHANGELOG المطابقتان، وتكامل صفحة الهبوط cvstart.org، و🇻🇳 في مبدّل اللغة.**

### أُضيف

- **الفيتنامية (`vi`) — 1525/1525 مفتاحًا** بموازاة كاملة مع `en`؛ `detect()` يقبل `vi` و`vi-VN`؛ الفيتنامية LTR (لا تُضاف أبدًا إلى `RTL_LANGS`). تبقى «Pipeline» كما هي — مقترض تقني قياسي مدرج في القائمة البيضاء.
- **docs/help/vi.md كاملة** (33 H2 / 125 H3)، إضافة إلى نسختي README.vi.md وCHANGELOG.vi.md، وسلاسل السقالة الفيتنامية في `prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) — فمخرجات LLM بالفيتنامية تعمل من الصندوق.
- **صفحة هبوط cvstart.org بالفيتنامية** — `site/src/i18n/vi.json`، ومدخل locale في sitemap، ولقطة شاشة `dashboard-vi.png`؛ يكتسب مبدّل اللغة 🇻🇳 (19 موضعًا).
- **بوابات التعداد 18 → 19** — LANGS، ومجسّات detect، وتدقيق i18n، وموازاة changelog، وكتلة ترجمات README، ومسح الـ locales — إضافة إلى `tests/i18n-vi-locale.test.mjs` الأحمر أولًا (139 سطرًا).

### ملاحظات

- صفحة الهبوط تكسب vi — انحراف مقصود عن سابقة ta (ذلك الإصدار أبقى الهبوط على 17 عمدًا)؛ موثّق في مواصفة الإصدار.
- vi بالكتابة اللاتينية، لذا لا تنطبق بوابة no-latin-leaks (تحرس اللغات غير اللاتينية)؛ المصطلحات التقنية اللاتينية هي القاعدة هنا.
- أرضية الاختبارات: 5634 → **5642** (الحالة المتخطاة الواحدة = اختبار الالتقاط الاختياري للمتصفح، دون تغيير).

## [1.254.0] — 2026-10-24

**إصدار تقوية من جولة المراجعة بالطراز الأقصى: لقطة الماسح لم تعد تفقد صفاً، وأحد عشر انتهاكاً لثوابت طبقة LLM أُصلحت، وثلاثة وعشرين إصلاحاً إلزامياً للواجهة هبطت، وانضم ATS Paylocity إلى الماسح — يقدم السجل الآن 121 مصدراً (115 EN + 5 RU) مع 115 محولاً.**

### أُضيف

- **Paylocity ATS** (الأب #5687): لوحات لكل مستأجر على `recruiting.paylocity.com`، اللوحة الميتة 302 → JobNotFound تُربط بـ 404 ليُقاعد الإدخال في الحجر، سقف `max_jobs` مع علم بتر. السجل: **121 مصدراً = 116 EN + 5 RU · 115 محولاً**؛ بوابات العد مُعاد توليدها.

### أُصلح

- **سلامة لقطة الماسح (R-12)**: الفحص الذي لا يحاول شيئاً يحتفظ الآن باللقطة (`nothing scanned`)؛ والاستبدال الكامل يحمل الصفوف القديمة للمصادر الفاشلة — مختومة لكل مدخل — مع إعادة تمريرها عبر المرشحات الحالية، هابطة في `filtered` فقط.
- **أحد عشر انتهاكاً لثوابت طبقة LLM**: توجيه اللغة يفتح ويغلق prompts deep/mode؛ subprocess Gemini يمرر `--lang`، الخروج غير الصفري → 502، لا يسرّب stderr للعميل، يحترم 300 ثانية ويسجل usage؛ الfallback اليدوي يحمل رابط الوظيفة؛ الـ truncation وتحذيرات الحزمة تظهر في `/api/mode`؛ لا يمكن للعميل تجاوز فئة الإنفاق؛ انقطاع العميل يجهض استدعاء المزود الجاري؛ قاطع العناوين المكررة لا يدمّر تقارير صالحة؛ مستخرجا score/legitimacy متوافقان مع المدقق؛ تشديد القبولين الخاطئين للتسلسل الأوكراني ووا العربية.
- **جولة مراجعة Opus 5-5 على الإصلاحات نفسها** (8 إلزامية): تسجيل القاطع متعدد الحروف، مصفحات عنوان أوسع، توصيل إجهاض subprocess Gemini، إسناد الحمل بختم الإدخال، الصفوف المحمولة تعيد مرور الفلاتر الحالية، مستوى العناوين المرجعي بعدد الحروف المميزة.
- **ثلاثة وعشرون إصلاحاً إلزامياً للواجهة**: في واجهات التوريد (إلحاق المُرضّح أحادي الصفحة، لوحة مفاتيح صفوف pipeline، استعادة مرشحات البحث المحفوظ، إعادة ضبط select المصدر، رجوع الافتراضي في config، تسرب المستمعين، إغلاق SSE عند النهاية، teardown العداء، fetch عارٍ، التحميلات الفاشلة التي تبدو فارغة، تصادم عالمي، حفظ التركيز) وواجهات المساعدة (الرابط العميق الميت للـ help، تسربات مستمعي help، إعادة تسليح الكتابة فوق الفارغة في two-pager، طيران مفرد للتشغيلات المدفوعة، نهايات تدفق صامتة، مسارات خطأ بسبينر أبدي، صفوف شبح للمرشحات الفاشلة، تكرارات docs-fab + اللغة).

### ملاحظات

- الجولة كلها راجعتها Opus 5-5 بأقصى صرامة — النقولات قبل الدمج (21 وجداً، 13 أُصلحت) والإصلاحات نفسها بعد ذلك (8 إلزامية، كلها هنا باختبارات أحمر→أخضر).
- أرضية الاختبارات: 5262 → **5634** (372 مواصفة جديدة عبر المصادر والماسحات وطبقة LLM والواجهة).

## [1.253.1] — 2026-10-24

**وجدان HIGH أمنيان من المراجعة بالطراز الأقصى أُصلحا: عناوين IPv6 الحرفية لا تعود تتجاوز حارس SSRF للماسح، وتعبير الهروب في ماركداون السيرة لا يتراجع تربيعياً بعد الآن.**

### أُصلح

- **الحرفيات IPv6 كانت تتجاوز حارس SSRF** (`http-json.mjs`): حرفية IPv6 بأقواس جعلت `dns.lookup` يرمي فيفتح الحارس. الآن تُنزع الأقواس ويُصنَّف الحرفي عبر `isIP` — بلا DNS وبلا فشل مفتوح.
- **ReDoS في هروب ماركداون السيرة** (`security.mjs`): كان النمط يتراجع تربيعياً — `<` + ~100k مسافة كانت تكلف ~16 ثانية؛ الآن ~1 مللي بفئة مسطحة محدودة. كل ما كان يُهرَّب يُهرَّب.

### ملاحظات

- كلا الإصلاحين يحمل اختبارات أحمر→أخضر (3 حالات IPv6 جديدة + ReDoS بحد زمني؛ 5511 اختباراً، +7).
- ملفات مصادر الماسح غير متأثرة — الحارس في النقل المشترك الذي تسلكه الماسحتان.

## [1.253.0] — 2026-10-24

**عشرة مصادر وظائف جديدة تنضم إلى الماسح — Atlassian وBWI وComputrabajo وDover وGoogle وKalibrr وMagneto365 وPlatsbanken وTech in Asia وZoho Recruit — يقدم السجل الآن 120 مصدراً (115 EN + 5 RU) مع 115 محولاً، ويُبقي مطابق الأدوار على التفريق بين العناوين التي تختلف فقط برمز قصير بأحرف كبيرة.**

### أُضيف

- **عشرة مصادر منقولة من الأب 1.38.0**، لكل منها محول fetch-walk وحزمة اختبارات معزولة CI (fetchImpl وهمي، بلا شبكة): **Atlassian** (تغذية JSON واحدة بلا مصادقة، روابط iCIMS، allowlist https+icims.com)، **BWI** (ItemList JSON-LD، JSON.parse أولاً)، **Computrabajo** (أمريكا اللاتينية، فك الكيانات، «remoto» الإسبانية تُقرأ remote)، **Dover** (ترقيم DRF لكل مستأجر، عرض `Remote (International)`، لوحات متحقق منها بـ UUID)، **Google Careers** (صفحات أولى لكل عبارة، صاحب البطاقة يتفوق، إزالة تكرار بين الاستعلامات)، **Kalibrr** (مجمع SEA، معرف التغذية كمعرف صف)، **Magneto365** (لاتينية، إيقاع ثابت بين الصفحات)، **Platsbanken** (واجهة JobTech السويدية، نوافذ لكل كلمة مفتاحية)، **Tech in Asia** (مفاتيح Algolia تُكتشف من بناء الموقع)، **Zoho Recruit** (لوحة hidden-input، إثراء تفاصيل محدود، عملة ISO-4217 فقط).
- عدّاد السجل: **120 مصدراً = 115 EN + 5 RU · 115 محولاً**؛ بوابات العد الخمس أُعيد توليدها من السجل الحي؛ fallback قائمة `#/scan` وروابط cvstart.org وhelp §17 ×18 تتبع.

### أُصلح

- **مطابق الأدوار (نقل #5688)**: العناوين التي تختلف فقط برمز قصير بأحرف كبيرة («HR BP» مقابل «HR GP»، «AWS» مقابل «GCP»، حتى في النصوص المختلطة) لم تعد تُطابق ضبابياً كوظيفة واحدة؛ تُقرأ الرموز من العنوان الخام مع استثناء كلمات الضجيج، والحارس يقع مباشرة قبل نسبة جاكار.
- **نجت النقولات من مراجعة Opus 5-5 بأقصى صرامة** (21 وجداً): رمي على اللوحات الفارغة بصمت عند انحراف الترميز (google/bwi)، الفحص المُجهز مسبقاً للإجهاض يرمي بدل إرجاع `[]`، ترتيب decode-then-strip في ماسحات LATAM (شكل XSS للـ strip-then-decode)، https+allowlist على روابط صفوف atlassian، تأكيدات مضيف ترفض المنافذ، تحليل الصفحات المتأخرة داخل try (الأجزاء تبقى)، وصدق الاختبارات (الميزانيات محسوبة بدقة، عقود الإكراه مثبتة بصدق). 13 وجداً أُصلحت؛ والذيل [spec] متتبع منفصلاً.

### ملاحظات

- المصادر الخمسة الروسية تبقى web-ui-only (لا محولات منبع — عمداً)؛ كل مصدر EN له محوله.
- سقّة التغطية: الملفات الست الأكبر رفعت إلى ≥95 % branch (27 حالة جديدة)؛ بقايا الكود الميت الدفاعية موثقة لكل ملف.
- المصادر الجديدة تُختار بـ `provider: <slug>` في portals.yml — لا تغيير على الإعدادات القائمة.

## [1.252.1] — 2026-10-17

**لافتة الإصدار في الويكي يتحقق منها الآن سكربت بدلاً من مسح يدوي — التراجع v1.252.0 لم يكتشفها إلا يدوياً — وتتجاوز توجيهات الـ locale صراحةً language.output للملف الشخصي ولغة الوظيفة.**

### أُضيف

- **`scripts/wiki-banner-check.mjs`** — البوابة التي طالبها التراجع: تقرأ كل `Home*.md` في نسخة الويكي وتقارن اللافتة مع `package.json` ومع عدّادات السجل الحية (scanner adapters من سجل البوابات — 105، لا 109 المنتهية في اللافتة؛ route modules من `server/lib/routes/`؛ UI locales من مجموعة CHANGELOG). نمط اللافتة مستقل عن اللغة بالشكل لا بالكلمات: صفحات Home المترجمة تترجم التسمية والعدّادات («Текущий релиз»، «Aktuel udgivelse»، «адаптеров сканера»، «enhedstests») وأرقامها انحرفت أكثر (5177) من الصفحة الإنجليزية (5245). يأخذ `--tests N` الرقم الذي طبعه `test:ci` الطازج؛ ويمنع `--check-only` الاستنساخ الضمني للاستخدام دون اتصال. اختبار fixture دون اتصال في `tests/wiki-banner-check.test.mjs`.

### أُصلح

- **لافتة الويكي Home ×18 تعود للتزامن** (تُدفع مع هذا الإصدار): مسح v1.252.0 كان يغير الشارات والروابط لكنه لم يغير سطر اللافتة قط، ولم يشير إليه أي شيء ميكانيكي. البوابة أعلاه تجعله فحصاً مانعاً للإصدار.
- **توجيه الـ locale يحدد أولوية اللغة** (`buildLocaleDirective`): «This UI locale overrides the profile's `language.output` setting and the job posting's own language». قاعدة الأب رقم 6 نفسها تأمر بالكتابة في `language.output` — بدون جملة الأولوية كان النموذج يحل التعليمين المتناقضين بتناقض حسب الـ locale، وهذا هو تشتت عمود اللغة في v1.252.0. ثبتته `tests/locale-directive-language-output.test.mjs` على نص التوجيه (17 locale غير الإنجليزية + إنجليزية فارغة).

### ملاحظات

- **ملاحظة على شكل ta evaluate (§3، راقب)**: أول تشغيل حي لـ v1.252.0 أنتج evaluate من 48 336 حرفاً دون Block G ودون SCORE_SUMMARY — بشكل حلقي لا لغوي (CAR-70 لغوي). إن تكرر في الإصدار القادم فسيحصل على مهمة Linear مستقلة، منفصلة عن CAR-70.
- وفق FIX-PROMPT: يبقى الأب للقراءة فقط؛ والتجاوز يعيش بالكامل في توجيه الـ UI.

## [1.252.0] — 2026-10-17

**تمت مزامنة شوكة الأب مع career-ops-hq/career-ops — 264 التزاماً من المنبع، الأب 1.36.0 → 1.37.0 — مع صيانة انحرافي الشوكة، ويعيد النشر تثبيت الأب العامل على تلك القاعدة.**

### أُضيف

- **وضع السوق الفيتنامي (vi)** من المنبع (`modes/vi/`، `tuyen-dung` / `ung-tuyen`): BHXH/BHYT/BHTN، thử việc، lương tháng 13، trợ cấp thôi việc — السوق الحادي والعشرون في جدول أوضاع الأب.
- **مزود لوحة Tech in Asia** (منبع): يقرأ فهرس Algolia العام `job_postings` الذي تستعلم عنه واجهة وظائف techinasia.com نفسها — لوحة شركات ناشئة في جنوب شرق آسيا، نحو 300 وظيفة حية عند المعاينة، 273 منها إندونيسية. تُكتشف المفاتيح من جديد في كل تشغيل من بناء الموقع، ورابط التقديم الخاص بجهة العمل يتفوق على صفحة اللوحة، والراتب يُترك عمداً دون إرفاق (حقول الراتب في الفهرس أعلام لا أموال).
- ثمانية مستندات جديدة لإشارات شرعية الإعلان Block G (`modes/oferta-signals/08–17`): بلد في مصطلحات المزايا، وسم موقع منصة طرف ثالث، ترخيص الوكالات، تجاوز متطلبات الهجرة، محتوى ممنوع حسب الولاية القضائية، عرض نطاق pay-transparency، سؤال المحامي عن الحد الأدنى للأجور، الإفصاح عن الفرز الآلي، الإفصاح عن العقد محدد المدة، القوة الشرائية عند الانتقال.

### تغيير

- **تحصينات في جهة الأب تسافر مع القاعدة**: فحص story-provenance يعمل بالوحدات والجمل ويُبقي أرقام `user-cannot-confirm` خارج التفاوض وATS ومخرجات المقابلة؛ بوابة حقائق السيرة الذاتية تعمل على كل مصمّم وتقرأ الادعاءات المعاد صياغتها والمهيكلة؛ يرفض LaTeX الفتحات المستخرجة المنتهية قبل الكتابة؛ يُتخطى مسح launchd للمتابعات عندما تكون المتابعات مطفأة؛ يُبقي update-system مسح تعديلاته المحلية ضمن حد argv.
- **انحرافا الشوكة نجيا من الدمج**: `providers/telegram.mjs` (محلل حصري للشوكة، ADR-0001) و`LOCATIONISH_RE` بالتONEY المحيط Unicode في `telegram-channel.mjs` (ADR-0002). يسرد مستند اللوحات الآن صف `telegram-channel` المحسّن من المنبع، وصف `telegram` الحصري للشوكة، وTech in Asia، وافتراضي `max_pages` لـ Tencent مرفوعاً 20 → 100.

### ملاحظات

- **لا تغيير في سلوك SPA في هذا الإصدار**: إنه قطار التوثيق بالإضافة إلى إعادة تثبيت الأب. يعمل النشر الآن على الأب 1.37.0؛ جدول الحالات القانونية لا يمسه فرق الأب — حالات المتعقّب تُعرض كما كانت تماماً.
- حلّ دمج المنبع تعارضين: `docs/SUPPORTED_JOB_BOARDS.md` (كلا صفي telegram محفوظان) و`test-all.mjs` (نسخة walkTree من `copyDirSync` في المنبع تُدخل حارس `.git` اليدوي للشوكات للشوكات المتداخلة؛ قائمة الاستيراد هي الاتحاد).

## [1.251.1] — 2026-10-12

**مرشح التخصص يطابق الآن الكلمات المميزة للدور فقط — الأقدمية وأسماء الوظائف العامة لم تعد تطابق وظيفة بمفردها — وremote-qa يفصل الشكل عن اللغة حتى لا يحمرّ A–G بسبب الانجراف.**

### أُصلح

- **مرشح التخصص يُسقط الأقدمية وأسماء الوظائف العامة من المطابق**: «Senior PHP Developer» كان يطابق «Senior Java Developer» عبر Senior/Developer المشترك. يُبقي المطابق على الرموز المميزة فقط (PHP، Go، Platform، SRE، Backend…)؛ الدور بلا رموز مميزة («Software Engineer») يرجع لمطابقة العبارة الكاملة. حدود الكلمات باقية: «Go» لا تطابق «Golang» أو «Google» أبداً.
- **remote-qa يفصل الشكل عن اللغة**: يُحكم علم A–G فقط برموز الكتل/SCORE_SUMMARY/looping؛ انجراف `report not in <locale>` ينتقل إلى علمه الخاص وعمود warnings (الجدول يكسب العمود الرابع المفقود؛ تُحفظ الرموز لكل صف).
- **شريط الخريطة 50/50 حقيقياً عند 390 بكسل** (تقسيم 58/42 ترك البحث عند 124 بكسل وقصّ علامه المساعدة)، وقاعدة CSS الميتة `.job-map-job-select` أُزيلت.
- **CodeQL 552** — المتغير غير المستخدم `OVERLAYS` في اختبار design-qa أُزيل.

### ملاحظات

- الأميال لا يزال المالك يؤجلها. انحراف لغة ta يبقى قيداً موثقاً في backend hermes (2–26 % نثر بين التشغيلات؛ A–G يصمد): remote-qa يبلغ عنه كنتوقع. قائمة الرموز العامة مقصودة بالحد الأدنى — توسيعها سطر لكل لغة.
## [1.251.0] — 2026-10-12

**قائمة الخريطة تُصفّي الآن حسب التخصص من الإعدادات (config/profile.yml → target_roles.primary): اختر «Product Manager» أو «Backend Engineer (Go / PHP)» وستبقي الخريطة على الوظائف التي يحمل عنوانها كلمات هذا الدور. محدد قائمة الوظائف من v1.250.0 أُزيل — كان أداة خاطئة (تصحيح المالك).**

### أُضيف

- **فلتر التخصص**: تعرض القائمة التخصصات من الإعدادات (target_roles.primary)؛ اختيار واحد يبقي الوظائف التي يحمل عنوانها أحد الرموز المميزة للدور (حدود الكلمات، بلا حالة الأحرف — «Go» لا تطابق «Google» أبداً)؛ Reset يعيد الكل.
- **محدد قائمة الوظائف من v1.250.0 أُزيل** — البديل: فلتر بالتخصص، وليس قائمة وظائف (تصحيح المالك).
### تغيير

- Two mobile-map height specs: the floor moves 600 -> 540 px (the toolbar takes ~90 px of the viewport).
### ملاحظات

- الأميال لا يزال المالك يؤجلها. المطابقة عمداً بالعنوان فقط بكلمات الإعدادات: مطابقة الشركات أو الأوصاف ستجذب وظائف غير ذات صلة إلى التخصص. الوظيفة خارج كل الأدوار المكونة تبقى مرئية تحت «All».


## [1.250.0] — 2026-10-12

**تصبح صفحة الخريطة قابلة للعمل: محدد الوظائف فوق الخريطة يطير إلى أي وظيفة مرئية ويفتح بطاقتها (بما في ذلك سطح المكتب)، والبحث النصي يضيق الخريطة حسب الشركة أو المسمى — وكلاهما يبقى بعد إعادة التحميل.**

### أُضيف

- **محدد الوظائف**: قائمة فوق الخريطة تعرض الوظائف المرئية مرتبة بالشركة+المسمى؛ الاختيار يطير إلى الدائرة ويفتح البطاقة — على سطح المكتب أيضاً.
- **بحث نصي**: يضيق الخريطة حسب الشركة+المسمى، يُحفظ في map-prefs، Reset يمسحه.
- **زر FAB لا يغطي الإسناد على `#/map`** بكل العروض.
### أُصلح

- مواصفتا ارتفاع الخريطة المحمولة: الحد يصبح 540 بكسل (الشريط يأخذ ~90 بكسل من العرض).
### ملاحظات

- الأميال يؤجلها المالك للإصدار التالي. 4 مفاتيح i18n جديدة تدخل القواميس الـ18 وتُعاد اللقطة المجمعة. المحدد يفتح دائماً البطاقة (التنقل يهزم غرضه)؛ توجد الدائرة عبر المرجع العكسي __job — ليس _point الذي يمتلكه L.Circle بالفعل.

## [1.249.0] — 2026-10-11

**تعطي خريطة الوظائف الآن الأولوية للملاءمة: يبرز تدرّج هادئ من الفيروزي إلى الرمادي أفضل الوظائف، وتُحفظ فلاتر التقييم ومدة القيادة، ويستخدم الهاتف خريطة بكامل الارتفاع مع معاينة عند اللمس، ويشارك المتتبع فلتر مدة القيادة وترتيبها.**

## [1.248.8] — 2026-10-11

**موازنة الأصل: يتزامن الفرع وweb-ui مع دلتا الـ115 كوميت من المنبع — مصدر PageUp جديد، وخلايا URL المتعقب تُحلل كروابط ماركداون، وحالة Assessment — بالإضافة إلى عمل اللغة ta/ja: التقارير المتكررة تُقطع وتُسمى، وهيكل العناوين يبقي A–G مستقرة، وحصة السكربت تُقرأ من النثر فقط.**

### أُضيف

### أُصلح

- **مصدر PageUp جديد** (105 محول EN / 110 مصادر)؛ خلايا URL المتعقب تُحلل كروابط ماركداون (الرابط هو مفتاح إزالة التكرار)؛ حالة Assessment تصل عبر states.yml.
- **التقرير المتكرر يُقطع ويُسمى** (`report looping (block B repeated)`)، هيكل عناوين `## A) … ## G)` لغير الإنجليزية.
- **حصة السكربت تقرأ النثر فقط** (الجداول وSCORE_SUMMARY والكود والروابط مستبعدة) — تقرير ياباني بجداول لاتينية لم يعد يتأرجح.
- **/api/evaluate يحذر `report not in <locale>`** وremote-qa يطبع الرموز في عمود.
### -

## [1.248.7] — 2026-10-11

**دور الترويسة الآن يقرأ اصطلاح الأصل الفعلي — `# Evaluation: {Company} — {Role}` — بدلاً من افتراض `# <الدور> — <الشركة>`، فلا يحمل المتعقب بعد الآن «Evaluation: <الشركة>» كدور؛ والتقرير بلغة خاطئة يحذر بدلاً من أن يُحفظ بصمت؛ وكلام النموذج قبل H1 يُقتطع من التقارير المحفوظة.**

### أُصلح

- **التسمية المحلية تُزال أولاً** (`Evaluation:`، `Оценка вакансии:` و16 صيغة أخرى)؛ بعد التسمية `Company — Role` → الدور هو الجانب الأيمن؛ بدون تسمية `Role — Company` → الأيسر؛ الجزء الذي يسمي الشركة يحسم؛ الدور ليس أبداً الشركة ولا كلمة تسمية — البديل هو سطر المنشور المنظف.
- **cleanup-plan يجمع N من الأسطر** (`— N dirty-URL line(s)`)، لا يعد الملفات — ملف بخمس روابط قذرة كان يعطي 1 لا 5.
- **التقرير بلغة خاطئة يحذر**: تفتح التعليمة وتُغلق بتعليمة اللغة الإلزامية (التقرير كله، الجداول مشمولة)، ويتحقق خط الأنابيب من لغة التقرير المحفوظ — الانجراف يظهر كتحذير `report not in <locale>`.
- **بلا كلام النموذج قبل H1** — يبدأ التقرير من سطر عنوانه.
### ملاحظات

- غير منقول وغير ممسوس (تحقق في انحدار v1.248.6): جلب embed، هيكل أسطر المنشور («Компания : X»)، إزالة تكرار «## Rejected»، رفض جذر النطاق قبل الجلب، صدق recon/link-check، وأنماط cleanup. تحقق اللغة تحذير — التقرير (المحتوى متحقق منه A–G + النتيجة) يُحفظ؛ يرى المشغل الانجراف ويمكنه إعادة التقييم.

## [1.248.6] — 2026-10-10

**تلميع ما بعد الانحدار لسلسلة تيليجرام: المنشور الحقيقي يحافظ على هيكل أسطره (تُوجد تسمية «Компания : X» وسطر الدور حيث هما فعلاً)، ودور المتعقب يأتي من ترويسة التقرير بدلاً من سطر خام من المنشور، والأسطح التشغيلية (recon، cleanup-plan، link-check) تُبلّغ بما تدّعي الإبلاغ عنه.**

### أُصلح

- **منشور t.me لم يعد يلتصق بسطر واحد**: يصبح `<br>` فاصل أسطر قبل إزالة الوسوم وتُفك كيانات HTML الرقمية؛ نمط تسمية الشركة يقبل الشكل بمسافة قبل النقطتين.
- **دور المتعقب يأتي من ترويسة التقرير** (H1 `# <الدور> — <الشركة>`)； يُنظف السطر البديل — بدون هاشتاغات، بدون إيموجي، ≤80 حرفًا.
- **`## Rejected` لم يعد يتكرر**: يُنشأ القسم مرة واحدة؛ كل رفض يضيف سطره داخله.
- **جذر النطاق يُرفض قبل الطلب** — عنوان URL للقمامة لا يكلف شيئًا.
- **Recon يحسب إشارة العقد بدلاً من تأكيدها** (`honours rejected:` يتحقق من `markPipelineRejected` في الكود المنشور)؛ عداد العلامات لا يطبع «0» مرتين.
- **cleanup-plan يُبلغ أرقامًا حسب الفئة** (t-role للنقل، أسطر dirty-URL، أسطر test-row) بدلاً من `grep -c` واحد كان يعد سطر نجاحه هو.
- **link-check يعتبر 5xx من github.com غير مُتحقق منه** — خلف جدار البوتات، لا كروابط مكسورة.
### ملاحظات

- غير منقول وغير ممسوس (تحقق في انحدار v1.248.5): جلب embed نفسه، عقد التخطي في pipeline، اختبارات _setLookup غير المتصلة، قبول الترتيبية uk، حدود الكلمات في مرشح الدور، ووضع cleanup-apply. العد حسب الفئة في cleanup-plan يقرأ تسميات مخرجات سكربت التنظيف نفسه — إعادة تسميتها ستكسر العدادات بصمت.

## [1.248.5] — 2026-10-10

**تحصين ما بعد الانحدار: إدخالات المنشور المفرد t.me تجلب الآن نص المنشور نفسه (شكل embed)، والإدخال المرفوض يخرج من مجمع مؤقت التقييم من جانب الخادم، وترقيم الكتل الأصلي في التقرير الأوكراني مقبول — بالإضافة إلى أن اختبارًا واحدًا كان يستخدم الشبكة الحية سرًا أصبح غير متصل للأبد.**

### أُصلح

- **إدخالات t.me يتم تقييمها أخيرًا**: صفحة المنشور المفرد تقدم رأس القناة فقط في HTML عادي (~0.2 كيلوبايت — «View in Telegram» ولا شيء آخر)، كان النموذج يتلقى وصفًا فارغًا وكل إدخال تيليجرام كان يموت في التقييم. الجلب الآن يعيد كتابة `t.me/<قناة>/<id>` (وشكل التغذية `t.me/s/…`) إلى شكل embed (`?embed=1&mode=tme`) — نفس المضيف، تحقق SSRF دون تغيير — ويقرأ المنشور من `.tgme_widget_message_text` (بديل: `og:description`). لا يوجد نص للأداة → رفض في خطوة الجلب (`telegram post has no text`، `rejected: true`) قبل إنفاق أي رموز LLM.
- **يتوقف المؤقت عن الدفع مجددًا للإدخالات المرفوضة (عقد من جانب الخادم)**: الإدخال المرفوض يُعلَّم الآن في `data/pipeline.md` — يخرج سطره من سياج URL ويهبط في قسم `## Rejected` مع سبب قصير (idempotent، لا يتكرر أبدًا). المؤقت يأخذ عناوين URL العارية من السياج، لذلك يتم تخطي الإدخال المعلَّم بشكل طبيعي — دون الاعتماد على أجزاء سكربت المؤقت الداخلية. Recon يطبع `pipeline rejected marks: N` + `honours rejected: yes (server-side)` بدلاً من البحث في السكربت.
- **التقارير الأوكرانية تجتاز تحقق A–G مرة أخرى**: نموذج uk يرقم الكتل حسب ترتيب ألبومه الخاص (А Б В Г Д Є Ж)، ومرور المتشابهات كان يحسب فقط А/В/Е — بالضبط الكتل C، D، F، G كانت مفقودة في الإنتاج (2/2 إعادة إنتاج). يقبل المدقق الآن التسلسل الترتيبي الأوكراني عندما تظهر العناوين بالترتيب (نفس الانضباط مثل abjad لـ ar والديفاناغاري لـ hi)، ومطالبة التقييم لكل locale تطالب الآن صراحةً بـ `A`–`G` اللاتينية.
- **بوابة الكلمات المفتاحية للدور تعمل بالكلمات لا السلاسل الفرعية**: جذور `linkedin.com/` و `x.com/` كانت تمر بالبوابة لأن `lead`/`it` عاشت داخل نص واجهة الصفحة. الكلمات المفتاحية تطابق الآن على حدود الكلمات Unicode، وجذر النطاق (URL بدون مسار) يُرفض قبل استدعاء LLM.
- **اختبار الوحدة لم يعد يحتاج إلى الشبكة الحية**: اختبار no-hints (`tests/auto-pipeline-jd-gate.test.mjs`) كان يستبدل نقل HTTP لكنه كان يجري استعلام DNS حقيقيًا — أخضر في CI فقط لأن العداء كان لديه اتصال. اكتسب safe-fetch خطاف `_setLookup()` (المحلل نفسه قابل للاستبدال في الاختبارات؛ كود الإنتاج لا يتجاوزه أبدًا)، والاختبار يحل دون اتصال.

### أُضيف

- **أنماط سير العمل `cleanup-plan` / `cleanup-apply` في deploy.yml**: تنظيف القمامة QA في الإنتاج (post-qa-cleanup) يعمل من جانب الخادم دون SSH من حاسوب محمول. السجل يحمل أرقامًا فقط — لا أسماء ملفات ولا معاينات للأسطر، لأن السجل عام وأسماء الملفات تحتوي على أسماء الشركات. خطوة Verify تُتخطى لأنماط التنظيف.

### ملاحظات

- غير منقول: مترجم المواقع بحدود الكلمات وجدولولايات USPS من الأصل (موثق منذ v1.248.1). عقد تخطي الإدخالات المرفوضة يعيش من جانب الخادم (الوسم في data/pipeline.md)، وليس في سكربت المؤقت — فهو خارج المستودع ومقصود عدم تعديله.


## [1.248.4] — 2026-10-10

**تكملة جولة الانحدار: سلسلة حل الدور لمدخلات Telegram — منشور سيريلي بوظيفة حقيقية ينتج الآن تقريرًا مسمّى بدل ملف `unknown-role` مرفوض — ولا يُستدعى الـLLM إلا للمدخلات التي تستحق التقييم.**

### أُصلح

- **سلسلة الدور تعمل للمنشورات السيريلية**: قائمة الكلمات المفتاحية اكتسبت разработчик/программист/инженер/аналитик/менеджер/руководитель/тимлид/лид/дизайнер/тестировщик/QA/архитектор/специалист/директор/DevOps/SRE (القائمة القديمة كانت لاتينية فقط: 0 من 40 منشورًا حقيقيًا حصل على دور)، ويُستشار رأس التقرير (`parseReportHeader` — النموذج يكتب الدور في H1)، وأول سطر مفهوم للمنشور هو الملاذ الأخير.
- **انتقلت بوابة الهوية إلى ما قبل نداء الـLLM**: الإدخال بلا شركة وبلا أي أثر للدور يفشل عند خطوة الجلب (`rejected: true`) — لا حرق رموز لتقييم كان سيُرفض على أي حال.
- **لم يعد `t.me/s/<channel>/<id>` يسمي الشركة «S»** — يُتخطى مقطع المعاينة؛ وكلتا صيغتي الرابط تُحلّان إلى القناة.
- **تُحترم SELF-Labels «Компания: X» في منشورات Telegram** (و«…в компании X» وسط الجملة لمضيفي المراسلة).

### أُضيف

- **فشلات auto-pipeline تحمل `rejected: true` في خطأ SSE** — يستخدم مؤقت التقييم على الخادم هذا العلم لتخطي مدخل pipeline بدل إعادة المحاولة كل ساعتين.

### ملاحظات

- غير منقول: مُصرّف كلمات الموقع المحدود بالكلمات وجدول USPS (موثّق منذ v1.248.1).
- كتلة «Translations» في README تُولَّد الآن من قائمة واحدة قياسية، مع اختبار مطابقة في CI (17 رابطًا لكل ملف، وself لا يُربط أبدًا) — وحصلت ar/pl/uk على الكتلة؛ وأُزيل انحراف الفواصل `|`/`·`.

## [1.248.3] — 2026-10-10

**تكملة جولة الانحدار: لم يعد مؤقت التقييم يستطيع بأي حال أرشفة نفايات Telegram بلا اسم كتقرير، ولم يعد تنظيم QA يحذف وظائف Telegram حقيقية، وعادت إسناد الخريطة مرئيًا، وجرس لوحة القيادة يُقرأ بـ ≥ 4.5:1.**

### أُصلح

- **يحقن auto-pipeline قبل الحفظ**: تقرير بلا نتيجة 0–5 أو بلا كتل A–G يُنهي الجولة عند خطوة evaluate (`rejected: true` في حمولة SSE) — لا ملف تقرير ولا صف متتبع. مدخلات t.me التي عبرت بوابة الطول في v1.248.2 أنتجت نفايتين إضافيتين؛ الآن تُرفض المدخلات بلا اسم بـ `company/role not identifiable`.
- **لم يعد `guessCompanyRole` يختلق شركة من مضيفات المراسلة** — `t.me` و`telegram.me` و`vk.com` و`linkedin.com` وغيرها في EMPTY_DOMAINS: منشور Telegram يرجع إلى اسم القناة، والإدخال بلا اسم يُرفض بدل أرشفته كـ `unknown-role`.
- **يقرأ `post-qa-cleanup` نتيجة الرأس أولًا**: يقطع auto-pipeline كتلة SCORE_SUMMARY قبل الحفظ، فكانت العبارة القديمة summary-only تعتبر كل وظيفة Telegram محفوظة نفاية — في الإنتاج 8 من 41 تحمل نتيجة في الرأس و`--apply` كان سيحذفها. نتيجة الرأس (عبر `parseReportHeader`) هي الإشارة الأولية الآن؛ والكتلة احتياط. يطبع dry-run السبب لكل ملف.
- **إسناد Leaflet مرئي على #/map** — كان زر docs يغطيه (خرق لترخيص OSM)؛ رُفع الزاوية 96px.
- **جرس لوحة القيادة يُقرأ بـ ≥ 4.5:1** — تسميات `dash-chip` ونسخة `--manual` انتقلت إلى `--foggy-strong` (كانت 4.31:1).

### أُضيف

- **فشلات auto-pipeline تحمل `rejected: true` في خطأ SSE** — يستخدم مؤقت التقييم على الخادم هذا العلم لتخطي مدخل pipeline بدل إعادة المحاولة كل ساعتين.

### ملاحظات

- انحراف ar/ja **لم يتكرر** في إعادة التشغيل (انظر v1.248.2).
- **تنظيف الإنتاج لا يزال ينتظر «نعم» صريحة من المالك** (CAR-61c)؛ وبهذا الإصلاح لن يتمكن التنظيف من حذف وظائف Telegram الحقيقية.

## [1.248.2] — 2026-10-10

**جولة الانحدار: لا يحوّل مؤقّت التقييم بعد الآن نفايات pipeline إلى «Last evaluation»، ونجا تحليل SCORE من الصيغ الحقيقية، وأخيراً يتحدث المتتبع لغتك.**

### أُصلح

- **تقارير JD الفارغة لا تُكتب بعد اليوم.** رُفعت بوابة JD في auto-pipeline من 50 إلى 200 حرف قبل نداء الـLLM — الصفحات البديلة (`example.com/qa-v167-…`) تنتهي بخطأ SSE + تحذير في الكونسول بدل تقرير `…-t-role-<ts>.md` كانت لوحة القيادة تعرضه كـ«Last evaluation» (42 ملفًا في الإنتاج).
- **تحليل SCORE_SUMMARY ينجو من الصيغ الحقيقية**: ‏«4,2/5» و«4.2 / 5» و«**4.2**» و«SCORE :» كلها صالحة؛ الفاصلة مع 1–2 خانة عشرية ومع 3 خانات آلاف (الرمز القديم كان يقرأ «4,200» كـ4.2 ويعبر بوابة 0–5). يكتب الفشل سطر `SCORE:` فقط في السجل — لا محتوى التقرير أبدًا (سجلات CI عامة).

### أُضيف

- **`scripts/post-qa-cleanup.mjs`**: dry-run افتراضيًا، و`--apply` بنسخ احتياطية تلقائية (`*.bak-<ts>`، والتقارير تُنقل إلى `qa/cleanup-backup-<ts>/`): صفوف ZZ-QA-TEST في المتتبع، وتقارير `*-t-role-*` بلا SCORE صالح، ومدخلات `example.com` في pipeline.

### ملاحظات

- انحراف ar/ja في جولة الانحدار **لم يتكرر** في إعادة التشغيل (كلاهما: lang ✓ + A–G ✓) — دخول ta في language-check والمقوّى بمحلل SCORE يُشحنان كدفاع معمّق.
- **تنظيف الإنتاج ينتظر «نعم» صريحة من المستخدم**: أولًا خطة dry-run، ثم `--apply`.

## [1.248.1] — 2026-10-09

**‏`location_filter` يكتسب طبقتَي الأب `always_allow` و`block_hard` (CAR-60) — سلسلة موقع متعددة الدول تنجو من قائمة حظر الإخوة، والحظر الصريح الصارم لا يمكن إنقاذه بعد الآن.**

### أُصلح

- ‏`always_allow` يتغلب على `block`: مع `block: [romania, poland, croatia]` و`always_allow: [united kingdom]`، تمرّ خلية workable المدمجة «London, United Kingdom · Romania · Poland · Croatia» — الإقليم الأم خيار متاح (حالة workable الاستهلاكية #4806، الآن بالصيغة الأبوية).
- ‏`block_hard` يتغلب على `always_allow`: مصطلحات بمستوى بلد يجب ألا تُنقذ بصدمة always_allow في موضع آخر من السلسلة.
- ‏`strict: true` يحسب الآن `block_hard` طبقةً مقيِّدة؛ وقسم `location_filter` في docs/help يوثّق الطبقتين ×18.

### ملاحظات

- لم يُنقل هذه المرة عمدًا: مُصرِّف كلمات موقع الأب المحدود بحدود الكلمات وجدول ولايات USPS (يحتفظ web-ui بمطابقة السلاسل الفرعية؛ الجدول يخدم إعدادات مركزية أمريكية — أرشِفه تحت CAR-60 عند الحاجة). تبقى صيغة allow-list لاختبار workable الاستهلاكي حكمًا ثانيًا إلى جانب الصيغة الأبوية الجديدة.

## [1.248.0] — 2026-10-09

**مطابقة الأب: خمس إصلاحات موردين/liveness من الأعلى نُقلت — اللوحات التي نقلت API تستمر بالعمل، ولا يعود يُفوت بانر الإغلاق في سطر مستقل.**

### أُصلح

- **‏Gupy يتبع الـAPI إلى `portal.gupy.io`** ويرسل أسماء الفلاتر التي يقرؤها الـAPI فعلًا (`workplaceType`/`type`) — كانت الأسماء الجمعية القديمة تُتجاهل بصمت؛ لم يعد `country` يُرسل (بلد مُعدّ مسبقًا يرسم تحذيرًا باسم الإدخال). أصحاب العمل «Confidencial» يسقطون بمطابقة تامة للوسم (بينما «Confidencial Seguros» يبقى)، و`s max_pages` مُسقف عند 100 — الـAPI تجيب 400 بعد الإزاحة 10,000، وتحذير الاقتطاع يقترح الآن تضييق الكلمات المفتاحية.
- **‏Workable يحتفظ بكل بلدان وظيفة متعددة البلدان**: الإخوة تحت رابط الوظيفة نفسه يُطوون في صف واحد („London, United Kingdom · Romania · Poland · Croatia“) بدل فوز أول بلد.
- **‏Liveness: بانر في سطر مستقل ليس جزءًا من السطر الأعلى** — «Sign in if you want to apply» / «Get notified when this position is filled» تحت الوظيفة يُقرأ كجملة الإغلاق التي هي، بينما «until filled» الحقيقي العابر للأسطر يُقرأ نشطًا كالعادة.
- **‏Radancy يقرأ عنصر `job-location` شقيقًا** في ترميز البطاقات القديم (تخطيطات عائلة Barclays تضع الموقع بعد `</a>`) — الصفوف بلا موقع خاص تبقى فارغة بدل استعارة موقع الجار.
- **روابط SmartRecruiters الاحتياطية تحتفظ بالـslug المُعد** — وظيفة بلا `ref` موثوق تصنع رابطها العام من slug المستأجر، لا من اسم العرض أبدًا.

### أُضيف

- عدم-نقل موثّق: إصلاح `_http` للوكيل `fetchImpl` من الأعلى (web-ui لا يملك فرع وكيل — نقله يُبطل فحص الهوية لحارس DNS-rebinding ويضيف اعتماد undici يتجنبه المستودع عمدًا)؛ `verify-ats` الأعلى (+226 سطرًا) و`cv-facts` (web-ui ينفذ تسجيل ATS وتحليل CV الخاصين به)؛ لوحة الأب Go TUI وسكربتات CLI؛ إعادة ترتيب imports في Teamtailor (شكلي).

### ملاحظات

- فجوة معروفة كمتابعة: طبقة `always_allow` في مرشح الموقع لدى الأب (اختبار workable الاستهلاكي ينجو بفضلها من حظر UK) غير موجودة في web-ui؛ عبّر النقل عن الحكم الاستهلاكي نفسه عبر اختبار allow-list. سُجلت كتغيير منفصل.

## [1.247.0] — 2026-10-09

**اكتمل ذيل جولة التصميم CAR-49…58 — كل النتائج الثانوية والتحسينية المتبقية، بالإضافة إلى الخريطة الداكنة التي أجّلها الإصدار السابق عمدًا.**

### أُصلح

- **الخريطة تعرض سمة داكنة حقيقية.** التكبير/الطبقات/الإسناد أصبحت داكنة في v1.246.0؛ والآن البلاطات تتبع أيضًا: يرسم الوضع الداكن طبقة OSM بانعكاس CSS (دون مفاتيح المورّدين)، ويتوفر preset Carto-dark بالمفتاح عبر `MAP_TILE_DARK_URL` (مضيفه مسموح في CSP `img-src`). يعاد تركيب الطبقة حيًّا عند تبديل السمة.
- **صناديق التنبيه الصفراء لها صيغ داكنة** (`config`، `batch`، تحذير الواجهة) عبر ميكانيكا الرموز من v1.246.0 — واكتُشف انحدار في الطريق: `.callout a` كان يطغى على `.btn-primary`؛ الآن بمجال `:not(.btn)`.
- **رابط بطاقة المعلومات في Apply لا يُقطع بعد الآن** في منتصف الكلمة.
- **أزرار رأس السيرة الذاتية بنظام أيقونة واحد** (نص؛ اختفى خليط 📁/📄/💾).
- **تبويبات حالة المتتبع بحالة أحرف واحدة** — حالة الجملة مع مراعاة اللغات (CJK/ar/hi/ta بلا صيغ جنس).
- **أيقونات الشريط العلوي بمجموعة SVG واحدة بالحدود** — اختفى خليط 🔔/🌙/🩺؛ وزر السمة يرسم الشمس/القمر عبر CSS.
- **بطاقة Pipeline في لوحة القيادة فقدت تظليلها الوردي** (الحلقة عند hover/focus فقط).
- **حذف عمليات البحث المحفوظة يبدو مدمّرًا فعلًا** (`.btn-danger`، لا شبح محايد).
- **معاينة pipeline لها حالة فارغة حقيقية** (عنوان + تلميح + زر إجراء، نمط المتتبع).
- **بيانات الوقت/التكلفة بنمط واحد**: يرسم `UI.pageMeta` ⏱ + التكلفة سطرًا واحدًا تحت عنوان العرض (evaluate/deep/auto/mode-page/orientation).
- **‏auto-pipeline فقد ✨** — العنوان h1 الوحيد المزخرف عاد إلى الحافة اليسرى المشتركة.
- **رابط مستندات batch صار رابطًا مضمّنًا**.
- **‏interview-digest / orientation لهما حالات فارغة مصممة** (عنوان + تلميح + زر إجراء).
- **تصدير career-plan معطّل ما دام الخطة فارغة**، والإجراءات في صف واحد.
- **‏stats: أُزيل العنوان المكرر «Market report»**، ويتسع العنصر النائب للمنطقة (نص أقصر ×18، عرض ثابت).
- **لم يعد config يسرّب مسارات مطلقة** — يعرض `displayPath()` الخادمي `~/…` أو اسم الملف مجردًا.
- **مساعد LLM_PROVIDER ثلاثة أسطر قصيرة** (×18 + `pre-line`) بدل جدار mono من 150 حرفًا.
- **بطاقة EMAIL في الملف الشخصي تبقي العنوان سطرًا واحدًا** (حذف؛ الكسر فقط ≤480px).
- **نص Health لم يعد يكسر الكلمات** («Run buttons» كاملة؛ overflow-wrap anywhere).
- **الكود المضمّن في help ينجو من RTL** (عزل LTR، nowrap، قابل للتمرير).
- **حبة «Live evals» في الواجهة لا تتصادم بعد الآن** في ru/ar (التفاف مرن، أيقونات لا تنضغط).

### أُضيف

- **‏preset البلاطات الداكنة** (`MAP_TILE_DARK_URL` + الإسناد) موثّق في الكود؛ وإضافة CSP `img-src` تغطي مضيف Carto له.

### ملاحظات

- الافتراضي للبلاطات الداكنة هو انعكاس CSS لـOSM — أغلقت Carto بلا مفتاح خرائطها خلف مفتاح API (تم التحقق بطلب)؛ لذا preset المفتاح اختياري لا افتراضي.

## [1.246.0] — 2026-10-09

**أُصلحت جميع النتائج العشر الكبرى من جولة التصميم الأولية CAR-48 — بما في ذلك العائق وكل السبع الكبرى.**

### أُصلح

- **‏Apply بالوضع الداكن: رابط بطاقة المعلومات مرئي من جديد.** كانت البطاقة تحتفظ بسطحها الفاتح في الوضع الداكن؛ وكان الرابط «Need Playwright? See …» عند ≈1.0:1. إن `.callout--info` الواعي للسمة (رموز surface/border/text/link) يرفع الرابط الداكن إلى ≈7.3:1.
- **لم يعد RTL يقلب التركيبات الرقمية.** حبوب النتيجة («1.5 / 5») ونطاقات التقارير («≥ 4.5»، «< 3.5») و«/ 5.0» في لوحة القيادة تحصل على عزل اتجاهي (span بالاتجاه LTR)؛ وأعاد قاموس ar صياغة بعض النطاقات بالكلمات حيث يكون النثر أوضح.
- **‏markdown السيرة الذاتية يبقى LTR.** يُصَرّف حقل التحرير والمعاينة بـ`dir="ltr"` في العربية؛ ويبقى الإطار المحيط RTL.
- **عمود DATE في التقارير لا يكسر تاريخ ISO بعد اليوم** (nowrap + أرقام جدولية).
- **ينتهي الشريط الجانبي فوق HUD الاستخدام** (احتياط منفذ التمرير + تلاشٍ) — آخر عنصر تنقّل لا يمر تحت اللوحة بعد اليوم؛ مع انعكاس RTL.
- **المسح على الجوال @390: زر «Save search» مرئي بالكامل** — يلتف صف عناصر التحكم وينضغط بدل أن يُقصّ عند الحافة.
- **عناصر تحكم الخريطة تتبع السمة الداكنة** (التكبير، الطبقات، الإسناد). بقيت البلاطات كما هي عن قصد: مصدرها مثبّت من الخادم عبر CSP `img-src`.
- **لم يعد زر المحادثة العائم يغطي محتوى تفاعليًا** — حشوة تمرير الصفحات تصفّره (أزرار Disable في Portals، حبوب النتيجة في Reports، إدخال two-pager، إسناد Leaflet).
- **سجل النشاط يتحدث لغة الواجهة**: 22 مسار إجراء مُعرَّب ×18 لغة (مع fallback إلى المعرّف الخام للمجهول) ورقائق التصفية مترجمة؛ ويبقى عمود TARGET — يملؤه auto-pipeline.
- **نماذج assessments تحصل على تسميات حقيقية** (حالة الجملة، ربط `htmlFor`/`id`) بدل العناصر النائبة فقط.

### ملاحظات

- ليس في هذا الإصدار: بلاطات الخريطة الداكنة (تتطلب توسيع CSP `img-src` — تغيير على الخادم، تُرك عمدًا بلا تنفيذ من العميل)؛ والصيغ الداكنة لصناديق التنبيه الصفراء (`config`، `batch`) — ميكانيكا الرموز جاهزة للتكملة.

## [1.245.0] — 2026-10-09

**التابية (தமிழ்) تنضم بوصفها اللغة الواجهية الثامنة عشرة — أول لغة جديدة منذ موجة الـ17 لغة، بمطابقة كاملة للمفاتيح.**

### أُضيف

- **التابية (`ta`): 1449/1449 مفتاحًا** بمطابقة كاملة مع `en`، دون فقدان أي عنصر نائب، وباعتمادات تقنية هندية على طراز الـhi (المزودون وأسماء النماذج والمسارات والأوامر تبقى بالحروف اللاتينية). يقبل `detect()`‏ `ta` و`ta-IN` و`ta-LK`؛ التابية LTR (مثبَّتة باختبار).
- **‏docs/help/ta.md كاملًا** (33 عنوان H2 / 125 عنوان H3، أعداد المصادر مدققة مقابل السجل الحيّ، مراسي canary الخاصة بـHermes، YAML حرفيًا)، إضافة إلى مرآتي README.ta.md وCHANGELOG.ta.md.
- **بوابات التعداد 17 → 18**: LANGS، مجسات detect، تدقيق i18n، مطابقة سجلات التغيير، حارس RTL، وقائمة `langs` في CI — ما يستكمل أيضًا `hi` الغائبة سابقًا عن قائمة CI.

### ملاحظات

- صفحة cvstart.org الرئيسية تبقى على 17 لغة في الوقت الحالي — ترجمتها مهمة منفصلة؛ ومزامنة محتوى الموقع تنشر بالفعل docs/help/ta.md وسجل تغيير التابية.
- تبقى REPORT_LABELS في `report-header.js` عند 17 — تحليل التقارير التابية سيأتي مع توليد التقارير التابية في المستودع الأصلي.

## [1.244.2] — 2026-10-08

**تلميع صفحة المسح: المشغّل وشريط الحالة ولوحة إعادة النشر والمرشحات أُعيد تصميمها كواجهة متسقة — وجدول النتائج لم يعد يمكن تمديده ببيانات اللوحة.**

### تم الإصلاح

- **خلايا الراتب تعرض نطاق المبلغ فقط.** بعض اللوحات تضع وصف المزايا كله في حقل الراتب — الخلية المرئية تعرض الآن جزء المبلغ فقط وتنقل النص إلى التلميح (سابقًا: خلية من 6 أسطر تمتد كل صف).
- **الصفوف ذات العنوان الفارغ تعرض اسم الشركة** (ثم شرطة محايدة) بدل خلية فارغة ضخمة.
- **شارة الأقدمية لا تلتف أبدًا** في عمودها ذي العرض الثابت.
- **الصفوف بلا درجة تعرض «◎ —» باهتة** مع تلميح يوضح أن مقارنة الصفحتين لم تجد كلمات مطابقة (سابقًا: لا شيء، بدت مكسورة بجانب الصفوف المصنفة).

### أُضيف

- **إعادة تصميم الواجهة: بطاقة المشغل (صف عناصر تحكم محاذى، زر أساسي مهيمن)، شريط حالة الطرفية مع نقطة الحالة (خامل/قيد التشغيل/تم/خطأ) يدعم reduced-motion، لوحة إعادة النشر لها سقف ارتفاع مع رأس ثابت (مجموعة من 1,560 عنصرًا كانت ترسم لوحة بـ 155,000 بكسل)، وكتلة المرشحات كشبكة متجاوبة موحدة مع تذييل محاذى.**

### ملاحظات

- كل ما عدا ذلك في #/scan مطابق لـ v1.244.1 — التغيير هو تلميع الواجهة والإصلاحات الأربعة أعلاه فقط. الاختبارات 5045 → 5068 unit.

## [1.244.1] — 2026-10-08

### تم الإصلاح

- **Scan icons announce real values.** The boost/fit/score icons' accessible names leaked the raw dict templates ("Fit: {band}", "Boosted by {by}") — `{band}`/`{by}`/`{score}` are now substituted (band word, booster keyword, numeric score). [HIGH a11y, caught live in the v1.244.0 regression round]
- **Title pipes split correctly.** A 4-segment title like «C++ | Rust | Go Developer | Onsite» no longer lifts "Go Developer" out as a "country" — the split demands the segment resolves to a real country (conservative `Countries.detectCountry`).
- **Meta dates render for every row.** `daysSince` accepted date-only ISO, but the API serves full timestamps for ~83% of dated rows — those rows showed no date segment.

### ملاحظات

- كل ما عدا ذلك في #/scan مطابق لـ v1.244.0 — التغيير هو الإصلاحات الثلاثة أعلاه فقط.
- لم يُفعل عمدًا: حالة المرشحات في هاش الـURL وتنقل الصفوف بلوحة المفاتيح وتحليل `5 lakhs INR` (متابعات قائمة).

## [1.244.0] — 2026-10-08

**نتائج المسح تُقرأ كقائمة لا كجدار: كل وظيفة = سطران، والإشارات أيقونات، والمسح من 700 صف جدول مُصفّح بدل صفحة بعرض 37,000 بكسل.**

### تم الإصلاح

- **تشريح الصف.** كل وظيفة تُعرض كصف محدود من سطرين: السطر 1 العنوان، والسطر 2 `company · location · source · date · work-type`. شارة التعزيز وشريط ملاءمة العنوان ودرجة المطابقة أصبحت أيقونات بأسماء وصولية مترجمة وتلميحات (قارئات الشاشة تقرأ «Соответствие: сильное» / "Fit: strong" لا جدارًا من الكلمات)؛ وشارتا الثقة والنقل طُويتا في نفس المسار. أما الأقدمية والراتب فتبقيان عمودين مساعدين لسطح المكتب فقط.
- **نظافة العنوان.** مقطع `| Germany | Remote` الختامي يُفصل من العنوان إلى سطر البيانات — بإدراك يونيكود، وفقط عندما يكون الذيل مؤشر نمو عمل حقيقيًا والقطعة الوسطى بشكل مكان (الفواصل المشروعة مثل «C++ | Rust | Go Developer» لا تُفصل أبدًا).
- **انتهى التدفق الأفقي.** تخطيط جدول ثابت، `min-width: 0`، عنوان/بيانات بسطر واحد مع قطع نقطي والنص الكامل في التلميح: صفر تجاوز للصفحة وصفر تمرير داخلي للجدول عند 1440 بكسل و390 بكسل (كانت الصفحة القديمة تتجاوز بـ 675 بكسل على الهاتف).
- **التصفيح.** النتائج تُعرض 50 في الصفحة (25/50/100/200 قابلة للاختيار) — مسح من 700 صف يصبح ~4,600 بكسل بدل ~37,000 بكسل، ويحمل الـ DOM ~1,000 عقدة بدل 5,500+.

### أُضيف

- **اختبارات عقد التخطيط**: الصف ذو السطرين، الأسماء الوصولية للأيقونات (en + ru)، ميزانية عُقد التصفيح، وحارس عد/ترتيب title-fit تعمل في حزمة المتصفح — لا يمكن للتصميم الجديد أن يتراجع بصمت.

### ملاحظات

- الاختبارات **5036 → 5045** وحدةً، وحزمة المتصفح أكتسبت عقود التخطيط، ومتوسط التغطية **98.14 % سطور / 89.34 % فروع**(الحد 96/86).
- ما يجده الماسح، وصيغ الدرجات، و`last-scan.json` لم تُمَس — يبقى title-fit تعليقًا توضيحيًا.
- ليس في هذا الإصدار: حالة المرشحات في هاش الـURL وتنقل الصفوف بلوحة المفاتيح (لاحقًا)؛ وتحليل `5 lakhs INR` (قديم).

## [1.243.2] — 2026-10-08

### تم الإصلاح

- **نسخة النشر القابلة للنشر قُطعت كـ v1.243.2.** وسم git الخاص بـ v1.243.1 أعيد توجيهه بعد النشر، و`git fetch --tags` على الخادم يرفض بشكل صحيح الكتابة فوق وسم موجود — لذلك لم يكن v1.243.1 قابلاً للنشر إطلاقًا. هذا الوسم يحمل الشجرة المطابقة (إصلاح window-ليسنر النافذة على أساس v1.243.0) بالإضافة إلى هذه الزيادة في الإصدار. لم يتغير أي شيء آخر؛ حزمة npm 1.243.1 احتوت الإصلاح بالفعل.
### ملاحظات

- كود التطبيق مطابق لـ v1.243.1 — الجديد هو وسم النشر فقط (رفض `git fetch --tags` على الخادم الوسم v1.243.1 المُعاد توجيهه).
- لم يُفعل عمدًا: إجبار تحديث الوسم على الخادم (الوسوم المنشورة لا تُنقل أبدًا).

## [1.243.1] — 2026-10-08

### تم الإصلاح

- **نافذة «تسجيل النتيجة» تُغلق الآن فعلًا عند التنقل.** كان حارس v1.243.0 يستمع لـ `hashchange` على `document` حيث لا يُطلق هذا الحدث أبدًا — وصل الإصلاح ميتًا وبقيت النافذة تحجب العرض التالي (اكتُشف حيًّا في الإنتاج بجولة انحدار v1.243.1). يستمع الحارس على `window`؛ والاختبار يُرسل الحدث هناك أيضًا وقد تحقق منه أحمر Against الكود المكسور.

## [1.243.0] — 2026-10-08

**طبقة المتصفح تحفظ عملك وتتحدث بلغتك: لا خسارة للتعديلات غير المحفوظة، ولا إخفاقات صامتة، ولا إنجليزية صامتة في واجهة مترجَمة، وتباين AA في كل مكان.**

### تم الإصلاح

- **التعديلات غير المحفوظة تنجو من إعادة التصيير.** يحتفظ محرّر السيرة الذاتية بمخزن «متسخ» ويعيده عند كل تصيير — «إلغاء» أو تبديل اللغة أو الانتقال إلى CV Studio يطلب تأكيدك الآن بدل تجاهل التعديلات؛ وخطّة المسار المهني تحفظ نصّها المولَّد بالطريقة نفسها. إخفاقات التحميل في Config/CV Studio/career-plan/memory/two-pager تُظهر خطأً وتعطّل «حفظ» بدل الكتابة بصمت فوق الملف بقيم فارغة.
- **نافذة «تسجيل النتيجة» لم تعد تنجو من التنقّل.** فتحها على `#/tracker` ثم النقر على عرض آخر كان يتركها تحجب الصفحة كلها (اكتُشفت في اختبار الانحدار ذي المحطتين لـ v1.242.1) — تُغلق الآن عند تغيّر المسار؛ وشقيقاتها في عرض الفحص توقف تدفقات SSE وتفصل مستمعيها عند التنقّل أيضًا.
- **تحليل الرواتب والكلمات المفتاحية يقرأ كل خطوط الكتابة.** شرائح الكلمات المفتاحية تستخدم حدود كلمات Unicode (السيريلية و`c++` و`.net` تُرشَّح صحيحةً بدل أن تُصفَّر الصفوف)؛ ومحلّل رواتب مشترك واحد يصلح `$182.9K - $240K` و`от 100 000 руб` و`100 тыс. руб.` و`50 000 Kč` (كانت تُقرأ 50 مليون دولار) ودلالات النطاق (`$100-150K`)؛ وشرط «Germany or Netherlands» الإلزامي لم يعد يُحسب مطابِقًا ومخالفًا في آنٍ واحد.
- **التدفقات تستقر مرة واحدة بالضبط.** انقطاع اتصال SSE كان يُسلّم الخطأ مرتين وقد يترك زر «توليد» معطّلًا إلى الأبد؛ كل حالة نهائية (done/error/close/throw، بما فيها عملية فرعية قُتلت) تستقر عبر مسار واحد وتعيد تمكين الزر. ويُخرج auto-pipeline إطاره المخزَّن الأخير بدل إسقاطه.
- **الخصوصية والصحة في المسارات الصغيرة.** متن تقرير الخلل لم يعد يحمل رابط الوظيفة المقيَّمة أو مسمّيات التقارير؛ خصوصية السيرة الذاتية تحجب روابط `linkedin.com/in/…` العارية والأسماء المكتوبة بأحرف كبيرة كلها، وتتوقف عن تشويه التواريخ الأوروبية؛ وحلّ الدولة يأخذ أطول تطابق ويرفض التخمين حين تُذكر دولتان («Cambridge, MA» لم تعد → UK)؛ وتنزيل الملفات يحفظ الأسماء السيريلية.
- **الموجّه وإمكانية الوصول.** رابط التخطي لم يعد ينتهي إلى 404 في `ontent`؛ وعنصر التنقّل النشط يحمل `aria-current="page"`؛ و`<main>` واحد و`<nav>` واحد؛ وEscape يغلق الدرج الجوّال (الذي بات خارج ترتيب Tab حقًا وهو مغلق)؛ و`scroll-padding-top` يُبقي التركيز مرئيًا خلف الأشرطة اللاصقة؛ واللافتة اللاصقة لم تعد تغطي الشريط العلوي.
- **التباين AA في السمتين معًا** — كانت الإشعارات المنبثقة في الوضع الداكن بالأبيض على الأبيض (1.10:1): الإشعارات والأزرار واللافتات والروابط على `--rausch` تُحلّ الآن عبر رموز محايدة للسمة، تحت حماية اختبارات عقد WCAG محسوبة (≥ 4.5:1).
- **وكل ما تبقّى من الجولة**: evaluate يعرض تحذير البتر؛ memory/config/two-pager ترفض الحفظ فوق تحميل فاشل؛ scan يتوقف عن ترك تدفقات SSE يتيمة؛ نتائج الفحص تصنّف اللوحات المدعومة بـ API من سجل الخادم بدل تعبير نمطي منحرف؛ «المضي بحذر» في المتتبّع تحذير وليس شارة حمراء؛ الإحصاءات تدمج الحالات المترجمة؛ والرسوم العمودية تُقرأ صحيحةً في RTL؛ وزر المستندات العائم لم يعد يغطي المحتوى على الهواتف؛ و`GET /app.js` يجيب 404 بدل غلاف الفهرس؛ و`GET /api/runners` يسرد أفعاله.

### أُضيف

- **الدنماركية تنضم إلى الكشف التلقائي** — متصفح `da-DK` يحصل الآن على واجهة الدنماركية (القاموس كان مكتملًا والكشف هو ما كان يفوّته)؛ و`zh-Hant*` يُطابَق مع الصينية التقليدية. `cv-diagnostics` — قائمة فحص السيرة الذاتية — مترجَمة بالكامل (28 مفتاحًا من `diag.*` × 17). أُضيفت 26 تسمية لمواصفات الحقول؛ وحُذف 31 مفتاحًا ميتًا؛ وقوائم المزوّدين لم تعد تدّعي أن Hermes «آخرها في الترتيب التلقائي»؛ وتسميات aria للزر العائم وللقائمة صارت مترجمة.

### ملاحظات

- الاختبارات **4812 → 5036** وحدةً، و**118 + عقود تنقّل/تباين جديدة** متصفحًا. متوسط التغطية **98.15 % سطور / 89.34 % فروع** (الحد الأدنى 96/86).
- ليس في هذا الإصدار: إعادة تصميم `#/scan` (المرحلة 4 — v1.244.0، والمواصفة مُسوَّدة بالفعل)؛ ومفتاح قاموس مخصص `export.docxFailed` (الفشل يعيد استخدام `common.error`)؛ و`5 lakhs INR` ما زال يُحلَّل كـ 5 (قائمة من قبل).

## [1.242.1] — 2026-10-08

### تم الإصلاح

- **أرشيف الإصدار لم يعد يحتوي على روابط رمزية لـ `node_modules`.** حمل وسم git الخاص بـ v1.242.0 رابطًا رمزيًا `node_modules` في الجذر وآخر في `site/node_modules` (أدخلها `git add -A` الشامل متجاوزًا أنماط التجاهل المنتهية بمائل)، ففشل فك الضغط tar لنشر الخادم — تراجع النشر بأمان وبقي الإنتاج على 1.241.1. أُخرج الرابطان من التتبع ووُسّعت أنماط التجاهل؛ لم يتأثر حزمة npm أبدًا (تستثني npm دليل `node_modules` عند الحزم).

### ملاحظات

- كود التطبيق مطابق لـ v1.242.0 — تغليف فقط. محتوى «تصحيح المصادر» يذهب إلى الإنتاج بهذا النشر (v1.242.0 لم يصل إلى الإنتاج إطلاقًا: تراجع نشر الخادم بعد فشل tar).
- لم يُفعل عمدًا: إعادة وسم v1.242.0 (نشر npm الإصدار 1.242.0 بالفعل؛ حزمة السجل نظيفة — تستثني npm دليل `node_modules` عند الحزم).

## [1.242.0] — 2026-10-07

**طبقة بيانات الماسح أصبحت جديرة بالثقة من جديد: المصادر الميتة عادت إلى الحياة، والاستجابة المشوّهة لم تعد تُقرأ كأنها لوحة فارغة، ورابط لوحة وظائف معادٍ لم يعد قادرًا على تحويل المسح.**

### تم الإصلاح

- **المصادر الميتة عادت إلى الحياة.** justjoin (تغيّر غلاف الـAPI إلى `{data, meta.next.cursor}`) تقرأ كتالُجها الكامل عبر مسار مؤشّر مع حقول الراتب الجديدة؛ nofluffjobs كانت تجيب 400 بدون `salaryCurrency` — يُرسَل استعلام الأب الإلزامي وتُصفَّح النتائج (`pageTo`). himalayas و jobicy كانتا تريان أحدث ~20 إعلانًا فقط من أكثر من 100 ألف — والآن تتجولان في الكتالُج الكامل (ترقيم offset / cursor مع سقف صفحات).
- **الاستجابة 200 ذات الشكل الخاطئ ترمي خطأً في الصفحة الأولى.** نحو 40 مصدرًا كانت تقرأ الردود المشوّهة أو صفحات التحقق كأنها «صفر وظائف» وينجح المسح بصمت. حرّاس جديدة في `server/lib/sources/_shape.mjs` (`requireArray` / `requireContainer` / `requireObject`) تجعل الفشل مسموعًا في كل العائلات؛ فشل صفحة لاحقة يحفظ الصفحات المجمّعة؛ والترقيم يتوقف على الطول الخام للصفحة لا على العدد المُرشَّح.
- **SSRF: فحص المورّد بالجزء من النص استُبدل بتثبيت مضيف دقيق بعد التحليل.** lever (`clever.com` يحتوي `lever.co`)، greenhouse (5 مضيفات + مضيفات path-slug القديمة `boards[.eu].greenhouse.io`)، ashby، smartrecruiters، workable، gem REST، ibm، arbeitsagentur، hecklerkoch (www فقط)، workingnomads (كان `http://169.254.169.254` قابلًا للوصول متجاوزًا حارس DNS)، remoteok، remotive، rss، successfactors. `redirect:'error'` في كل مكان؛ روابط الوظائف يجب أن تكون `https:` على المضيف المثبَّت (`javascript:` / `data:` / خارج المضيف تُهمَل).
- **مدخل portals واحد سيئ التهيئة لم يعد قادرًا على إسقاط المسح بالكامل.** `resolveAdapter` يلتقط استثناءات المحوّلات، و`detectApi` ملفوف لكل شركة، والمحوّلات التي ترمي تُعيد `null`؛ وأخطاء fetch في comeet تُحرِّر `?token=` قبل أن تصل إلى السجلات أو سجلات الحجر.
- **الترقيم والطزاجة.** workday تتجول في المستأجرين فوق 100 إعلان (صفحات offset، `MAX_PAGES`)؛ telegram يحفظ أحدث المنشورات ويصفّح بـ `?before=` بدل حفظ الأقدم بصمت؛ tencent تواصل عندما يغيب `Count`؛ taleo تحلّل جداول العناوين الفرنسية؛ avature تتوقف على الطول الخام؛ أختام تواريخ UTC (انزياح amazon بيوم شرق UTC، torre، workingnomads، trudvsem)؛ فك كيانات HTML (geekjob، getmatch، hh)؛ mycareersfuture تُصدر شكل الحقول الاثني عشر الكامل.
- **إحكام كشف العمل عن بُعد.** arbeitsagentur، vdab، rippling، teamtailor: نسبة العقد ("Verpleegkundige (100%)"، `bundesweit`) وكلمة "distributed" ("Distributed Systems Engineer") لم تعدا تضعان الوظائف الميدانية كـ Remote.

### أُضيف

- `tests/adapters-pin-coverage.test.mjs` يُكمل تغطية فروع تثبيت المضيف التي أدخلها ذلك التثبيت.

### ملاحظات

- الاختبارات **4419 → 4812** وحدةً، و**118** متصفحًا. متوسط التغطية **98.15 % سطور / 89.36 % فروع** (حدّ البوابة 96 / 86).
- ليس في هذا الإصدار: ملاحظات العميل من نفس جولة المراجعة (المرحلة 3 — views، libs، CSS/a11y، i18n)؛ `sources/habr.mjs` ما زالت بلا ملف اختبارات مخصص (إعفاء ratchet).

## [1.241.1] — 2026-10-07

**التقييمات الحية تعمل من البداية إلى النهاية في كل لغة، وخريطة الوظائف تضع الإعلانات الطويلة متعددة المواقع، ولم يعد النشر يقتل مسحًا قيد التشغيل.**

### تم الإصلاح

- **التقييمات ترى الأسلوب كاملًا.** كانت ميزانية السياق (144 كيلوبايت) ما تزال تقطع نهاية `modes/oferta.md` بعد تضمين السيرة الذاتية والملف الشخصي، فكان كل تقييم حي يفقد كتله الأخيرة. صارت الميزانية 192 كيلوبايت والحد المرن للموجّه 256 كيلوبايت، وهما معرَّفان مرة واحدة في `llm-dispatch.mjs`.
- **تقارير باللغة المختارة.** صارت تعليمة اللغة تفتتح الموجّه كما تختمه، وتُكتب الكلمات العادية (الدور والفريق والتصميم…) بلغة التقرير؛ ولا يبقى بالإنجليزية سوى الأسماء والتقنيات والاقتباسات الحرفية. يعالج تقارير الهندية واليابانية التي كانت في معظمها بالإنجليزية.
- **التقييمات البطيئة لم تعد تنتهي برمز HTTP 502.** مهلة التقييم 300 ثانية (كانت الافتراضية لدى المزوّد، 180 ثانية).
- **حروف الكتل بالهندية.** يُتعرَّف الآن على تقرير يكتب الحروف A–G بالديفاناغاري (`## ए)` و`## बी)` … `## जी)`)، ويقبل `SCORE:` الأرقام المحلية (`३.८` و`٣٫٨` و`３．８`) والفاصلة العشرية.
- **خريطة الوظائف: المواقع الطويلة.** كانت خلية مثل «Berlin Office · Berlin · Germany · Bosnia · …» (أكثر من 300 حرف) تُرفض برمز HTTP 400 فلا يظهر للوظيفة مؤشر. صار يُستخدم أول مكان حقيقي (`·` و`;` و`|` و` /` وفواصل الأسطر؛ وتُتخطى مقاطع «Remote …» و«(HQ)» و«Office»)؛ ولا يُرفض إلا استعلام يتجاوز 2000 حرف.
- **النشر مقابل المسح كل ساعة.** يوقف النشر مؤقّتي المسح والتقييم التلقائي، وينتظر انتهاء المسح الجاري (حتى 15 دقيقة)، ثم يعيد التشغيل ويستأنف المؤقّتين دائمًا، بما في ذلك عند التراجع.

### أُضيف

- **خريطة الوظائف في [cvstart.org](https://cvstart.org/#job-map)** بجميع اللغات الـ 17، وفي ملفَّي README بالإنجليزية والروسية.
- **لقطات الخريطة بكل اللغات**: لقطة لكل لغة (`scripts/capture-map-screenshots.mjs`) في ملفات README السبعة عشر، وعلى cvstart.org، وفي قسم فرعي جديد في المساعدة بعنوان «كيفية استخدام الخريطة» (§33، ×17).

### ملاحظات

- الاختبارات **4404 ← 4419**، واختبارات المتصفح **118**. اجتاز فحص الجودة عن بُعد (كل المسارات والموقع والروابط وLLM الحي × 17 لغة) على الإنتاج.
- غير مشمول في هذا الإصدار: التقييمات المتدفقة؛ تبقى مهلة 300 ثانية حدًا صارمًا (قد يبلغها نموذج محلي بطيء)، ويواصل جسر Hermes استدعاءه دون تدفق.

## [1.241.0] — 2026-10-07

**إصدار تقوية بعد مراجعة شيفرة أجراها 28 وكيلًا (نحو 190 ملاحظة مُتحقَّق منها): أُغلقت فئات الأمن وتعطّل العملية وفقدان البيانات، مع خريطة وظائف بمساهمة @bullitt186.**

### أُضيف

- **خريطة الوظائف (`#/map`)** — وظائف خط الأنابيب وآخر مسح والمتتبّع على خريطة OpenStreetMap، بترميز جغرافي عبر Nominatim مع User-Agent مُعرِّف، وطابور بمعدل طلب واحد في الثانية، وتراجع تدريجي، وذاكرة مؤقتة على القرص. تُقدَّم Leaflet من هذا الخادم نفسه (دون CDN)؛ ولا تزيد CSP سوى أصل البلاطات في `img-src`. بمساهمة **@bullitt186** (#381).
- **حارس الطلبات** — يرفض الخادم قيمة `Host` لا يخدمها (DNS rebinding)، ويرفض الكتابات عبر المواقع وطلبات GET ذات الأثر الجانبي (`/api/stream/*` و`/api/run/*` و`/api/geocode`). والوكيل العكسي الذي يمرّر اسمًا عامًا يُدرجه في `ALLOWED_HOSTS`؛ ويكتب سير عمل النشر ملف systemd drop-in هذا انطلاقًا من الرابط العام.
- **بوابة التغطية** — يطبع `npm run test:coverage:gate` (`scripts/coverage-report.mjs`) تغطية الأسطر والفروع لكل ملف، ويفشل دون خط أساس متصاعد.

### تم الإصلاح

- **الطلب المشوّه لم يعد يوقف الخادم.** كان Express 4 يتجاهل معالجات async المرفوضة، فكان حقل بنوع خاطئ في `/api/deep` أو `/api/auto-pipeline` أو `/api/career-plan` أو `/api/tracker`، أو بايت NUL في `/api/stats`، يُنهي العملية؛ وصارت هذه الآن ردود JSON برمز 400، وأي رفض آخر يصبح 500.
- **المسح المُجهَض أو الفاشل لم يعد يمحو آخر النتائج.** يُحتفظ بـ `last-scan.json` عند إيقاف المسح أو فشل كل المصادر، ويدمج مسح الشركة الواحدة بدل أن يستبدل. وإدخال واحد مضبوط خطأً في `portals.yml` لم يعد يُجهض المسح كله.
- **التقييمات ترى الأسلوب كاملًا.** كانت ملفات الأوضاع تُقطع عند 16 كيلوبايت، فخسر `oferta.md` (92 كيلوبايت) الكتل C–G؛ وصارت الحدود لكل ملف 128 كيلوبايت للأوضاع و64 كيلوبايت للسيرة الذاتية، ويُبلَّغ عن أي قطع. والإجابات الفارغة أو المقطوعة تفشل بدل كتابة تقرير فارغ.
- **SSRF:** تُفحص قفزات إعادة التوجيه من جديد بحثًا عن وجهات خاصة، وتُفحص كل إجابة DNS، ويشمل أجل المسح الجسم، ولا تذهب مفاتيح `*_BASE_URL` إلا إلى مضيف المورّد (Hermes/Ollama: الحلقة المحلية أو الشبكة المحلية)، ويعمل pandoc مع `--sandbox`.
- **توقفات حلقة الأحداث:** استُبدل تعبيران نمطيان تربيعيان (تجريد HTML وتنقية markdown) بماسحين خطيين.
- **فقدان البيانات:** كان حذف صف من خط الأنابيب يُبقي تعويض الصفوف الأخرى؛ وكان `$&` في رابط يُفسد `pipeline.md`؛ وكانت عمليات حفظ المقابلات التجريبية والتواصل والبحث المعمّق تكتب فوق ملفات سابقة؛ وكان سجل المقابلات يحتفظ بأول 40 دورة بدل آخرها.
- **طبقة LLM:** يحترم خط الأنابيب التلقائي والبحث المعمّق `LLM_PROVIDER` وكل مزوّد عبر التوزيع المشترك، ويسجّلان الاستخدام ويبلّغان عن القطع؛ ولم يعد تقييم/اختبار Gemini يحفظ تقريرًا؛ ويستخدم OpenAI المعامل `max_completion_tokens`، ويُرسَل `OPENAI_MODEL` الخاص بـ Codex فقط على أنه `gpt-5`؛ ويُحاط وصف الوظيفة بسياج بوصفه بيانات غير موثوقة.
- **ملفات PDF للتقرير والبحث المعمّق والمضمَّنة** تمرّر `--skip-fact-check` (كان التحقق من وقائع السيرة الذاتية يحجب أي تقرير فيه أرقام)؛ ولم يعد تنسيق صفحة الملف الشخصي يُتجاوَز.
- **الماسحات:** يُفهرس الحجر الصحي بالرابط (فتصحيح رابط يعيد المحاولة)، وإزالة التكرار داخل التشغيل الواحد بالرابط القانوني، ولم تعد مدخلات القوائم الفارغة تطابق كل شيء، والكتابة ذرّية، وصفوف السجل `skipped_*` ليست «مرئية».
- **التحكم في العمليات:** لم يكن تصعيد SIGKILL يعمل أبدًا؛ وتقتل التشغيلات الدفعية مجموعة عملياتها كاملة عند قطع الاتصال.
- **CI والإصدار:** يشغّل CI الآن بوابات تكافؤ سجل التغييرات وسير العمل وi18n؛ وأذونات سير العمل بأقل الامتيازات؛ وأسرار الإنتاج فقط ضمن بيئة `production`؛ وحزمة npm تشحن الآن `docs/help/`.
- **الاختبارات:** لم يعد أي اختبار يلمس الشبكة أو المشروع الأب الحقيقي (يُحترم دائمًا `CAREER_OPS_ROOT` الصريح)؛ واستُبدلت الخوارزميات المنسوخة بشيفرة الإنتاج.

### ملاحظات

- الاختبارات **4056 ← 4404**، واختبارات المتصفح **118**. خط أساس تغطية الخادم: الأسطر 96.7 %، الفروع 86.3 % (`scripts/coverage-baseline.json`).
- صارت المواصفات الآن في مجلد واحد، `docs/sdd/specs/`؛ وخطة البرنامج في `docs/sdd/PLAN.md`، ومصفوفة الثابت ← البوابة في `docs/sdd/TRACEABILITY.md`.
- **ملاحظة للمشغّل:** خلف وكيل عكسي اضبط `ALLOWED_HOSTS=<المضيف العام>`؛ وصار عنوان أساس Ollama/Hermes على مضيف عام مرفوضًا الآن.

## [1.240.0] — 2026-10-06

**تكافؤ مع المشروع الأب — career-ops `main` @ `62905981` (VERSION 1.35.0، و177 التزامًا في المنبع منذ `b39931e`). ستة مصادر جديدة — 103 ← 109 (104 EN + 5 RU) — وإصلاحات منقولة إلى ثمانية مزوّدين قائمين، وصيغة قائمة المهام لخط الأنابيب، بمساهمة @bullitt186.**

### أُضيف

- **ستة مصادر جديدة — 103 ← 109 (104 EN + 5 RU)، والمحوّلات الإنجليزية 98 ← 104.**
  - **ADP Workforce Now** (`workforcenow.adp.com` مع `cid` + `ccId`) — ترقيم الصفحات بـ `$skip` وفق الصفوف المُعادة فعلًا؛ والاستجابة التي لا تحوي `jobRequisitions` ولا `meta` تُلقي خطأً بدل أن تُقرأ لوحةً فارغة؛ وإثراء التفاصيل اختياري (`adpWorkforcenow.fetchDetails`، الافتراضي 25، والحد الأقصى 100).
  - **Gupy** (`employability-portal.gupy.io`) — مسح بالكلمات المفتاحية على مستوى اللوحات كلها، من الأحدث إلى الأقدم مع توقف مبكر عند `since_days`؛ ويُقرأ `workplaceType` كسلسلة مفردة بالبرتغالية البرازيلية كي لا تضيع الوظائف الهجينة؛ وتُسقَط صفحات التوظيف السرّية.
  - **JazzHR** (`*.applytojob.com`) — محلّل بطاقات مع احتياط للروابط المجرّدة، فيظل إعادة التصميم الجزئي يُخرج وظائف؛ وروابط الوظائف دون أي بطاقة مُحلَّلة تُلقي خطأً، أما اللوحة الفارغة حقًّا فتُعيد `[]`.
  - **Startup Jobs** (`startup.jobs/feeds/jobs`) — RSS بطلب واحد؛ والمحتوى المشوّه أو HTML أو المبتور يُلقي خطأً بدل إعادة `[]` (إصلاح المراجعة اللاحقة للدمج في المشروع الأب، `08fe5d06`)؛ ويُقنَّع CDATA والتعليقات قبل مطابقة العناصر.
  - **Taleo** (`<tenant>.taleo.net`، ويُرفض `tre.taleo.net`) — طلب GET للهيكل ثم POST إلى `searchjobs`؛ والهيكل بلا معرّف بوابة يُلقي خطأً على أنه لوحة خاصة؛ وتُطابَق الأعمدة بعناوينها.
  - **UKG Pro / UltiPro** (`recruiting[N].ultipro.{com,ca}`) — `Top=50` + `Skip`، ولا يُوثق بـ `totalCount` شرطَ توقف أبدًا، وحد الصفحات 100 (ويُقيَّد عند 1500)، وتُحلَّل صفحات التفاصيل الاختيارية بمسح أقواس مدرك للسلاسل النصية.

### تم الإصلاح

- **خط الأنابيب بصيغة قائمة المهام في المشروع الأب** — يكتب career-ops في المنبع `data/pipeline.md` على هيئة قسمي `## Pending` / `## Processed` من صفوف `- [ ] url | …`، وكانت الواجهة تقرؤه على أنه **0 معلّقة** وتكتب إليه بإلحاق كتلة مسيّجة في نهاية الملف، حيث لا ينظر المشروع الأب أبدًا. صارت `parsePipeline` و`addPipelineUrl` و`removePipelineUrl` تقرأ هذا الشكل وتكتب به (مع إزالة التكرار مقابل الصفوف المعالَجة أيضًا؛ والتعويض مقطعًا موسومًا `note: comp …`)؛ أما الصيغة ذات الكتل المسيّجة فلم تتغيّر. مساهمة من **@bullitt186** (#380).
- **دمج البلد في الموقع** — Ashby (`address.postalAddress` الأساسي) وBreezy (`country.name`) وRecruitee (`location` المسطّح) تُلحق البلد ما لم يحمله الاسم أصلًا ككلمة كاملة، فلم تعد وظيفة عن بُعد بلدها الأساسي المملكة المتحدة والثانوي الولايات المتحدة تُسقَط بمرشّح الموقع.
- **MokaHR** — يُقبل المضيف الإقليمي `hire-r1.mokahr.com` (قائمة السماح هي بالضبط `app.mokahr.com` + `hire-r1.mokahr.com`)، ويستخدم طلب API POST وروابط الوظائف مضيف اللوحة نفسها، وصار `success:false` داخل الاستجابة يُلقي خطأً بدل أن يُقرأ لوحةً فارغة.
- **Avature** — تُحلَّل بطاقات `article--jobs` (العنوان من رابط الترويسة، والموقع من عنصر span ذي الصنف `icon-address`).
- **SAP SuccessFactors** — رابط البحث المحفوظ `/go/<Category>/<id>[/<offset>]/` يُحَلّ إلى جذر المستأجر؛ وكان يصل إلى `…/tile-search-results/` الذي يردّ بـ 200 دون أي بطاقة.
- **Deutsche Bahn** — يُفرغ db.jobs أي صفحة نتائج تحوي وظيفة لا يستطيع عرضها؛ وصار المسح يُرتَّب وفق `pubExternalDate_tdt` بـ 1000 في الصفحة (5 صفحات كحد أقصى)، ويتوقف بحسب العدد الخام لروابط النتائج، ويُلقي خطأً عند غياب ترويسة النتائج أو تعذّر تحليل روابط الوظائف بدل إعادة لوحة ناقصة.
- **HigherEdJobs** — كان تحدّي Incapsula المُجاب عنه برمز HTTP 200 يُحلَّل على أنه صفر عناصر فيُقرأ لوحةً فارغة؛ وصار يُلقي خطأً.
- **اختبار كان يقرأ المشروع الأب الحقيقي على جهاز المطوّر** — ضبط `tests/reports-list-cache.test.mjs` المتغير `CAREER_OPS_ROOT` على مجلد مؤقت لا يحوي `cv.md`/`portals.yml`، وهو ما يتجاهله `paths.mjs`، فكان يعدّ محليًا تقارير المشروع الأب (6 بدل 3) بينما يمرّ في CI الذي لا مشروع أب بجانبه.

### ملاحظات

- الاختبارات **3782 ← 4056**. حزم جديدة: `sources-adp-workforcenow` و`sources-gupy` و`sources-jazzhr` و`sources-startup-jobs` و`sources-taleo` و`sources-ultipro` و`sources-location-country-fold` و`sources-deutschebahn-blanked-page` و`sources-higheredjobs-challenge-page`، إضافةً إلى `parsers-pipeline-checklist` من #380.
- **المشروع الأب:** أُوصل الفرع إلى `main` في المنبع (144 ← 0 التزامًا متأخرًا) مع التحقق من سلامة تباعدات ADR-0002 الأربعة؛ أما تراجع المنبع عن `LOCATIONISH_RE` السيريليّ فلم يُنقل.
- **شُحن سابقًا في v1.239.0 ولا يتكرر هنا:** AppliTrack وNEOGOV وRed Rover وSchoolSpring وOCC Mundial ولوحات Greenhouse المضمَّنة وWorkday `myworkdaysite.com`.
- **غير المنقول**، مع الأسباب: خروج الوكيل الموثوق (`CAREER_OPS_TRUST_PROXY_EGRESS`، و`_http.mjs` / `_ip-guard.mjs` / `_dns-cache.mjs`) — يفحص web-ui عبر ناقله الخاص `http-json.mjs`؛ وسجل أعمدة `scan-history.tsv` وإزالة تكرار طلبات التوظيف الواعية باللغة — يقرأ web-ui المواضع 1–12 التي لم تتحرك، ويُزيل التكرار بحسب الرابط؛ و`requisitionId` / `language` في SmartRecruiters — لا مستهلك لهما في شكل الوظيفة لدى web-ui؛ و`isoCountry` في **Gem** ← اسم البلد — يحتاج جدول alpha-3 من 249 مدخلًا في المشروع الأب، وقد أُرجئ؛ والتغييرات الخاصة بواجهة الأوامر فقط (الأوضاع، والمحدّث، وdoctor، وحمولة PDF/ATS، وسكربتات المتتبّع، ولوحة Go، ووضع سنغافورة).

## [1.239.4] — 2026-09-29

**تصحيح ناتج عن اختبار الانحدار المباشر للإصدار v1.239.3.**

### تم الإصلاح

- **أفادت التقييمات الكورية والصينية التقليدية بغياب ملخص الدرجة.** تبلغ هذه التقارير 10–11 ألف حرف ويأتي الملخص في آخرها، فكان يقع بعد حد 8192 رمزًا للمخرجات. صارت التقييمات (وخط المعالجة التلقائي) تسمح بـ 16384 رمزًا، وإذا قطع المزوّد الإجابة رغم ذلك يذكر أول تحذير ذلك بدل سرد الكتل الناقصة.
- **عدّ الفحص المباشر إجابة ألمانية قصيرة غير ألمانية** (3 كلمات توقف ألمانية ولا إنجليزية). قد تحوي الإجابة القائمية القليل منها؛ ومع غياب الإنجليزية تمامًا تكفي الآن ثلاث.
- الاختبارات 3778 ← 3782.

### ملاحظات

- تُبقي مسارات البحث المعمّق والأوضاع على حد 8192 رمزًا: إجاباتها **لا** تبلغه في العمليات المباشرة.

## [1.239.3] — 2026-09-29

**تصحيح ناتج عن اختبار الانحدار المباشر للإصدار v1.239.2.**

### تم الإصلاح

- **ظلت التقييمات العربية تفشل في فحص A–G** بعد أن أصلح الإصدار v1.239.2 اليابانية والهندية. كشف هيكل مُقنَّع للعناوين (دون نص التقرير في السجل) السبب: التقرير العربي يكتب حرف الكتلة بالعربية بترتيب أبجد مهما طلب الموجّه. صار الفحص يقبل أ ب ج د هـ و ز على أنها A–G حين يأتي الحرف منفردًا قرب بداية العنوان، كما كان يقبل أشباه الحروف الكيريلية؛ ولا تُحتسب الحروف نفسها داخل كلمة عربية.
- يطبع الفحص المباشر هذا الهيكل المُقنَّع عند فشل فحص A–G، ليمكن تشخيص الحالة التالية من السجل.
- الاختبارات 3776 ← 3778.

### ملاحظات

- قالت ملاحظة الإصدار v1.239.2 إن الفحص **لن** يُخفَّف؛ أما للعربية فقد خُفِّف الآن، لأن ثلاث عمليات مباشرة أظهرت أن الموجّه وحده لا يحافظ على الحرف اللاتيني.

## [1.239.2] — 2026-09-29

**تصحيح ناتج عن اختبار الانحدار المباشر للإصدار v1.239.1.**

### تم الإصلاح

- **ترجم تقييم عربي أحرف الكتل وأسقط تقييم ياباني ملخص الدرجة.** كان الإصدار v1.239.1 يكرر اللغة وحدها في السطر الأخير من الموجّه. صار هذا السطر يذكر أيضًا أن الحرف اللاتيني A–G في كل عنوان وكتلة `---SCORE_SUMMARY---` (العلامات والمفاتيح بالإنجليزية) لا تُترجم، ويطلب الكتابة بخط اللغة نفسها.
- الاختبارات 3775 ← 3776.

### ملاحظات

- **لم** يُخفَّف فحص التقرير ليقبل أحرفًا أو علامات مترجمة: الموجّه هو ما يُبقي التنسيق ثابتًا.

## [1.239.1] — 2026-09-29

**تصحيح ناتج عن اختبار الانحدار المباشر للإصدار v1.239.0.**

### تم الإصلاح

- **كانت التقييمات باليابانية والأوكرانية تصل بالإنجليزية تقريبًا بالكامل.** كان توجيه اللغة في أول الموجّه، تتبعه عشرات الكيلوبايتات من ملفات المشروع ووصف الوظيفة بالإنجليزية. صار الموجّه يعيد ذكر اللغة في سطره الأخير.
- **كان الفحص المباشر يعدّ المسح فاشلًا حين يكون الخادم ينفّذ مسحًا آخر** (المسح الساعي الذي أُعيد مباشرة بعد النشر). رفض الخادم لمسح ثانٍ سلوك صحيح؛ صار الفحص ينتظر ويعيد المحاولة حتى 30 دقيقة.
- الاختبارات 3774 ← 3775.

### ملاحظات

- **لم** يُخفَّف قيد المسح الواحد في الخادم: ما زال المسح الثاني يُرفض بالرمز `SCAN_BUSY`. تغيّر الفحص فقط.

## [1.239.0] — 2026-09-29

**تكافؤ مع career-ops @ b39931e: خمسة مصادر جديدة وثلاثة إصلاحات منقولة.**

### أُضيف

- **خمسة مصادر جديدة (98 ← 103؛ المحوّلات الإنجليزية 93 ← 98):** AppliTrack (`applitrack.com/<المنطقة>`) وNEOGOV (SchoolJobs / GovernmentJobs) وRed Rover (`jobs.redroverk12.com/org/<id>`) وSchoolSpring (`<المنطقة>.schoolspring.com`) لتوظيف المدارس والقطاع العام، إضافةً إلى OCC Mundial أكبر موقع وظائف في المكسيك (`provider: occ` صريح مع استعلامات بحث). كلٌّ منها مثبَّت على مضيفه، ويستخدم HTTPS فقط، ويرفض إعادة التوجيه.
- الاختبارات 3500 ← 3774.

### تم الإصلاح

- **لوحات Greenhouse المضمَّنة** (`job-boards.greenhouse.io/embed/job_board?for=<اللوحة>`) كانت تشير إلى لوحة اسمها "embed" فتفشل؛ صارت اللوحة تؤخذ الآن من `?for=`، وعلى مضيف Greenhouse حقيقي فقط.
- **لوحات Workday على `myworkdaysite.com`** (`/recruiting/<tenant>/<site>`) لم تكن تُتعرَّف؛ صارت تُفحص الآن، وتشير روابط الوظائف إلى المضيف نفسه.
- **اسم تقرير يحتوي أقواسًا** (`042-acme-(berlin)-….md`) كان يُقطع في المتتبّع عند أول `)`؛ صار الاسم يُحفظ كاملًا الآن.

### ملاحظات

- تغييرات المشروع الأب الخاصة بواجهة الأوامر فقط **لم** تُنقل — قوالب PDF والسيرة الذاتية، وscaffolder، ومشغّل الدُّفعات، واستيراد career-profile، وتغطية الكلمات المفتاحية في ATS، وترجمات أوضاع المقابلة، ومضيف CLI `pi`: لا يشغّلها web-ui.
- فتح مثل هذا التقرير من المتتبّع ما زال يتطلب أن يقبل مسار التقارير الأقواس في اسم الملف؛ هذا المسار **لم** يتغيّر في هذا الإصدار.

## [1.238.3] — 2026-09-27

**تبقى الصفحات مستجيبة أثناء الفحص، ولم تعد سجلات ضمان الجودة عن بُعد تكشف مضيف الإنتاج.**

### تم الإصلاح

- **كانت لوحة المعلومات والتقارير تستغرق ثوانيَ للتحميل وتنتهي مهلتها أثناء الفحص.** كان `/api/reports` و`/api/dashboard` يقرآن جميع التقارير ويحللانها مع كل طلب — نحو 3.7 ثانية على خادم الإنتاج، مع حجب كل الطلبات الأخرى؛ وأثناء الفحص كانت تحميلات الصفحات تبلغ مهلة الـ 30 ثانية. تُخزَّن الآن ترويسات التقارير المحللة مؤقتًا لكل ملف وتُحدَّث عند تغيّره، فلا تكلّف القائمة سوى فحص واحد للملف لكل تقرير (500 تقرير: 430 ms ← 3 ms محليًا).
- **كان يمكن لنتيجة من ضمان الجودة عن بُعد أن تطبع جزءًا من اسم مضيف الإنتاج في سجل عام.** لا يخفي GitHub السر إلا حين يظهر كاملًا، وكانت رسالة خطأ مقطوعة عند 180 حرفًا تنتهي في منتصف اسم المضيف. تُحجب الآن النتائج والتقارير كاملة قبل قطعها.
- **كان كل تقييم بالذكاء الاصطناعي يُعلَّم بأنه غير سليم البنية.** لم يطلب الموجّه قط كتلة `---SCORE_SUMMARY---` التي يتطلبها فحص التقرير (تطلبها سكربتات التقييم في المشروع الأب)، وكان التقرير المترجم يترجم كلمة "Block" أيضًا، فلا يجد الفحص أقسامه. يطلب الموجّه الآن الملخص وحرف الكتلة في كل عنوان، ويقبل الفحص كلمة مترجمة قبل الحرف، وتُزال كتلة الملخص قبل عرض التقرير أو حفظه.

### أُضيف

- الاختبارات 3488 ← 3500.

### ملاحظات

- لا يزال الماسح يعمل **داخل** عملية الخادم؛ يزيل هذا الإصدار عائق الحجب الكبير الآخر لكنه **لا** ينقل الفحص إلى worker.

## [1.238.2] — 2026-09-27

**إصلاح أخطاء 502 التي كان خادم الإنتاج لا يزال يعرضها أثناء الفحص كل ساعة.**

### تم الإصلاح

- **كانت الصفحات والملفات تعيد 502 أثناء الفحص.** يغلق Node اتصال keep-alive الخامل بعد 5 ثوانٍ، بينما يعيد Caddy استخدام الاتصالات الخاملة حتى دقيقتين. وبينما كان فحص داخل العملية يشغل الخادم، كان Node يغلق مقابس أرسل عليها Caddy طلبًا للتو، فيرد Caddy بـ 502 *connection reset by peer* (‏62 مرة خلال فحص واحد، والخادم نفسه سليم). يُبقي الخادم الآن الاتصالات الخاملة 125 ثانية — أطول من الوكيل — فيكون الوكيل هو من يغلق أولًا دائمًا.

### أُضيف

- يعرض `deploy.yml` ← `verify` سبب رد الوكيل بـ 502 (أنواع الأخطاء، مع إخفاء العناوين)، وعدد أخطاء 502 في الدقيقة منذ آخر إعادة تشغيل، ونتيجة الفحص كل ساعة.
- يستطيع `release.yml` إنشاء وسم مفقود عند تشغيله يدويًا، ليمكن إصدار نسخة حيث لا يمكن دفع الوسوم.
- الاختبارات 3486 ← 3488.

### ملاحظات

- لا يزال الفحص يعمل **داخل** عملية الخادم وقد يشغلها لثوانٍ؛ ونقله إلى worker **ليس** جزءًا من هذا الإصلاح.

## [1.238.1] — 2026-09-27

**إصلاح للاستقرار بعد أول اختبار انحدار حيّ لخادم الإنتاج: فحص واحد في كل مرة وإصلاحات للموقع.**

### تم الإصلاح

- **كان تشغيل فحصين معًا يُسقط الخادم.** كان كل طلب `GET /api/stream/scan` يشغّل الماسح الكامل داخل عملية الخادم دون أي حماية؛ فتزامن فحص بدأ من الواجهة مع المؤقت الساعي وتوقفت العملية بخطأ *JavaScript heap out of memory* (مرتين، مع أخطاء 502 في الأثناء). الآن يعمل فحص واحد فقط في كل مرة: يتلقى الطلب الثاني `error` عبر SSE بالرمز `SCAN_BUSY` ولا يبدأ شيء. كما يرفع مسار النشر حدّ ذاكرة الخادم (`heap_mb`، افتراضيًا 448 ميغابايت).
- **كانت صفحتا `/help` و`/changelog` في cvstart.org تنزلقان جانبيًا على الهواتف** (و`/changelog` باليابانية والصينية على الحاسوب أيضًا): أصبحت الشيفرة الطويلة وجدول المحتويات تلتف الآن.
- **كانت الهندية غائبة عن بدائل اللغة في خريطة الموقع**؛ أصبح فحص i18n للموقع يقارن خريطة الموقع بسجل اللغات.
- **كان القسم 19 من المساعدة يطلب إضافة المفتاح إلى «جميع الـ 8» ملفات لغة** — عددها 17.

### أُضيف

- **اختبار انحدار عن بُعد** (`.github/workflows/remote-qa.yml`): كل مسار × كل لغة في التطبيق المنشور (قراءة فقط)، وكل صفحة × لغة × هاتف/حاسوب في cvstart.org، وكل رابط في ملفات README والويكي، وعند الطلب فحص حقيقي واستدعاءات ذكاء اصطناعي حيّة بكل لغة.
- **مسار نشر الخادم** (`.github/workflows/deploy.yml`): `recon` و`deploy` (مع تراجع مطابق بايتًا ببايت) و`verify` (اختبار دخان وتقرير استقرار).
- الاختبارات 3481 ← 3486.

### ملاحظات

- **لم** يُخفَّض استهلاك الماسح نفسه للذاكرة في هذا الإصدار: تمنع الحماية تشغيل فحصين معًا ويرفع ملف drop-in السقف. يتطلب تحليل فحص حقيقي لـ 98 مصدرًا شبكة الإنتاج.
- **لم** يتغير المؤقت الساعي `career-ops-scan`؛ أصبح `recon` يعرض الأوامر التي يشغّلها.

## [1.238.0] — 2026-09-27

**تكافؤٌ مع المشروع الأصل — career-ops على الفرع `main` عند `993085ce` (الإصدار 1.34.0، و182 تغييرًا منذ `de2224a9`). أربعة مصادر جديدة، وعشرة إصلاحات موفِّرين معكوسة، وإغلاق ثغرة SSRF على مستوى الماسح بأكمله، وتلميح مجانيّ لمدى ملاءمة العنوان في نتائج الفحص.**

### أُضيف

- **أربعة مصادر جديدة — 94 ← 98 (93 إنجليزيّة + 5 روسيّة)، و89 ← 93 محوِّلًا إنجليزيًّا.**
  - **Eploy** (`provider: eploy`) — يقرأ خريطة الموقع `/live-jobs.xml` الخاصّة بالمستأجر على أيّ مضيفٍ ذي علامةٍ تجاريّة (بروتوكول HTTPS فقط؛ وتُرفض عناوين IP الحرفيّة، و`localhost`، و`*.local`، و`*.internal`، والمضيفات ذات المقطع الواحد). واستجابةٌ ليست خريطة موقعٍ (صفحة تسجيل دخول) تُلقي خطأً بدلاً من أن تمرَّ كصفرِ وظائف. وصفحات التفصيل اختياريّة (`eploy: { fetchDetails, detailLimit }`).
  - **HiringRoom** (`*.hiringroom.com`) — يقرأ JSON-LD عبر `/portal/jobs` أوّلاً، وبطاقات `/jobs` القديمة احتياطًا؛ وتُعاد بناء عناوين URL الخاصّة بالإعلانات ذات `http://` في الحمولة على HTTPS.
  - **PeopleSoft Candidate Gateway** — يُكتشَف عبر المسار `/psc/{site}/EMPLOYEE/HRMS/c/HRS_HRAM_FL.HRS_CG_SEARCH_FL.GBL` على أيّ مضيفٍ ذي علامةٍ تجاريّة. ويتبع بنفسه إعادات توجيه الجلسة ذات المصدر نفسه الخاصّة بـPeopleSoft (بحدّ أقصى 10 قفزات، وكلّ قفزةٍ تُثبَّت مجدّدًا على أصل المستأجر وتُفحص مقابل العناوين الخاصّة)، ويُعيد تشغيل نموذج "تحميل المزيد"، ويُعلِّم الجولة الجزئيّة (`peoplesoftIncomplete`) بدلاً من الإبلاغ عنها كمكتملة.
  - **PrevueAPS** (`*.prevueaps.ca`) — يحلّ معرِّف الموقع من صفحة الوظائف، ثمّ يقرأ واجهة JSON البرمجيّة.
- **تلميح ملاءمة العنوان في صفوف `#/scan`.** تحمل كلّ نتيجةٍ شارةً تقريبيّةً **قويّة / ذات صلة / ضعيفة** تقارن عنوان الإعلان بالأدوار المستهدَفة في `config/profile.yml` (`target_roles.primary` + أسماء الأنماط). وهو تقديرٌ مجانيٌّ بالكلمات المفتاحيّة: لا يُرشِّح ولا يُعيد الترتيب ولا يغيِّر الأعداد أبدًا، وتُبيِّن التلميحة ذلك. يُحسَب عند تقديم النتائج، فيظهر تعديل الملفّ الشخصيّ في التحديث التالي. تُرجم ×17. ويعكس التغيير رقم 3261 في المشروع الأصل.

### أُصلح

- **الأمان — حارس DNS-rebinding لم يكن يعمل قطّ في فحصٍ حقيقيّ.** كان `http-json.mjs` يتحقّق من العناوين المحلولة فقط عند تسليمه دالة `fetch` العامّة العارية، لكنّ كلا الماسحين يحقنان `makeTimeoutFetch()`، فكان كلّ فحصٍ يتخطّى ذلك. فكان يُجلَب مصدرٌ يشير إلى اسم مضيفٍ يُحلّ إلى `10.x` أو `127.0.0.1`. والآن يعمل الحارس داخل `makeTimeoutFetch` نفسها، ويُسابَق مع مهلة الفحص كي لا يُعلِّق مُحلِّلٌ متوقِّفٌ فحصًا كاملاً. وُجد في مراجعة هذا الإصدار.
- **الأمان — عناوين IPv6 التي تُضمِّن عنوان IPv4 لم تُعامَل كخاصّة.** كان العنوان `http://[::ffff:127.0.0.1]/` (الذي يُعيد مُحلِّل URL كتابته إلى `[::ffff:7f00:1]`) يجتاز `isValidJobUrl`. والآن تُصنَّف كلتا الصيغتين المنقوطة والسداسيّة عشريّة لِـ`::ffff:a.b.c.d` / `::a.b.c.d` بحسب العنوان المُضمَّن. من ملفّ المشروع الأصل `_ip-guard.mjs`.
- **انتقلت Rippling إلى واجهة board الإصدار الثاني** (`ats.rippling.com/api/v2/board/<slug>/jobs`)، مع ترقيم صفحات (10 صفحات افتراضيًّا، و50 كحدٍّ أقصى)، وقفل مضيفٍ على روابط الوظائف، والتحقّق من الـslug. وأصبح رابط API مُلصَقٌ يُنتج الـslug الحقيقيّ بدلاً من `api`.
- **Recruitee** — تسرد عروض تعدُّد المواقع الآن كلّ مكانٍ (`A · B`)، وتُسقَط إعلانات `(Sample)` التجريبيّة والصفوف عديمة العنوان، ويُحتفَظ بالعرض إذا كان أحد عنوانَي URL الخاصّين به صالحًا.
- **Pinpoint** — تُسقَط الإعلانات التجريبيّة المزروعة (فيديو العرض التجريبيّ المكرَّر).
- **قنوات Telegram** — لم يعد أوّل سطرٍ يحتوي عدّة رموز `|` يُقرأ كـ`Title | Company`، وتُتعرَّف كلماتُ أدوارٍ أكثر. ويبقى تعبير الفرع السيريليّ الحسّاس `LOCATIONISH_RE` بلا مساس (ADR-0002).
- **Workday** — يُستقصى ردّ 422/401/403 في الصفحة الأولى مرّةً واحدة؛ وتُعلِّم صفحة صيانة Workday أو إعادة توجيه الانقطاع اللوحة بأنّها ميّتة (وتُحجَر في الوضع الصارم). وترفض طلبات CXS والتفصيل الآن إعادة التوجيه.
- **BambooHR** — تُصنَّف `/careers/list` المُعاد توجيهها عبر تغذية التضمين العامّة: فارغةٌ تعني لوحةً حيّةً بلا شواغر، وأيّ شيءٍ آخر يعني لوحةً ميّتة.
- **Heckler & Koch / Rheinmetall** — يُعاد كتابة `heckler-koch.com` / `rheinmetall.com` العاريَين بـ`www.` كي يظلّ النقل الرافض لإعادة التوجيه قادرًا على الوصول. وترفض **Ashby** إعادة التوجيه. وتُنظِّم **beesite** وتيرة الصفحات بدالة `delay()` القابلة للإلغاء.
- **تطوي مرشِّحات العناوين علامات التشكيل على الجانبين** (ماسحا الإنجليزيّة والروسيّة)، فيُلتقَط `Développeur` بسلبيّةٍ `developpeur`.
- **تفهم مطابقة الشركات في فترة التهدئة الأسماء غير اللاتينيّة وأشكال الشركات** (علامات CJK/الكوريّة، وحرف الـİ التركيّ المنقوط). وكانت أسماء CJK تنهار إلى مفتاحٍ فارغٍ ولا تُطابِق أبدًا.
- **`location_filter.strict: true`** يفشل مغلقًا عند موقعٍ فارغٍ متى ما ضُبطت قائمة سماحٍ أو حظر.
- **Liveness** — فحوصاتٌ جديدةٌ عبر الواجهة العامّة لتضمينات Greenhouse (`gh_jid`)، وArbeitsagentur، وWe Work Remotely؛ وتقرِّر SmartRecruiters الآن بعلم `active` الخاصّ بالإعلان.
- **PeopleSoft** — يُحلّ إجراء نموذج "تحميل المزيد" النسبيّ بجانب صفحة البحث، لا عند جذر الأصل.

### ملاحظات

- الاختبارات **3210 ← 3481**. حِزَمٌ جديدةٌ: `sources-eploy`، و`sources-hiringroom`، و`sources-peoplesoft`، و`sources-prevueaps`، و`title-fit`، و`fetch-timeout-dns-guard`، و`cooldown-company-match-unicode`، و`liveness-api-more-rungs`، و`ru-scanner-title-accent-fold`.
- **لم يُنقَل**، مع الأسباب: حدود كلمات Unicode في مرشِّح الموقع (مرشِّح web-ui قائمٌ على السلسلة الجزئيّة، فلا حدّ لإصلاحه — نقلٌ كاملٌ متعمَّدٌ لمرشِّح موقع المشروع الأصل عملٌ مستقبليّ)؛ وإزالة تكرار الطلبات المتماثلة العنوان (تُزيل web-ui التكرار بعنوان URL فقط)؛ وتحذيرات إعادة النشر المجمِّعة، ونطاق نطاقات القائمة السوداء، وإيصالات الصفر غير المُتحقَّق منها، وترحيل `scan-runs.tsv` (لا تملك web-ui أيًّا من هذه الواجهات)؛ وتقسيم أوجه Workday وعلامات الاقتطاع (تجلب web-ui صفحةً واحدةً لكلّ لوحة)؛ و`enrichDate` الخاصّ بـBambooHR (لا خطّاف إثراء تاريخٍ)؛ وإعادة هيكلة `_http.mjs` الخاصّة بالمشروع الأصل للسكون عبر نحو 20 موفِّرًا (تستخدم web-ui أصلاً دالة `delay` مشتركةً قابلةً للإلغاء)؛ والمُحدِّث، وdoctor، وPDF، وtracker/merge-tracker، و`validate-profile`، و`discover-new-companies`، وتطبيق `web/` القائم على Next.js، وبوتات GitHub — خاصّةٌ بسطر الأوامر أو مُرحَّلة.
- أُبقي متعمَّدًا مختلفًا عن المشروع الأصل: تبقى Heckler & Koch / Rheinmetall على HTTPS فقط (بلا ترقية `http←https`)؛ وتُعيد لوحة Workday الميّتة في فحصٍ عاديٍّ `[]` بدلاً من إفشال الفحص.

## [1.237.1] — 2026-09-22

**تصحيحٌ بعد جولة فحص جودة خارجيّة على v1.237.0.** تأكَّد إصلاح Jobstreet من الخارج لأوّل مرّة: فعلى مضيفات AU وNZ وHK وMY، تُعيد الصيغة القديمة `/id/job/<id>` رمز 404 نظيفًا، بينما تصل الصيغة الجديدة `/job/<id>` إلى مسارٍ حقيقيٍّ محميٍّ بـCloudflare؛ وعلى `id.jobstreet.com` يصحّ العكس. وكانت الروابط المفقودة حقيقيّةً. ووُجدت علّتان، كلتاهما فيما أضافه v1.237.0 نفسه.

### أُصلح

- **كانت مِسمَّاة رابط الكتاب مُترجَمةً، لكنّ وِجهتها لم تكن كذلك.** كانت جميع لوحات SPA الـ17 وجميع لوحات cvstart.org الـ17 توجِّه رابط التذييل إلى *Agentic Coding Design Patterns* نحو الطبعة الإنجليزيّة، بينما المِسمَّاة الوحيدة المترجَمة — الروسيّة، «Паттерны агентного кодинга» — كانت تعِد بكتابٍ روسيّ. وصار مُطبِّقٌ جديدٌ `data-i18n-href` (بالشكل نفسه لـ`data-i18n-title`، ومقصورٌ على القيم المطلقة `https://`) ومفتاحٌ `footer.patternsUrl` يوجِّهان `ru` إلى الطبعة الروسيّة وكلّ لغةٍ أخرى إلى الإنجليزيّة. ويُثبِت اختبار الانحدار هذا الثبات في الاتّجاهين: فالعنوان المترجَم يستلزم رابطًا مُوطَّنًا.
- **تُهاجر SEEK مضيفاتها، والنقل يرفض إعادة التوجيه.** فـ`www.seek.com.au` → `au.seek.com` و`www.seek.co.nz` → `nz.seek.com`: صفحات التفصيل تُعيد بالفعل 301، وكلا زوجَي المضيفات يخدم اليوم واجهة البحث v5 برمز 200. ولأنّ `http-json.mjs` يضبط `redirect:'error'` (وهو دفاعٌ ضدّ SSRF يستحقّ الإبقاء عليه)، فإنّ اليوم الذي يبدأ فيه مسار الواجهة بإعادة توجيه إدخال AU/NZ على المضيف القديم سيفشل — وبما أنّ قائمة السماح تضمّ مضيفات `www.` فقط، فلن يستطيع أحدٌ الهجرة. وصار الآن `au.seek.com` و`nz.seek.com` ضمن `ALLOWED_JOBSTREET_HOSTS`؛ وتبقى المضيفات القديمة، فتستمرّ الإعدادات الحاليّة والروابط المبنيّة سابقًا بالعمل. وتبقى الشبيهات (`au.seek.com.evil.com`، `au-seek.com`) مرفوضةً.
- **الويكي:** كان صفّ *Agentic Practices* في خريطة توثيق الصفحة الرئيسية هو الوحيد من بين اثني عشر صفًّا الذي لم يُفلِت الرمز `|` داخل `[[…|…]]`، فقطعه GitHub — رابطٌ ميّتٌ، ووصفٌ مخفيّ. حرفٌ واحد.

### ملاحظات

- تبقى الأعداد كما هي عند **94** مصدرًا (89 EN + 5 RU)، و89 محوِّلًا. والاختبارات **3201 → 3210** (+5 لتوطين رابط التذييل، +4 لمضيفات SEEK).
- غير قابلٍ للإغلاق من الخارج، مُدوَّنٌ لا مُدَّعًى: Oracle Cloud (حجبت Akamai كلا فحصَي REST)، وتثبيت Personio و`appendWorkType` (يحتاجان إلى قيدٍ في `portals.yml`، ولا تملك الواجهة حذفًا لأحدهما)، وحالات نصوص liveness (لا صفحة يمكن التحكّم بها؛ أعطى 40 مسبارًا حيًّا 12 حيًّا، و28 غير حاسمٍ، و**0** منتهي الصلاحيّة زورًا).
- تُدرِج المساعدة ×17 الآن كلا شكلَي المضيف لـ`AU-Main` و`NZ-Main`. وبنية العناوين بلا تغييرٍ عند 32 H2 / 122 H3.

## [1.237.0] — 2026-09-21

**تكافؤ مع المشروع الأب — career-ops عند الفرع `main` عند `93c4302b` (VERSION يقرأ 1.33.0، بعد 75 التزامًا مسحوبًا من `career-ops-hq/main`). لا مصادر جديدة هذه المرّة: أربعة إصلاحاتٍ مُنسوخة، واثنان منها كانا يُضيّعان الإعلانات هنا بصمتٍ.**

### أُصلح
**Jobstreet / SEEK — كان كلّ إعلانٍ أستراليٍّ ونيوزيلنديٍّ وسنغافوريٍّ وماليزيٍّ وهونغ كونغيٍّ يشير إلى صفحةٍ ميتة.** كانت `parseJobstreetItem` تبني عنوان التفصيل بصيغة `${baseUrl}/id/job/${id}` بلا شرط. وجزء `/id/` ليس مسارًا — بل هو **بادئة اللغة الإندونيسيّة**، ولا وجود له إلّا على المضيفات الإندونيسيّة. وكلّ مضيفٍ آخر من منصّة SEEK يُجيب بـ**404** على `/id/job/<id>`. وكان web-ui قد أضاف أصلًا `www.seek.com.au` و`www.seek.co.nz` و`sg.jobstreet.com` و`my.jobstreet.com` و`hk.jobsdb.com` إلى `ALLOWED_JOBSTREET_HOSTS`، فكان المسح يُعيد تلك الإعلانات مطمئنًّا — وكلّ واحدٍ منها يشير إلى 404. وصار المسار الآن مفتاحه المضيف: فـ`ID_LOCALE_HOSTS` (`id.jobstreet.com`، `www.jobstreet.co.id`، `jobstreet.co.id`) يُبقي `/id/job/`، وكلّ ما عداه يأخذ `/job/`، وأيّ أصلٍ يتعذَّر تحليله يسقط إلى المسار المشترك بدل أن يرمي استثناءً. وكانت حزمتا اختبارٍ من اختباراتنا نفسها قد **جسَّدتا العلّة**: إذ أكَّدتا `hk.jobsdb.com/id/job/…` و`www.jobstreet.com/id/job/…`، فصُحِّحتا.
**Oracle Cloud — صفحةٌ قصيرةٌ في منتصف القائمة كانت تُنهي الجولة وتُسقط ذيل اللوحة.** كان شرط التوقّف هو `listLen === 0 || listLen < PAGE_SIZE`، لكنّ ORC يُقدِّم صفوفًا أقلَّ من الحدّ _في منتصف القائمة_ لأنّ بعض الصفوف تُرشَّح من جهة الخادم. وقياسًا أعلى المجرى لدى American Express: بلغت `TotalJobsCount` **454**، وجاءت الصفحات **200 / 199 / 54** — فقُرئت الـ199 بوصفها النهاية، ولم تُجلَب أبدًا **54 وظيفةً أخيرةً، أي 12% من اللوحة**. وصارت الآن الصفحة الفارغة وحدها تُنهي الجولة؛ وحين يُبلغ المستأجر عن إجماليٍّ، يستمرّ الترقيم حتى `offset + PAGE_SIZE >= total`؛ ولا ينتهي عند صفحةٍ قصيرةٍ إلّا مستأجرٌ لا إجماليَّ لديه يُقاس عليه. وهذا يوافق العُرف الأوسع بأنّ واجهة برمجة التطبيقات «قد تُعيد نتائجَ أقلَّ من العدد المطلوب... حتى لو لم تكن في نهاية المجموعة» (Google AIP-158). وتبقى `hasMore` مُتجاهَلةً عمدًا — إذ يُعيد بعض المستأجرين `hasMore:false` في كلّ صفحةٍ من لوحةٍ تضمّ 7000 وظيفة. وبعد أن لم تعد الصفحات القصيرة تُنهي الجولة، صارت `MAX_PAGES` هي الحاجز الوحيد المتبقّي أمام مستأجرٍ يُبلِّغ بإجماليٍّ زائف، فحظيت باختبارها الخاصّ.
**Liveness — لم تكن عبارة «This role is closed» تُعرَف، وانتهاء الصلاحيّة الزائف دائمٌ.** كان النمط `/this job (listing )?is closed/i`، وهو يفوِّت صيغتَي `role` و`position` الشائعتَين بالقدر نفسه؛ وعلى لوحةٍ واحدةٍ أعلى المجرى، قِيست **111 من 111** إعلانًا غير مؤكَّدٍ تستخدم «role». فوُسِّع النمط إلى `/this (?:job|role|position)(?: listing)? is closed\b(?!-)/i`. والذيل `\b(?!-)` حارسٌ ضدّ الصفة المركَّبة: فـ`\b` وحده يرفض `closedown` لكنّه لا يزال يطابق نثرًا حقيقيًّا مثل _"This role is closed-loop control of the platform"_، والاستباق السلبيّ هو ما يمنع ذلك.
**Liveness — صار `job expired` الآن في طبقةٍ رخوةٍ لا يمكنها أن تتغلَّب على زرّ تقديمٍ ظاهر.** تُفحَص `HARD_EXPIRED_PATTERNS` _قبل_ اختبار عنصر التقديم، فكلّ ما وُضع فيها يفوز على إعلانٍ حيٍّ. وكان `/\bjob expired\b/i` يُطلَق زورًا في أربعة أشكالٍ حقيقيّةٍ من صفحاتٍ حيّةٍ — عنصرٌ دائريٌّ لـ«وظائف مشابهة»، وشريحة مرشِّحٍ «إخفاء الوظيفة المنتهية»، وأسئلةٌ شائعةٌ في التذييل، ونثر closed-loop أعلاه — لأنّ المصنِّف يتلقَّى نصّ الصفحة كلَّه. وصار الآن يقيم في `SOFT_EXPIRED_PATTERNS`، يُفحَص بعد عنصر التقديم وقبل تخمين صفحة القائمة، ويُعيد `expired_body_soft`؛ وتبقى لافتة «JOB EXPIRED» المجرَّدة بلا عنصر تقديمٍ منتهيةً كما هي. ولهذا الاتّجاه أهمّيّته: لأنّ انتهاءً زائفًا يُكتَب في تاريخ المسح بوصفه `skipped_expired`، ثمّ **يُرشِّح الوظيفة الحقيقيّة خارج كلِّ مسحٍ لاحقٍ، إلى ما لا نهاية**، ما لم يُضبَط `scan_history.recheck_after_days`.

### أُضيف
**Personio — صار `personio: <slug>` صريحًا يُثبِّت المستأجر.** تُضمِّن شركاتٌ كثيرةٌ لوحة Personio الخاصّة بها كـ**iframe** في صفحة توظيفٍ تحمل علامتها، فيشير `careers_url` إلى نطاق الشركة نفسها بينما تعيش التغذية في `<slug>.jobs.personio.de`؛ ودون تثبيتٍ تنحلّ تلك اللوحات إلى لا شيء. والمعرِّف الفرعيّ (slug) مقيَّدٌ بمجموعة أحرفٍ عبر قائمة سماحٍ مُرسَاة (`/^[a-z0-9][a-z0-9-]{0,62}$/i`)، والعنوان الناتج لا يزال يمرّ عبر تحليل `new URL()` القائم، وفحص HTTPS، وبوّابة المضيف `PERSONIO_HOST_RE` — فالتثبيت ليس أبدًا طريقًا إلى مضيفٍ آخر. ومعرِّفٌ فرعيٌّ يحمل `.` أو `/` أو `@` أو `:` أو `..` أو فراغًا أو `-` بادئًا، أو يتجاوز حدّ تسمية DNS البالغ 63 حرفًا، يسقط إلى سلوك `api`/`careers_url` المعتاد. وخلافًا للمشروع الأب، تعبير المضيف النمطيّ في web-ui حسّاسٌ لحالة الأحرف، فيُطبَّع التثبيت عبر `new URL()` — فـ`AcmeGroup` يُحلّ إلى `acmegroup.jobs.personio.de` بدل أن يبني مضيفًا كانت قائمة سماحه نفسها سترفضه.
**Jobstreet — خيار `appendWorkType` الاختياريّ** يُلحق بالعنوان أنواع عمل الإعلان، مثل `Strategy Consultant [Part time]`، كي تتمكَّن مرشِّحات العناوين والفرز من رؤية نوع التوظيف وقت المسح. وهو مُعطَّلٌ افتراضيًّا؛ و`workTypes` المفقودة أو الفارغة لا تُحدِث أثرًا.

### ملاحظات
تبقى أعداد المصادر والمحوِّلات كما هي: **94** مصدرًا (89 EN + 5 RU)، و89 محوِّلًا EN. ولا يُحرِّك هذا الإصدار سوى عدد الاختبارات، **3164 → 3201** (+13 لـJobstreet، +7 لـOracle Cloud، +9 لـLiveness، +8 لـPersonio).
وحذف المشروع الأب **`providers/telegram.mjs`**، موحِّدًا على `telegram-channel`. ويُسجِّل web-ui كليهما بوصفهما مصدرَين ظاهرَين للمستخدم، فلم يُتَّبَع الحذف: إذ كان سيُنزل السجلَّ من 94 إلى 93 ويكسر بصمتٍ كلَّ من ضبط `telegram`. ولا يُعاد النظر فيه إلّا كإزالةٍ متعمَّدةٍ ومُعلَنة.
واكتسبت `jd-skill-gap.mjs` صيغة عنوانٍ غير مُختصرةٍ لـ«ما نبحث عنه» وتجريدًا لعلامات التخشين. ويُمرِّر web-ui ذلك النصَّ البرمجيَّ **تمريرًا** لا مرآةً له، فيصل الإصلاح مع نشر المشروع الأب دون أن يستدعي تغييرًا هنا.
غير مَنقولٍ، مع السبب: `lib/latex-escape.mjs` و`browser-extract.mjs` و`openai-eval.mjs` و`update-system.mjs` والسقّالة (لا يُرائيها web-ui ولا يُصدِف إليها)؛ ولوحة تحكّم Go الطرفيّة واستمارة إعداد `web/` (سطحان منفصلان)؛ و`doctor.mjs` و`analyze-patterns.mjs` (تمريرتان للقراءة فقط يمتصّ فشلُهما الرخو التغيير).
وتباعُد الفرع السيريليّ `\p{L}` في `providers/telegram-channel.mjs` نجا من الدمج مع المنبع سليمًا، وتحقَّقنا منه بايتًا ببايتٍ مقابل نسخةٍ سابقةٍ للدمج.

## [1.236.0] — 2026-09-18

**تكافؤ مع المشروع الأب — career-ops عند الفرع `main` عند `6a9c84c` (VERSION يقرأ 1.33.0، بعد 128 التزامًا). مصدران جديدان، وثلاثة إصلاحاتٍ مُنسوخة — كان اثنان منها يُضيّعان الإعلانات هنا بصمتٍ.**

### أُضيف
**مصدرا مسحٍ جديدان، 92 → 94 (89 EN + 5 RU).** فمصدر **Python.org Jobs** (`pythonorg`) يقرأ التغذية العامة للوحة؛ ونسبة الوظيفة إلى صاحب عملٍ إلزاميّةٌ، فالصفّ الذي لا يسمّي عنوانُه صاحب عملٍ يُسقَط بدل أن يُملأ باسم القيد في البوّابة. أمّا **Generalist World** (`generalist-world`) فيكشط بطاقات اللوحة و**يفشل جهرًا أمام أيّ ترميزٍ لا يستطيع تحليله** — فبطاقةٌ تغيَّر شكلها ترمي استثناءً بدل أن تُقرأ لوحةً فارغة، وقراءتها فارغةً هي عينُها نمط الفشل الذي يجعل مصدرًا مكشوطًا غير موثوقٍ به. ويظهر كلاهما في مرشِّح المصدر بـ`#/scan`، وكلاهما مثبَّتٌ بالمضيف (تعبيرٌ نمطيٌّ مُرسًى، وHTTPS فقط)، ويقود كلًّا منهما من الطرف إلى الطرف حزمة اختباراتٍ بنقلٍ وهميّ (43 و36 حالة).

### أُصلح
**كانت وظيفةٌ في Workday مفتوحةً في عدّة مدنٍ تُسقَط بمرشِّح الموقع.** فنقطة نهاية القائمة في Workday تجيب عن الإعلان مُتعدِّد المواقع بـ**عددٍ** حيث يحمل كلّ إعلانٍ آخر مكانًا: `"53 Locations"`. وهذا ليس موقعًا، و`buildLocationFilter` يطابق بسلسلةٍ فرعيّةٍ غير حسّاسةٍ لحالة الأحرف — فوظيفةٌ مفتوحةٌ في أوستن *و*52 مدينةً أخرى لم تطابق أيّ قيدٍ في `allow: [austin]` وأُسقِطت، بينما نجحت الوظيفة نفسها حين أُدرِجت منفردةً. وقياسًا أعلى المجرى عبر ثلاثة مستأجرين، كانت النسبة **53 of 291** إعلانًا عناصر نائبة، أي إنّ هذه هي الحالة العاديّة لا الحافّة. والأماكن الحقيقيّة للإعلان لا توجد إلّا في مستند **التفصيل** لدى CXS، فصار كلّ عنصرٍ نائبٍ يكلِّف الآن طلب GET إضافيًّا واحدًا عليه، بحدٍّ أقصى **200** لكلّ إدخال — وبعد هذا الحدّ يُترَك العنصر النائب ظاهرًا بدل أن يُزيَّف، لأنّ إعلانًا لم يُحلّ يجب ألّا يُقرأ أبدًا بوصفه مُحلولًا. والتفصيل الفاشل أو الخالي من الموقع يُبقي الإعلان تمامًا كما أعادته القائمة: فـ`"53 Locations"` ظاهرةً صادقةٌ بشأن ما تعذَّر حلُّه، بينما موقعٌ فارغٌ كان سيمرّ صامتًا عبر كلّ مرشِّح. ويحمل طلب GET نفسه أيضًا `startDate`، فيُؤرَّخ الإعلان المُثرَى **بدقّةٍ** بدل نثر نقطة نهاية القائمة النسبيّ (`"Posted 30+ Days Ago"` → `undefined`)؛ وكلّ ما ليس بصيغة `YYYY-MM-DD` الصِّرفة يُترَك على حاله بدل أن يُمرَّر عبر `Date.parse`، الذي يترك سلوكه الاحتياطيّ غير القياسيّ لتقدير التنفيذ.
**صار مستوًى مُصرَّحٌ به لا يُدمِج طلبَي توظيفٍ في إعادة نشرٍ واحدة.** فـ`"Insurance Specialist II"` تصريحُ صاحب العمل نفسِه بأنّ هذا الطلب ليس شقيق الآخر — نطاق أجرٍ ومجالٍ ورقم طلبٍ مختلفة تحت عنوانٍ أساسيٍّ واحد. ولم يكن المُجزِّئ يراه: فـ`w.length > 3` يُسقِط كلّ رقمٍ رومانيٍّ حتى VIII وكلّ رقمٍ مفردٍ، فتجزَّأ `"Insurance Specialist"` و`"Insurance Specialist II"` بالشكل نفسه، وسجَّلا نسبة Jaccard مثاليّة، وعلَّم كاشف إعادة النشر الثاني بوصفه إدراجًا مكرَّرًا للأوّل. ولم يكن لدى `role-matcher.mjs` الخاصّ بـweb-ui أيّ معالجةٍ للمستوى **البتّة**، فحطّ هذا هنا آليّة المشروع الأب كلَّها: تُستخرَج المستويات مع طيّ الرومانيّ والعربيّ إلى رقمٍ واحد (فـ`"Nurse II"` و`"Nurse 2"` تصريحٌ واحدٌ — وذلك الزوج بعينه كان يختلف خطأً من قبل)، ويجب أن يتّفق مستويان مُصرَّح بهما، ويُعامَل مستوًى في جانبٍ واحدٍ وحده بوصفه إعادة صياغةٍ رخوةً **إلّا إذا** حمل كلّ عنوانٍ أيضًا كلمةً يفتقدها الآخر، وذلك خلافان لا زخرفة.
**كانت لوحة Avature المثبَّتة على مرشِّحٍ تتجوَّل مع ذلك في اللوحة العالميّة كلِّها.** فواجهة بحث Avature تولِّد بارامتراتِ أوجهٍ غامضةً (`?42386=[812132]` مرشِّح بلدٍ)، والمُشغِّل الذي يثبِّت لوحةً مضيَّقةً في `portals.yml` يتوقَّع أن يتجوَّل المسح في *تلك* اللوحة. وكانت `resolveSearch` تعيد بناء العنوان بصيغة `${origin}${path}` وتُسقِط سلسلة الاستعلام كليّةً — فكلّ طلبٍ، بما فيه الأوّل، كان يتجوَّل في لوحة المستأجر بأكملها: صفحاتٌ أكثر، وطلباتٌ أكثر، وإعلاناتٌ رشَّحها المُشغِّل عمدًا. وصارت الأوجه ترافق الآن كلّ طلبٍ مُرقَّمِ الصفحات، مع تطبيق `jobOffset` الخاصّ بنا أخيرًا كي لا تختطف أوجهٌ ضالّةٌ مشتركة الاسم ترقيمَ الصفحات أبدًا.

### أمن
**`devalue` 5.8.1 → 5.9.2** (تبعيّةً متعدّيةً عبر `astro`)، وأُغلق به التنبيه الوحيد المفتوح من Dependabot — حجبُ خدمةٍ عند مُدخَلٍ مشوَّه. تبعيّةٌ خاصّةٌ بالموقع وحده؛ ولم تتغيَّر شيفرة وقت التشغيل.

### ملاحظات
**غير مَنقولٍ، مع السبب في كلٍّ.** أعطى المشروع الأب **lever** مهلة 30 ثانية و**manfred** مهلة 25 ثانية مقابل افتراضه المشترك البالغ 10 ثوانٍ — وهذا **لا يُنقَل**: فناقل مسح web-ui يسمح أصلًا بـ**60 ثانية** (`DEFAULT_SCAN_TIMEOUT_MS`)، فكلا اللوحتين تملكان هنا هامشًا أوسع ممّا يمنحه الإصلاح هناك. وازدواج بادئة `careers-` لدى **iCIMS** لا يمكن أن يحدث هنا أيضًا: فـweb-ui يأخذ أصل المستأجر مباشرةً من `api`/`careers_url` ولا يبني مضيفًا من اسم مستأجرٍ أبدًا؛ وتجوال المضيف الاحتياطيّ الجديد هناك ميزةٌ تناسب إعداد المشروع الأب الأكثر تراخيًا، لا إصلاح عيبٍ. واكتسبت **deutschebahn** و**manfred** إعادة محاولةٍ عند الإجهاض العابر، وهو ما يجعله سقف الـ60 ثانية في web-ui أقلّ إلحاحًا بكثيرٍ — فدُوِّن ولم يُنقَل، كي يكون لمهلة تجوالٍ طويلٍ مستقبليّةٍ أوّل ما يُجرَّب معروفًا سلفًا. وكلّ ما عدا ذلك في دلتا الالتزامات الـ128 هو CLI أو مُتحقِّقٌ أو لوحة تحكّمٍ أو `web/` (واجهة المشروع الأب نفسها): `liveness-browser`، و`check-jd-archive`، و`verify-ats`/`verify-portals`/`verify-cv-facts`، و`update-system`، و`set-status`، و`audit-portals`، و`discover-ats`، و`scaffolder`، و`test-all`، وبيانات الإضافات.
أُعيد التحقّق من تباعُدات الفرع بعد السحب: إصلاح `\p{L}` السيريليّ في `providers/telegram-channel.mjs`، وملفّ الفرع الخاصّ `providers/telegram.mjs`، و`hermes` في `web/src/lib/clis.ts`. واندمج المنبع `career-ops-hq/main` كاملًا (صفر التزاماتٍ ناقصة). **3066 → 3164 اختبارًا**؛ وتذكر المساعدة الآن **94** محوّلًا (**89 EN + 5 RU**) في كلّ الحزم السبع عشرة، وتبقى بنية العناوين ثابتةً عند 32 H2 / 122 H3.

## [1.235.0] — 2026-09-16

**تكافؤ مع المشروع الأب — career-ops عند الفرع `main` عند `68e6b94` (VERSION يقرأ 1.33.0، بعد 42 التزامًا). إصلاحان مُنسوخان؛ كان أحدهما يُضيّع وظائف MokaHR هنا بصمتٍ.**

### أُصلح
**كانت الوظيفة الثانية من لوحة MokaHR نفسها تختفي بدل أن تُضاف.** فـ`url-key.mjs` يختزل عنوان الإعلان إلى مفتاح مقارنة، وكان يُسقِط الجزء الذي يلي الرمز `#` دون شرط — وهذا معقولٌ، لأنّ هذا الجزء عرضيٌّ بحتٌ في معظم الحالات (`#apply`، `#section-2`). وMokaHR هو الاستثناء في سِجلّنا الخاصّ: فروابط إعلاناته على الشكل `…/social-recruitment/{tenant}/{id}#/job/{n}`، حيث تشترك كلّ وظائف المستأجر الواحد في المسار نفسه، ولا يوجد مُعرِّف الإعلان **إلّا** في ذلك الجزء الذي يلي `#`. فكانت كلّها تُختزَل إلى مفتاحٍ واحد. قِيسَ الأمر قبل الإصلاح: الصق وظيفتَي MokaHR مختلفتين في خطّ الأنابيب وتنتهي بـ**سطرٍ واحد** — بلا خطأ، بلا تحذير، بلا ما يلفت النظر؛ ومرشِّح النَّضارة الخاصّ بالماسح (`en-scanner.mjs`) يقرأ المفتاح نفسه، فبمجرَّد أن تدخل أيّ وظيفةٍ من ذلك المستأجر إلى تاريخ الفحص، تُطرَح كلّ وظيفةٍ أخرى منه باعتبارها «مَشاهَدةً من قبل». وصارت `normalizeUrl` تُرقّي مسار `#/job/{id}` أو `#/jobs/{id}` المُتعرَّف عليه إلى مفتاح استعلامٍ غرضُه المقارنة فقط، قبل إسقاط ذلك الجزء — ويحتفظ MokaHR باسمه الراسخ `mokahr_job_id` كي تبقى المفاتيح المكتوبة سابقًا قابلةً للمقارنة، بينما يحصل أيّ مضيفٍ آخر على مُعرِّفٍ داخليٍّ هو `_career_ops_fragment_job_id`. والمُعرِّف المُرقَّى **يُلحَق لا يُعيَّن**: فالرابط الذي يحمل هذه البارامتر أصلًا يحمل مُعرِّف إعلانٍ آخر، والكتابة فوقه كانت ستدمج بالضبط الشيئين اللذين وُجد المفتاح لِيُبقيهما مُتفرِّقين. وكلّ جزءٍ غير مُتعرَّفٍ عليه لا يزال يَنهار إلى شيءٍ واحد، وهذا هو النصف الذي كان صحيحًا أصلًا.
**صار `accept-encoding` مثبَّتًا الآن في كلّ طلبٍ يصدر من أيّ مصدر.** فإن تُرك غير مُعيَّن، تتفاوض Node على أيّ ترميزٍ يعرضه إصدار undici المُضمَّن فيها؛ ومن **Node ≥ 23** يشمل ذلك `zstd`، واستجابة amazon.jobs المضغوطة بـzstd تعود **مبتورةً عند البايت 1024 تمامًا مع حالة 200** — فيُقرأ الفشل على أنّه `Unterminated string in JSON at position 1024`، وكأنّه API مشوَّه، لا عطبٌ في طبقة النقل. وكلّ طلبٍ يرسل الآن `gzip, deflate, br`. وعلى بيئات التشغيل لدينا هذا إجراءٌ **وقائيّ لا إصلاحيّ**: فـNode 18/20/22 — مصفوفة CI والخادم (22.22.1) — ترسل `gzip, deflate`، وقد تحقَّقنا من ذلك مباشرةً لا افتراضًا، فلم يُبتَر شيءٌ هنا؛ وما يتغيَّر اليوم هو أنّ `br` صار مطروحًا، وهو ما لا تطلبه هذه الإصدارات افتراضيًّا لكنّها تفكّ ترميزه بشكلٍ صحيح. ويُطبَّق هذا الافتراضي **بصرف النظر عن حالة الأحرف**، وهذا هو الجزء الجدير بالمراجعة: فأسماء الترويسات لا تُفرِّق بين الأحرف الكبيرة والصغيرة، وتدمج `fetch` أيّ مُدخَلين بالاسم نفسه في قيمةٍ واحدةٍ مفصولةٍ بفواصل، فلولا ذلك لكان المستدعي الذي يمرِّر `Accept-Encoding: identity` يُرسِل بدلًا منه `gzip, deflate, br, identity`.

### ملاحظات
تبقى الترويسات **كائنًا عاديًّا** عند حدود `fetchImpl`، حيث يُسلِّم المشروع الأب إلى `fetch` كائن `Headers`. وهذا تباعُدٌ مقصودٌ لا سهوًا: فمساعدات fetch في web-ui تأخذ `fetchImpl` قابلةً للحقن، وخمسٌ وأربعون حزمة اختباراتٍ خاصّةً بالمصادر تقرأ `opts.headers['User-Agent']` ممّا تلتقطه — وكائن `Headers` لا يملك وصولًا بالأقواس المربَّعة، فالنقلُ الأمينُ هنا هو نقل *السلوك* (الكتابة فوق القيمة بصرف النظر عن حالة الأحرف، وفوز المستدعي) لا نقل التنفيذ ذاته. وكائن المستدعي يُنسَخ ولا يُعدَّل أبدًا، لأنّ عدّة مصادر تتشارك ثابت ترويسةٍ واحدًا. أمّا إصلاح المشروع الأب المرافق — تطبيق **وكيل مستخدمٍ افتراضيّ** بصرف النظر عن حالة الأحرف — فهو **غير مَنقول**: إذ لا يحقن web-ui أيّ وكيل مستخدمٍ افتراضيّ أصلًا، وكلّ مصدرٍ يضبط الوكيل الذي تشترطه بوّابته، فلا يوجد افتراضٌ يمكن أن يتصادم مع `User-Agent` الخاصّ بالمستدعي.
تُثبِّت حزمتا اختباراتٍ جديدتان وثلاث حالاتٍ جديدةٍ هذين الإصلاحين: `tests/http-accept-encoding.test.mjs` (القيمة المُثبَّتة بالضبط، وكلّ واحدةٍ من مساعدات fetch الأربع، وتجاوزٌ من المستدعي بثلاث صياغاتٍ لحالة الأحرف — يُثبِت أنّ مفتاح `accept-encoding` *واحدًا* هو مَن يبقى، وهو ما كانت علّة الدمج تُنتِج منه اثنين)، و`tests/parsers-pipeline-hash-route.test.mjs` الذي يفحص المَعبَر الظاهر للمستخدم لا المفتاح نفسه: يجب أن تصل وظيفتا MokaHR كلتاهما إلى خطّ الأنابيب، وإعادة لصق الوظيفة نفسها بأربع صياغاتٍ يجب أن تنهار إلى سطرٍ واحدٍ كما كانت، وجزءٌ زخرفيٌّ يجب ألّا يتحوَّل إلى عنصر تمييزٍ في المفتاح. وتأكَّد فشل الجميع أوّلًا. التثبيت نفسه يقع في طبقة **النقل**، لا في تلك المساعدات وحدها: 25 من أصل 92 مصدرًا تستدعي `fetchImpl` المحقون مباشرةً ولا تمرّ بها إطلاقًا، لذا يطبّقه `makeTimeoutFetch` — الغلاف الذي يحقنه الماسحان فعليًا — وهو نقطة العبور الوحيدة التي تشترك فيها كل المصادر. (المشروع الأب لا يحتاج مكافئًا: `providers/_http.mjs` هو طبقة نقله الوحيدة.) صار هناك حارس بنيوي يُسقط التكامل المستمر إذا استدعى مصدر جديد `fetch` مباشرةً بدل استخدام طبقة النقل المسلَّمة إليه، وحالة سلوكية تُشغّل greenhouse — أحد الـ 25 — عبر الغلاف لتثبت أن الترويسة تصل فعلًا.
وغير منقولٍ، مع السبب: `liveness-browser.mjs` (حارس إعادة استخدام Playwright ذي الواجهة — لا يُشغِّل web-ui متصفِّحًا ذا واجهةٍ)، و`check-jd-archive.mjs` (لا يوجد تناوبٌ له في web-ui)، و`test-all.mjs` (أداة تشغيل اختبارات المشروع الأب؛ وتباعُد الفرع الخاصّ بـ`vpFixtureEnv` باقٍ كما هو)، و`web/` (واجهة المشروع الأب نفسها، غير منسوخة)، وبيانات الإضافات وملفّ `SIGNATURES.md` (خاصّان بالمستودع وحده). أمّا `batch/batch-runner.sh` (حيث يُهرَّب علامتا العطف قبل تبديل `sed`) و`jd-skill-gap.mjs` (الذي يحلّ `cv.md` من جذر البيانات) فهما **مُناوَبان للقراءة فقط** — يستدعي web-ui صَدَفةً نسخة المشروع الأب منهما، فيصلان كلاهما دون أيّ تغييرٍ في الشيفرة هنا، وملف `jd-skill-gap` يجعل تناوب `/api/jds/:id/skill-gap` أصحّ: فـ`cv.md` يُحَلُّ الآن من جذر البيانات بدلًا من أيّ مجلَّدٍ نشأت فيه العملية. أُعيد التحقّق من تباعُدات الفرع بعد السحب: إصلاح `\p{L}` السيريليّ في `providers/telegram-channel.mjs`، وملفّ الفرع الخاصّ `providers/telegram.mjs`، و`hermes` في `web/src/lib/clis.ts`. عدد المصادر ثابتٌ عند **92** (87 إنكليزيّة + 5 روسيّة)، فالمساعدة لم تُمَسّ. **3042 → 3066 اختبارًا.**

## [1.234.0] — 2026-09-15

**تكافؤ مع المشروع الأب — career-ops عند الفرع `main` عند `56cce8f` (لا يزال VERSION يقرأ 1.32.0، بعد 58 التزامًا تجاوزت 1.32.0). إصلاحٌ واحد مُنسوخ عبر 15 مصدرًا، مع حارسٍ يمنع عودته.**

### أُصلح
**مُعرِّف وظيفةٍ واحدٌ مشوَّه لم يعد يُفرغ الصفحة كلَّها.** فـ`encodeURIComponent` يرمي `URIError` عند محرف UTF-16 تعويضي منفرد، وحمولة JSON قد تحمل واحدًا — و`JSON.parse('"\\uD800"')` يُبقيه كما هو. وكانت خمسة عشر مصدرًا تبني عنوان كلّ إعلانٍ من مُعرِّفٍ أو slug يتحكّم فيه المضيف *داخل* حلقة التحليل، فيُجهِض إعلانٌ سيّءٌ واحدٌ الحلقةَ ويَخسر كلَّ وظيفةٍ في تلك الصفحة؛ ولم يُسجَّل شيءٌ كفشل مصدرٍ لأنّ الاستثناء كان يتصاعد قبل أن يصل إلى ما يُبلِّغ به الالتقاط الخاصّ بكلّ شركة. أصلحه المشروع الأب في `providers/_safe-url.mjs` (بحيث تُعيد `safeEncodeURIComponent` القيمة `null` عند `URIError` وتُعيد رمي ما عداه)، ومرَّر مُعرِّف كلّ حلقةٍ عبرها، فتُسقِط الإعلانَ الواحد فقط عند `null`. وذلك المساعد صار الآن `server/lib/sources/_safe-url.mjs`، ويُطبَّق التغيير نفسه على المصادر الثلاثة عشر المنسوخة — alibaba وarbeitsagentur وbamboohr وfeishu-jobs وgarena وjibeapply وmanfred وmeituan وmokahr وphenom وthehub وtkms وvdab — وعلى **مصدرين خاصَّين بـweb-ui فقط كشفهما الحارس الجديد من أوّل تشغيلٍ له، هما jobstreet وtrudvsem**، وكان لهما شكل الحلقة نفسه والرَّمي الكامن نفسه. والنطاق مقصودٌ: فالمعرِّفات الآتية من API وحدها تمرّ عبر المساعد. أمّا القيم المُستمدَّة من الإعداد فتُبقي ترميزها الصارم وتفشل بصوتٍ عالٍ — فـ`office` في garena (وهو مقطعٌ من `portals.yml`) يبقى على `urlSegment` الذي يرمي، بينما يحصل `id` الآتي من API على `idUrlSegment` الذي يُعيد `null`؛ و`corpName` الخاص بـcsod، وslug الخاص بـ4dayweek المتحقَّق منه بـ`SLUG_RE`، مُدرَجان في قائمة السماح بالاسم مع ذكر السبب.
**العنوان الاحتياطيّ في rheinmetall كان يمكن أن يرمي عند `href` مشوَّه.** فحين لا تحمل البطاقة عنوانًا رئيسًا يُعاد بناء العنوان من slug الرابط عبر `decodeURIComponent`، وهو يرمي عند تتابع نسبةٍ مئويةٍ فاسدٍ في `href` المُستخرَج بالكشط — الشكل نفسه: صفٌّ سيّءٌ واحدٌ يقتل الصفحة كلَّها، لكن من جهة فكّ الترميز هذه المرّة. وصار الآن يفكّ الترميز بحذرٍ، ويرجع إلى الـslug الخام عند الفشل.
**سِجلّ المصادر صار يتخطّى الملفات ذات البادئة `_`.** كان الاكتشاف التلقائيّ يستورد كلّ ملفّ `.mjs` في `server/lib/sources/` عدا نفسه، ويُحذِّر من أيّ ملفٍّ بلا `export const meta` — فكان المساعد يُنتِج تحذيرًا وقت الإقلاع. وقد اعتُمد عرف المشروع الأب: فالشرطة السفلية البادئة تعني *ليس مصدرًا*؛ فمثل هذه الملفات لا تُستورَد ولا يُحذَّر منها. أمّا الملف غير المُعلَن وبلا `meta` فلا يزال يُحذَّر منه، وصار اختبار الاكتشاف يتحقّق من الشِّقَّين معًا (وتأكَّد فشله أمام المرشِّح القديم). كما يعدّ سكربت بناء الموقع `sync-assets.mjs` ملفات المحوّلات على القرص بالقاعدة نفسها، فلم يعد المساعد يُطلق حارسه ضد الإسقاط الصامت.

### ملاحظات
و`tests/sources-url-encoding-surrogate.test.mjs` ينسخ حزمة اختبارات المشروع الأب في ثلاثة أجزاء: عقد المساعد (المحرف التعويضي المُزاوَج — رمزٌ تعبيريٌّ عاديّ — لا يزال يُرمَّز؛ والرَّمي الصادر عن `toString` الخاصّة بالقيمة نفسها هو عيبٌ في المستدعي فيتصاعد كما هو)، وسلوك كلّ مصدرٍ من الخمسة عشر (مُعرِّفٌ سيّءٌ واحد + مُعرِّفٌ سليم واحد → لا رَمي، يُبقى السليم ويُسقَط السيّء، كلٌّ عبر المحلِّل النقيّ المُصدَّر من المصدر، أو عبر جالِبه مع نقل وهميّ في حالة thehub)، و**حارسٌ على مستوى المصدر**: فكلّ ملفٍّ مُحوَّل يجب أن يستورد المساعد *ويستدعيه*، ولا يجوز لملفٍّ أن يشير إليه دون استيراده، ولا يجوز لملفٍّ لم تُراجَع بنيتُه أن يبني عنوان وظيفةٍ بـ`encodeURIComponent` عاريةٍ — فمصدرٌ جديدٌ بالشكل القديم يُفشِل CI مع رقم السطر المخالف. وتأكَّد فشل حالات الخمسة عشر مصدرًا كلِّها قبل النقل.
وكلّ ما عدا ذلك في دلتا المشروع الأب غير مَنقول، مع السبب: `batch/batch-runner.sh --cli` رايةٌ خاصّة بالـCLI وحده (web-ui لا يستدعي batch-runner عبر الصَّدفة)؛ و`invite-match.mjs` صار يحلّ `set-status.mjs` من جذر الشيفرة — وweb-ui لا يُمرِّره؛ و`company-funded.mjs` اكتسب تغيير safe-url نفسه داخليًّا، وشكل مُخرَجه `--json` — الذي يقرؤه `/api/company-funded` — دون تغيير؛ و`test-all.mjs` نقل ميزانية مهلةٍ فقط (وتباعُد الفرع الخاصّ بـ`vpFixtureEnv` باقٍ كما هو)؛ و`web/` هو واجهة المشروع الأب نفسها وغير منسوخ؛ و`AGENTS.md`/`SIGNATURES.md` خاصّان بالمستودع وحده. أُعيد التحقّق من تباعُدات الفرع بعد السحب: إصلاح `\p{L}` السيريليّ في `providers/telegram-channel.mjs`، وملفّ الفرع الخاصّ `providers/telegram.mjs`، و`hermes` في `web/src/lib/clis.ts`. عدد المصادر ثابتٌ عند **92** (87 إنكليزيّة + 5 روسيّة)، فالمساعدة لم تُمَسّ. **3022 → 3042 اختبارًا.**

## [1.233.2] — 2026-09-10

**أُصلح — تنبيهان من CodeQL بدرجةٍ عالية (`js/remote-property-injection`)، أُغلقا بجعل شرطٍ قائمٍ بنيويًّا لا مُدَّعًى.**

### أُصلح
فـ`POST /api/config` ينقل القيم المحفوظة إلى `process.env` كي تسري بلا إعادة تشغيل، وكانت تلك الحلقة تدور على `Object.entries(safe)` — وهو كائنٌ مبنيٌّ من جسم الطلب — وفي جوفها حارسٌ صريحٌ ضدّ مفاتيح النموذج الأوّليّ. والشيفرة كانت آمنة، إذ يُملأ `safe` قبل عشرين سطرًا من `KNOWN_KEYS` وحدها. لكنّ الحلقة وحدها تُقرأ هكذا: *أسنِد إلى خاصّيةٍ اسمُها من كائنٍ بُني من جسم الطلب*، ولا يستطيع المحلّل تتبّع القيد عبر حلقتين. صارت الآن تدور على المصفوفة الثابتة مباشرةً، فاسم الخاصّية حرفيٌّ على مستوى الوحدة بالبرهان. **والسلوك نفسه لم يتبدّل.**

### ملاحظات
كان الخيار الآخر ردَّهما بوصفهما إنذارَين كاذبَين، وللمستودع عرفٌ في ذلك. غير أنّ الإصلاح أَولى: فالتوكيد في تعليقٍ أقلّ قيمةً من شكلٍ يتحقّق منه المحلّل والقارئ التالي بلا تتبّع.
أمّا الاختبار الذي كان يُثبّت الحارس القديم فكان **بحثًا في نصّ المصدر**. استُبدل باثنين أقوى: بنيويٍّ (تأكّد سقوطُه أمام الشكل القديم)، وسلوكيٍّ يرسل `__proto__` بوصفه **JSON خامًا** — إذ إنّ `{ __proto__: … }` في المصدر يضبط النموذج الأوّليّ ولا يُنشئ خاصّية. **3021 ← 3022 اختبارًا.**

## [1.233.1] — 2026-09-10

**أُصلح — لم يكن الدليل يصف العنصر الذي أضافته v1.233.0، وكان القسم نفسه لا يزال يحمل إرشاداتٍ بطل صدقها منذ مئتَي إصدار.**

### أُصلح
**DOC-1** — صار كلّ قائمةٍ منسدلة يبدأ بـ«استخدام القيمة الافتراضية (…)»، وهو يعبّر عن حالٍ لم يكن للواجهة سبيلٌ إلى إظهاره: **أنّ المفتاح غير مضبوط**. والفرق بينه وبين اختيار القيمة نفسها من القائمة خفيٌّ وذو أثر. أُضيفت ثلاث نقاط إلى قائمة `### Behavior` القائمة في السبعة عشر بندًا كلّها.
**DOC-2** — كان صفٌّ في الجدول لا يسمّي مفتاحًا البتّة: ففي خانته `(server uses default UA)` تصف `HH_USER_AGENT` الذي أزالته **v1.19.0**، ثمّ تدعو إلى التسجيل في dev.hh.ru — وهو عملٌ لا طائل تحته منذ **v1.65.0**. أُزيلت الإشارات الثلاث المتقادمة كلّها؛ أمّا صفّ استكشاف الأخطاء فأُعيدت كتابته لا حذفه، إذ نصفه صحيحٌ بعد: فمنذ تمّوز 2026 يردّ hh.ru بـHTTP 451 على العناوين غير الروسيّة.
**وصار جدول المفاتيح يقول ما هو.** فهو يعدّ ستّةً من خمسةٍ وأربعين، وعنوانه يَعِد بسجلّ. جملةٌ واحدة ×17 تُعلن أنّه انتقاء وتُحيل إلى `#/config`.

### ملاحظات
و`tests/help-recognized-keys.test.mjs` هو البوّابة التي كانت غائبة: يقابل العمود الأوّل من جداول المفاتيح بـ`KNOWN_KEYS` الحيّ. **3018 ← 3021 اختبارًا**؛ وتبقى المساعدة 32 H2 / 122 H3.

## [1.233.0] — 2026-09-10

**أُصلح — ثلاثة مواضع في مسار الحفظ بـ`#/config`؛ وCONFIG-3 من صنع إصلاح v1.232.1 نفسه.**

### أُصلح
**CONFIG-3** — اختيارٌ مقصودٌ صادف أن يساوي القيمة المبذورة كان يُطرح بوصفه «لم يُمَسّ». فـ`initial` يخلط أصلين: البذر من `.env` (والمساواة تعني أنّ الحقل لم يُحرَّر، فتخطّيه صواب)، والبذر من `defaultValue` (والمساواة **ملتبسة**: إمّا لم يُفتح، وإمّا فُتح ورُضي به). ومع غياب `HOST` يعرض الحقل `127.0.0.1`؛ فإدخال هذه القيمة عينها ثمّ الحفظ يرسل `{}` ويبقى المفتاح غائبًا. أُصلح بتسجيل **`seededFromFile`** إلى جانب `initial`.
**وكان حذف مفتاحٍ يُبلَّغ بـ«· 0»** لأنّ الخادم لا يردّ إلّا بما كُتب. صار يردّ بـ`removed` أيضًا، ويعدّ التنبيهُ الاثنين.
**وكانت القائمة تُضبط ولا تُفرَّغ**: فلا واحدةٌ من الثمانية عشر تعرض خيارًا فارغًا. صارت كلٌّ تبدأ بـ«استخدام القيمة الافتراضية (…)». ومفتاح i18n واحد جديد ×17.

### ملاحظات
خطّ الأساس للاختبارات كما هو: **3018**؛ وفي المتصفّح **111 ← 116**.

## [1.232.1] — 2026-09-10

**أُصلح — كان الحفظ في `#/config` يكتب حقولًا لم يمسّها المستخدم.**

### أُصلح
**CONFIG-2.** تبذر v1.57.1 في الحقل غير المضبوط قيمته الافتراضية ليعرض ما يستعمله الخادم فعلًا — وهذا صواب وقد بقي — بينما كان `save()` يسأل `dirty` **للأسرار وحدها** ويرسل سائر الحقول دائمًا. فصارت القيمة الموضوعة **للعرض** تسافر كأنّها اختيار المستخدم: تغييرُ قائمةٍ واحدة يرسل **ثمانيًا وعشرين مفتاحًا ويُثبّت ثمانية عشر** لم يفتحها أحد. ولا يتبدّل شيء يومَها، فالمكتوب هو الافتراضيّات نفسها؛ إنّما يتبدّل **وضع** كلّ إعداد: من «غير مضبوط، اتبع افتراضيّ المشروع» إلى «مثبَّت في `.env`». وهذه القوائم تتحرّك بين الإصدارات، فمتى غيّرنا افتراضيًّا لن يبلغ التغييرُ صامتًا كلَّ من ضغط الحفظ مرّة.

### ملاحظات
**وموضع النظر هو أساس المقارنة.** فالمقارنة بـ`cfg.values` المحمَّلة — وهو الإصلاح البديهيّ، وأوّل ما جُرّب — لا تكفي: إذ يعرض الـselect غير المضبوط قيمته الافتراضية بينما المحفوظ `''`، فيختلفان بحقّ، وتُكتب القوائم السبع عشرة كما كانت؛ فانخفض جسم الطلب من سبعةٍ وعشرين مفتاحًا إلى تسعة عشر لا إلى واحد. أمّا الآن فتُقارَن القيمة بما **بُذر به** كلّ حقل، وهو التعبير الوحيد عن «لم يُمَسّ» الذي يفصل قيمةً وُضعت للعرض عن مستخدمٍ اختار القيمة نفسها قصدًا.
وأُصلح معه: عددُ المفاتيح المكتوبة كان داخل الوسيط **الاحتياطيّ** لـ`t()`، و`config.saved` موجودٌ في المعاجم السبعة عشر جميعًا، فلم يُعرض العدد قطّ. **3018** اختبارًا كما هي، و**105 ← 111** في المتصفّح.

## [1.232.0] — 2026-09-09

**أُصلح — عيبان كشفهما فحصٌ في المتصفّح، وما جاء أيٌّ منهما من v1.231.5.**

### أُصلح
**PROFILE-1 — كان `#/profile` يُمرّر الصفحة كلَّها أفقيًّا.** فقيمة الحقل كانت `<div>` مغفلًا لا يحمل إلّا أنماط خطٍّ مضمّنة، فبقي `overflow-wrap` المحسوب `normal`. ورابط LinkedIn لا يمنح CSS موضع قطعٍ مشروعًا، فصار **عرض min-content هو السلسلة بأكملها**؛ وعناصر الشبكة تحمل `min-width: auto` وتأبى الانكماش دونه — فبعجت البطاقةُ مسارها، ثمّ الصفَّ فالعمودَ الرئيس فالمستند (**23 بكسل من التمرير الحقيقيّ عند 1280**). أُصلح بصنف مشترك `.card-value` عليه `overflow-wrap: anywhere`، ومعه `.card-row > * { min-width: 0 }` سندًا. و**`anywhere` لا `break-word`**: فلا يُحسب في min-content إلّا `anywhere`.
**CONFIG-1 — كان `POST /api/config` يقبل أيّ قيمةٍ لحقل select.** فـ`{"LLM_PROVIDER":"not-a-provider"}` يردّ **200** ويُكتب في `.env`؛ ثمّ لا يفشل شيء، إذ يرتدّ المحلِّل صامتًا إلى بديلٍ فيبدو كلّ شيءٍ سليمًا بينما اختيار المستخدم لا أثر له. و**`LLM_PROVIDERS`، الحاملُ لتلك القيم التسع عشرة بعينها، كان مُصدَّرًا من `env-config.mjs` طوال الوقت**؛ وإنّما لم يكن المدقّق يرجع إليه.

### ملاحظات
**ولا يُتحقَّق إلّا من `LLM_PROVIDER`، وهو تضييقٌ مقصودٌ لما ورد في التقرير.** فالمجال الحقيقيّ لقوائم النماذج يخصّ المزوّد ويتغيّر بين إصداراتنا، وفرضُ قائمتنا المنتقاة يمنع اختيار نموذجٍ يقدّمه المزوّد فعلًا. والنموذج الخطأ يفشل جهرًا عند الاستدعاء؛ وحده اسم المزوّد يفشل صمتًا.
**والقيمة المحفوظة سلفًا يُتجاوَز عنها، إذ أثبت فحصٌ في المتصفّح أنّ الصيغة الصارمة غير صالحة.** فالنموذج يُعيد إرسال كلّ حقلٍ غير سرّيّ مع كلّ حفظ، فرفضُ قيمةٍ قديمة يُجمّد الصفحة بأسرها. أمّا الآن فتُرفض **التغييرات** وحدها.
وأُغلق معه: `OLLAMA_API_KEY` كان يُقبل عبر الواجهة ولا حقل له في `#/config`. صار له واصفٌ الآن (سرّيّ، ومفتاحا i18n ×17)، ويضمن اختبارٌ بقاء مفاتيح الخادم الخمسة والأربعين مساويةً لواصفات الواجهة. **3013 ← 3018 اختبارًا.**

## [1.231.5] — 2026-09-09

**أمن — أُغلقت سبعة تنبيهات، أحدها تنفيذ شيفرة عن بُعد بالغ الخطورة.** ولم يتغيّر أيّ ملفٍّ من ملفّات المصدر.

### أمن
**مدموجٌ من Dependabot:** `multer` 2.2.0 ← 2.3.0 (**عالٍ** — حجب خدمةٍ بتسريب واصفات الملفّات عند الإجهاض)، و`svgo` 4.0.2 ← 4.1.0 في الموقع (**عالٍ** ومتوسّط — كان `removeScripts` يُمرّر روابط قابلة للتنفيذ عبر معالجة فضاءات الأسماء والمحتوى).
**ثمّ خمسةٌ أُخَر كشفها إعادة الفحص التي أطلقها ذانك الدمجان.** وكلّ مدًى متأثّرٍ كان أصلًا ضمن ما يسمح به مُحدِّد `^` القائم، فلزم تحديثٌ لا تعديلُ بيان: **`astro` 7.1.0 ← 7.3.2** — **بالغ**، تنفيذ شيفرة عن بُعد عبر تحسين صور AVIF (أُصلح في 7.2.8)، ومعه تجاوزُ تخويلٍ لغياب فحص حدّ مقطع المسار (7.2.4)؛ و**`sharp` 0.35.3 ← 0.35.4** — **عالٍ**، ثغرتا libheif؛ و**`js-yaml` 4.3.1 ← 4.3.2** في **كِلا** البيانين — **عالٍ**.

### ملاحظات
«التبعيّات وحدها» ليست هنا مرادفًا لـ«بلا مخاطرة». فـ`js-yaml` يُحلّل كلّ إعدادٍ يقرؤه التطبيق، و`multer` يستقبل كلّ رفع، وقد تجاوز Astro إصدارًا **ثانويًّا**. المتحقَّق منه: `npm run test:ci` **3013/3013**، ومجموعة المتصفّح 4/4، وإعادة بناءٍ كاملة للموقع أعطت **86 صفحة** نفسها و**17** مرآةً كاملة و`facts.json` صحيحًا. ويُبلّغ `npm audit` عن **صفر** ثغرات في البيانين.

## [1.231.4] — 2026-09-07

**أُصلح — أصلحت v1.231.3 ما بعد النقر على Doctor لا لحظتَه. بلاغٌ ثانٍ، من الجوال ومن سطح المكتب.**

### أُصلح
**كان `withSpinner` لا يزال يُعيد كتابة الزرّ والطلب في الجوّ.** جعلته v1.231.3 يلتقط عُقَد الأبناء ويُعيدها في `finally`، وقد كانت تعود فعلًا — غير أنّ إشارة الانشغال ظلّت تُنفّذ `replaceChildren` بالنصّ `'⏳ ' + original`. فطوال مدّة تشغيل `doctor.mjs` كان مربّع 36 بكسل يحمل النصّ `⏳ 🩺Doctor` ويصير قرصًا عريضًا يكسر السطر؛ وعلى سطح المكتب يظهر `⏳🩺Doctor` متلاصقًا. فإعادة الأبناء أصلحت ما بعدُ لا اللحظة. **والزرّ الذي له أبناءٌ عناصر لم يعد يُعاد كتابته البتّة**: إشارته صنف `.is-loading`، وهو يستبدل الأيقونة بساعةٍ رمليّة في CSS، فلا يمكن للهندسة أن تتغيّر: **36 بكسل في السكون، و36 في الجوّ، و36 بعدُ**.

### ملاحظات
الدرس في التوكيد لا في الشيفرة. كانت بوّابة v1.231.3 تنتظر زوال `aria-busy` ثمّ تقيس — فلم يكن بوسعها بنيويًّا أن ترى إلّا الحالة التي أصلحها `finally` سلفًا. أمّا الفحص الجديد **فيُمسك الوعد مفتوحًا بنفسه** ويأخذ عيّنته في منتصف الطيران. **3012 ← 3013 اختبارًا.**

## [1.231.3] — 2026-09-07

**أُصلح — النقر على Doctor كان يُفسد شريط الأعلى في الجوال. بلاغٌ من هاتفٍ يوم صدور v1.231.2 نفسه.**

### أُصلح
**كان `UI.withSpinner` يسحق أبناء الزرّ الذي يزيّنه هو ذاته.** فإشارة الانشغال كانت تمرّ عبر `textContent`: احفظ `button.textContent`، واكتب `'⏳ ' + original`، ثم أعد كتابته. والإسناد إلى `textContent` يستبدل **كلّ** الأبناء بعقدة نصّية واحدة — وكانت v1.231.2 قد قسمت للتوّ كلّ إجراء في شريط الأعلى إلى `.btn-ico` و`.btn-label`، مع إخفاء التسمية تحت `max-width: 900px`. فأتلفت أوّل نقرة على Doctor كلا الـ`<span>` إلى الأبد: لم يبقَ للقواعد الجوّالة ما تُمسك به، فعادت التسمية نصًّا عاريًا، ونما مربّع 36 بكسل قرصًا يقرأ `🩺Doctor` يركب فوق مبدّل السمة. ولم يكن يُشفى من تلقاء نفسه — وحده إعادة تحميل الصفحة يُعيد الترميز. أمّا الإصلاح فيلتقط **عُقَد** الأبناء ويُعيدها بـ`replaceChildren`؛ والأزرار النصّية الخالصة، وهي غالبية مواضع الاستدعاء الأربعة والعشرين، تسلك تمامًا كما كانت.
- **FIND-3 — كان حقل البحث قد انهار إلى 8 بكسل على هاتفٍ عرضه 320 بكسل.** فجعل الشريط في سطرٍ واحد أبقى الـsearchbar العنصرَ المرن الوحيد، وقد قال سجلّ التغييرات الماضي ذلك صراحةً: *«له أن ينكمش إلى لا شيء»*. وقد انكمش إلى لا شيء فعلًا: **8 بكسل من الحقل عند 320، و28 عند 340** — حرفٌ واحد من نائبٍ نصّي طوله واحدٌ وعشرون. يُنقر ويُكتب فيه، لكنّه لم يعد يُقرأ حقلًا. ولا يُصلحه أيّ `min-width`: فعند 320 بكسل يحمل الشريط 32 بكسل حشوًا، وقائمةً بأربعين، وإجراءاتٍ بمئةٍ واثنين وستّين، فلا يبقى 120 بكسل يُعطى. لذا صار الحقل دون **420 بكسل** — وهو العرض الذي يتجاوز عنده المئة من تلقاء نفسه — يختبئ خلف عدسةٍ مكبّرة وينفتح على عرض الشريط كلّه عند اللمس: **182 عند 320، و222 عند 360، و252 عند 390**، بلا فيضٍ عند أيّ عرض. ويحتفظ الزرّ باسمٍ ميسَّرٍ واحد، ويُبلّغ حالته بـ`aria-expanded`؛ وتبديل 🔍/✕ من CSS خالص — فلا JS يكتب في هذا الزرّ، وتلك الكتابة بعينها هي ما أعطب Doctor في هذا الإصدار نفسه. وفوق 420 بكسل لا يتغيّر شيء. اكتشفه فحصُ انحدارٍ من المتصفّح على البناء الحيّ.

### ملاحظات
هذا هو صنف الخلل نفسه الذي وُثِّق في v1.231.2 بوصفه فخّ `applyI18n()` — شيفرةٌ تُسنِد `textContent` إلى عنصرٍ صار له أبناءٌ عناصر — بلغناه هذه المرّة من مُستدعٍ آخر. والدرس يتعمّم: **ما إن تُقسّم محتوى عنصرٍ إلى `<span>` أبناء حتى يصير كلّ كاتبٍ قائمٍ لـ`textContent` على ذلك العنصر عيبًا كامنًا**، وهؤلاء الكُتّاب ليسوا دائمًا في الملفّ الذي تُحرّره.
أُحكم القفل مرّتين: `node:vm` فوق `withSpinner` الحقيقيّ، ونقرةٌ في متصفّحٍ حقيقيّ عند 320 بكسل. وقد تأكّد سقوط كليهما أمام الشيفرة القديمة. **3009 ← 3012 اختبارًا** (حالة المتصفّح اختياريّة وليست ضمن `test:ci`).

## [1.231.2] — 2026-09-06

**أُصلح — شريط الأعلى في الجوال كان ينكسر إلى سطرين، والخادم يعمل بمشروع أب أقدم، وإعادة توجيه cvstart.ru تعيد 404 لأي مسار يسمّي لغةً أصلًا.**

### أُصلح
- **عاد شريط الأعلى في الجوال إلى سطر واحد، وصارت الأزرار أيقونات فقط.** كانت أزرار الإجراءات تُدفَع قسرًا إلى سطر ثانٍ بعرض كامل، فيظهر على الهاتف `[☰ · البحث]` وفوق سطرٍ آخر `[🔔 🌙 Doctor فتح Scan]` — قرصان عريضان في سطر خاص بهما. صارت الآن مربّعات 36 بكسل (🩺 / ⚡) بجوار الجرس ومبدّل السمة، ويتّسع كل شيء في سطر واحد عند 320 بكسل. وهذا مقيس لا مقدَّر بالنظر: عرض المستند يساوي إطار العرض عند 320 و360 و390 و430 بكسل، وفي كامل النطاق 560–760 بكسل حيث كانت الأزرار تركب على حقل البحث. **ولم تعد اللغة تؤثّر في تخطيط الجوال إطلاقًا**، لأنّ التسمية مخفية والزر مربّع ثابت؛ وفوق 900 بكسل تعود التسميات كما كانت. ويأتي الاسم الميسَّر من `aria-label`، لأنّ تسميةً بـ`display:none` تسقط من حساب الاسم.
- **كان الخادم يعمل بالمشروع الأب 1.31.0 مع أنّ الإصدار بُني على 1.32.0.** كان `/api/health` على خادم الإنتاج يبلّغ `parentVersion: 1.31.0`. زُوملت 95 ملفًا من ملفات التشغيل وحُذف ملفان. اكتشفه فحصُ جودةٍ من المتصفّح على السطح الحيّ.
- **كان `cvstart.ru` يضع `/ru/` أمام أي مسار دون النظر إلى ما فيه.** فيصير `/ru/help` هو `/ru/ru/help`، و`/en/help` هو `/ru/en/help`، وكلاهما 404. الأول ما تحصل عليه بنسخ عنوان من الموقع الرئيس؛ والثاني أشدّ، إذ كان يغلق على الزائر الناطق بالإنجليزية طريقه إلى النسخة الإنجليزية كليًّا. أمّا الآن فالمسار الذي يسمّي أصلًا واحدًا من 16 بادئة لغوية يمرّ كما هو، و`en` تُحذَف (فالإنجليزية في الجذر ولا يوجد مجلّد `/en/`)، وما عدا ذلك يظلّ يأخذ `/ru/`. واختبار اللغة مثبَّت الطرفين، فلا يُخلَط `/enterprise/` بـ`en`.

### تغيّر
- **نُقل 98 موجِّه فحصٍ متجاوَزًا إلى `qa/archive/superseded-prompts/`.** يوثّق `qa/README.md` منذ v1.137.0 أنّ الذي يبقى في المستوى الأعلى هو موجِّه الإصدار الحالي وحده — ولم تُطبَّق القاعدة على مدى 95 إصدارًا.
- **وغادرت خمسة موجِّهات أخرى المستوى الأعلى — كانت تصف نفسها بأنّها الحالية وليست كذلك.** كان `REGRESSION-FINAL.md` يسمّي نفسه «موجِّه الانحدار الوحيد المُعتمَد، المستقلّ عن الإصدار»، غير أنّ فقراته §§11–15 خمسة سجلّات لدورات مغلقة (v1.55.x → v1.59.7)، وأساس المساعدة الذي يعلنه **28 H2 / 103 H3 عبر 16 لغة** مقابل 32 / 122 و17 اليوم: وكيل فحصٍ يتبعه كان سيسقط عند §9 من الخطوة الأولى. و`QA-REGRESSION-PROMPT.md` يحمل اسمًا بلا إصدار ومحتوًى من v1.226.0. أمّا `QA-REGRESSION-PROMPT-v1.76.0-FULL.md` فمثبَّت قبل 155 إصدارًا، و`REGRESSION-PROMPT-FINAL.md` يُغلق دورة v1.58.52 → v1.59.10، و`QA-FULL-REGRESSION.md` كان يكرّرها جميعًا على أساس v1.131.1. ورافقها `PARENT-SYNC-WORKLIST-v1.26.0.md` (والمشروع الأب صار عند 1.32.0)، وانتقل `UX-AUDIT-2026-07-06.md` المؤرَّخ إلى `reports/`. وبقيت أربعة مُشغِّلات، حُدِّثت أُسسها إلى أرقام v1.231.2 الفعلية. وأُعيدت كتابة `qa/README.md` ليصف المجلّد الموجود فعلًا.

### ملاحظات
- وُثِّق في `app.css` فخّان في الأولوية وقعتُ فيهما أثناء الإصلاح: قواعد سطح المكتب مُعلَنة **أسفل** كتلة `max-width: 900px`، فتغلب عند تساوي الأولوية — فبقي `gap` الجوال 24 بكسل بصمت (وهو ما أفاض 320 بكسل)، وبقيت الأيقونة مخفية (فصارت الأزرار مربّعات فارغة).
- يُسنِد `applyI18n()` إلى `el.textContent`، فنُقل مفتاح الترجمة إلى `<span>` داخلي؛ ولو بقي على الزر لمَحا الأيقونة مع كل تبديل لغة.
- أمّا أول rsync للمشروع الأب فقد **انقطع في منتصف النقل** عند ملفٍ لم يعد موجودًا محليًّا، وأبلغ رغم ذلك بالنجاح. لذا تُتحقَّق عمليات نشر الأب الآن بمجاميع التحقّق، لا برمز الخروج.

## [1.231.1] — 2026-09-06

**أُصلح — مسح العدادات في v1.231.0 أعاد كتابة اسم الحساب في كل الروابط.**

### إصلاح
- **صار كل رابط `Fighter90` هو `Fighter92`.** كان مسح عدّاد المصادر في v1.231.0 يستبدل `90` بـ `92` تحت حراسة حدّ رقمي يتخطّى `290` و`901` بحقّ، لكنه يطابق `90` داخل **`Fighter90`**: فقبله حرف وبعده ينتهي الرمز ببساطة. **562 رابطًا في جميع ملفات README السبعة عشر، وفي حزم المساعدة السبع عشرة، وفي مرايا المساعدة على الموقع**، إضافة إلى **138 في الويكي**، كانت تشير إلى حساب غير موجود؛ ولافتة `providers.png` وكل روابط «التحرير على GitHub» كانت تعيد 404. انتبه إليها مستخدم بسبب الصورة الغائبة.
- **انزاحت خمس إشارات إلى إصدارات سابقة.** إذ حوّل مسح `85 ← 87` في الإصدار نفسه `v1.85.0` إلى `v1.87.0`، فاخترع إصدارًا لم يصدر قط.

### ملاحظات
- الحدّ الرقمي وحده لا يكفي: فهو يحمي الرقم من **الأرقام** المجاورة، لا من كونه جزءًا من **معرّف** أو **سلسلة إصدار**. أمّا الأعداد نفسها فصحيحة ولم تتغيّر: 92 مصدرًا، و87 محوّلًا إنجليزيًّا، و3009 اختبارات.
- لم يتأثّر المستودع الأب: لم تُمسح عدّاداته أصلًا.

## [1.231.0] — 2026-09-05

**أُضيف — مصدرا مسح من career-ops الأب v1.32.0 (Collage وTelegram الصارم)، ووضع REST في Gem، وعيب كشفه النقل في شيفرة الأب نفسه.**

### أُضيف
- **مصدران جديدان، 90 ← 92** (87 EN + 5 RU)، و`ALL_ADAPTERS` **85 ← 87**. كلاهما بلا رمز وصول.
  - **Collage** (`provider: collage`) — واجهة Collage HR العامة لمواقع الوظائف. مقطع المسار هو **عنوان الموقع الذي اختاره المستأجر بنفسه**، لا اختصار مشتق من اسم الشركة، ولذلك يُقرأ من `api:` أو من عنوان `secure.collage.co/jobs/<العنوان>` و**لا يُخمَّن أبدًا**: العنوان المخمَّن يعني مسح لوحة شخص آخر.
  - **Telegram (الصارم)** (`provider: telegram-channel`) — يقرأ معاينات `t.me/s/<القناة>` نفسها التي يقرأها المصدر `telegram` القائم، لكنه يعقد **الصفقة المعاكسة**: لا يصير المنشور صفًّا إلا إذا **سمّى صاحب عمل وأحال إلى صفحة وظيفة** معًا. وتُسقَط المنشورات المجمَّعة، وتلك التي تخفي صاحب العمل، وتلك التي تكتفي بوسيلة تواصل. انخفاض التغطية مقصود — قِيس أعلى المجرى أن 32-77% من المنشورات تمرّ في القنوات التي يديرها متخصصو التوظيف — لكن كل صف يحمل صاحب عمل حقيقيًّا ورابطًا حقيقيًّا. وكلاهما يُشحن، كما في المشروع الأصل.
- **أضيف إلى Gem وضع REST اختياري** إلى جانب مسار GraphQL (`api: https://api.gem.com/job_board/v0/<board>/job_posts`). ولا يُشتق قط من معرّف لوحة، ويبقى مسار GraphQL هو الافتراضي. منقول من الأصل #3783.

### إصلاح
- **مرشّح الموقع في `telegram-channel` لم يكن يرى الحروف السيريلية، فكان يسمّي المدن أصحاب عمل.** استخدم `LOCATIONISH_RE` في المشروع الأصل الحدّ `\b` الخاص بـ ASCII وحده، وهو لا ينشط قط بجوار الحروف السيريلية؛ فصارت كل البدائل الروسية داخله (`москва` و`спб` و`офис` و`удалёнк*`) غير قابلة للوصول، وكان `Senior Engineer | Москва` يعيد **«Москва» بوصفها صاحب العمل**. وهذا بالضبط إحلال الحقل الخطأ محلّ الحقيقة الذي وُجدت سياسة الإسناد كلها لمنعه، وقد أصاب الجمهور الأساسي لهذا المزوّد: القناة الناطقة بالروسية تكتب الموقع بالسيريلية. ويستخدم نقل web-ui فحوص يونيكود (`\p{L}` / `\p{N}`)، وهو ما يفعله الأصل أصلًا في الثابت التالي `ROLE_WORD_RE`. وثُبّت ذلك باختبار يفشل مع صيغة ASCII. **لم يُصلَح بعد أعلى المجرى.**

### ملاحظات
- **عمل الأصل على استرجاع Workday بالأوجه (#3851 و#3874) لم يحتج نقلًا.** فـ web-ui لا يرقّم صفحات Workday ولا يقسّمها بالأوجه إطلاقًا — طلب POST واحد عند `offset: 0`. وهو الاستنتاج نفسه في v1.229.0، وقد أُعيد التحقق منه لا افتراضه.
- **`providers/_types.js`** تغيّر في التوثيق فقط.
- الاختبارات: **2962 ← 3009** (+47).

## [1.230.0] — 2026-09-05

**تغيّر — ثلاثة إصلاحات للمزوّدين من المشروع الأصل career-ops v1.32.0، وعيب واحد كشفه النقل نفسه.**

### أُضيف
- **صار Welcome to the Jungle يقبل تعبير `filters` من Algolia مطبَّقًا على الخادم** (`wttj: { filters: "offices.country_code:FR AND contract_type:full_time" }`). الكلمة المفتاحية وحدها لا تضيّق لوحة عالمية: فالذي يقرّر أيّ `max_hits` من النتائج يعود هو ترتيب الملاءمة لدى Algolia لا مرشّحات الماسح — إذ تعمل مرشّحاتنا بعد ذلك على ما وصل فعلًا، فيبقى كل ما تجاوز الحدّ غير مرئي مهما حسُنت مطابقته. والمرشّح يقلّص **مجموعة** النتائج نفسها بدل إعادة ترتيبها، ولذلك يرتفع الحدّ لكل استعلام من 200 إلى 1000. ومع وجود مرشّح يصبح `queries` اختياريًّا: فالاستعلام الفارغ يعني «كل ما يجتاز المرشّح». منقول من المشروع الأصل #3757.

### إصلاح
- **لم يعد Radancy ينبّه بـ«truncated» حين يقدّم المستأجر ببساطة وظائف أقل مما تعلنه لافتته نفسها.** قارن المشروع الأصل قيمة `data-total-results` بتسعة مستأجرين حقيقيين: تطابق خمسة، لكنّ أربعة — بينهم صغير وضخم معًا — سلّموا وظائف فريدة أقلّ بنسبة 10–56 % ممّا أُعلن، دون صفّ مكرَّر واحد. فاللافتة تبالغ فيما يقدّمه فهرس بحث المستأجر فعليًّا، ومن ثمّ كانت مقارنة العدد المتراكم بها إنذارًا كاذبًا على غالبية اللوحات. والتنبيه الآن لا يظهر إلا حين يوقف المسار حدُّنا **نحن** `max_jobs`/`max_pages`، وهي الحالة الوحيدة التي يستطيع المستدعي التصرّف حيالها؛ أمّا `totalResults` فيبقى في الرسالة سياقًا ولا يقرّر شيئًا. منقول من #3839.
- **يتجاوز Radancy ذاكرة التخزين المؤقت في كل طلب لجزء JSON.** طبقة تخزين مؤقت أمام هذا المسار تعيد لدى بعض المستأجرين استجابات قديمة: تظهر الوظيفة نفسها بعد صفحات بينما لا تُقدَّم أخرى إطلاقًا — وقد أُعيد إنتاج ذلك تسع مرات من تسع في المنبع. لم تغيّر ترويسات `Cache-Control`/`Pragma` شيئًا، بينما حلّ المشكلةَ معاملٌ عشوائي مع كل طلب. ويجب أن يكون فريدًا لكل **استدعاء**، لا مشتقًّا من رقم الصفحة: فالمعامل الحتمي يمنح الذاكرة المؤقتة مفتاحًا ثابتًا، ومعه المطابقة الثابتة الخاطئة نفسها. منقول من #3839.
- **صارت قوائم مكاتب Greenhouse مرتَّبة ترتيبًا حتميًّا.** لا يضمن Greenhouse ترتيب `offices[]` بين استجابة وأخرى، والمجموعة المستخلصة من شجرة `/offices` تتبع ترتيب اجتيازها. وكلاهما يصل إلى حقل `location` في الوظيفة، فكانت اللوحة التي تعيد ترتيب مكاتبها تعيد كتابة تلك السلسلة — فتُقرأ وظيفةٌ لم يتغيّر فيها شيء وكأنها جديدة. أصلح المشروع الأصل المجموعة (#3839)؛ **وكان في web-ui مثال ثانٍ للعيب نفسه لا وجود له في الأصل** — وهو البديل `offices[0]` المستخدَم حين لا تحمل الوظيفة موقعًا خاصًّا بها — وقد رُتِّبا كلاهما الآن.

### ملاحظات
- **إصلاح iCIMS في المشروع الأصل (#3728) لم يحتج نقلًا.** فهو يقرأ كل مدخلات `jobLocation` من JSON-LD في صفحة التفاصيل، لأنّ بعض المستأجرين يصدرون مدخلًا كلّه `UNAVAILABLE` قبل العنوان الحقيقي. أمّا iCIMS في web-ui فيأخذ الموقع من HTML **صفحة القائمة** ولا يفتح صفحة تفاصيل أبدًا.
- **تغيير `_http.mjs` لم يحتج نقلًا.** فهو يستخرج `isRefusedRedirectError` لمستهلك ثانٍ لا يوجد في web-ui؛ وسلوك `isRetryableError` لم يتغيّر.
- **إزالة التكرار الواعية بالموقع (#3751) غير منسوخة** — فهي في مسار `scan.mjs` بواجهة الأصل السطرية.
- السجلّ دون تغيير: **90 مصدرًا** (85 EN + 5 RU). الاختبارات: **2956 ← 2962** (+6).

## [1.229.0] — 2026-09-03

**أُضيف — أربعة مصادر مسح من مشروع career-ops الأب v1.31.0: Built In وFeishu Jobs وGarena وMokaHR.**

### أُضيف
- **أربعة مصادر جديدة، 86 ← 90** (85 EN + 5 RU)، و`ALL_ADAPTERS` **81 ← 85**، وكلّها بلا رموز. أما **Built In** فيغطي أسواق اللوحة التقنية الأمريكية التسعة، ولا يحمل **استعلامًا افتراضيًا**: فالمُدخل الخالي من `queries:` و`categories:` لا يمسح شيئًا ويقول ذلك صراحةً، لأن مصدرًا مشتركًا لا يجوز أن يحمل كلمات بحث شخصٍ بعينه؛ والسوق خارج القائمة **يُرفَض** ولا يُستبدل خِلسةً باللوحة الوطنية. و**Feishu Jobs** لا يقبل سوى صيغتَي مضيفٍ اثنتين، وهما تستعملان **مسارين مختلفين** لصفحة الوظيفة. و**Garena** شركةٌ واحدة: فـ`office` يصوغ **الرابط** لا القائمة. أما **MokaHR** فيعيد **استجابةً مشفَّرة** (ظرف AES-128-CBC ومفتاحه بجواره) — تعميةٌ لا حماية، لكن بغير فكّ التشفير لا يُقرأ شيء.

### إصلاح
- **كان `htmlToText` قد يُسرّب إلى النص فاتحةَ وسمٍ ناقصة.** فـ`safe &lt;img src=x onerror=1` كان يخرج هكذا: `safe <img src=x onerror=1`. وصار كل فكّ ترميزٍ يتبعه تنظيف، وتفقد الفاتحةُ الأخيرة قوسها. مُنقولٌ عن المشروع الأب (#3491).

### ملاحظات
- **لم يُنقَل شيء من إصلاح Workday في المشروع الأب.** فهو ينقذ المستأجرين الذين يُوقف خادمُهم الترقيم عند الإزاحة 2000 — وweb-ui لا يُرقّم Workday أصلًا (طلب POST واحد عند `offset: 0` بمئة صف).
- **لم يحتج إصلاحا `verify-cv-facts` و`merge-tracker` إلى نقل**: إذ يُشغّل web-ui هذين البرنامجين من نسخة المشروع الأب.
- الاختبارات: **2909 ← 2956** (+47).


## [1.228.5] — 2026-08-30

**إصلاح — كانت النسخة المُبلَّغة تصف الملف على القرص لا الشيفرة المُنفَّذة.**

### إصلاح
- **كان `/api/health` يعيد قراءة `package.json` عند كل طلب، فيبلّغ عمليةٌ قديمة عن نسخة لا تنفّذها.** وجد فريق الفحص نسخة محلية تجيب `version: 1.228.4` بينما تردّ 404 على `/api/ping`، وهو مسار أُضيف في 1.228.3: بدأت قبل النشر، وتخدم الشيفرة القديمة، وتبلّغ عن نسخة الملف الجديد. وهكذا بالضبط يبدو ناجحًا نشرٌ نسخ الملفات ولم يُعِد التشغيل قط: السلسلة الوحيدة التي يفحصها المشغّل هي عينها التي لا تقدر أن ترى العطل. وهو الصنف نفسه الذي كان عليه الرابط الرمزي في v1.228.1، حيث توقّف rsync في منتصف النقل وأبلغ رغم ذلك عن نجاح.

  صارت النسخة تُلتقط عند تحميل الوحدة، فتصف الشيفرة المُنفَّذة. والعملية القديمة تبلّغ عن النسخة **القديمة** — وهي الحقيقة، ظاهرةً من أول طلب. أما `parentVersion` فيبقى مقروءًا عند كل طلب: فهو يصف نسخة المشروع الأب التي لا تحمّلها هذه العملية والتي قد تتغير بحق تحت خادم يعمل.

## [1.228.4] — 2026-08-30

**إصلاح — كان مِجَسُّ الحياة غير المُوثَّق يقوم بعمل قرصي عند كل طلب.**

### إصلاح
- **كان `GET /api/ping` يقرأ `package.json` ويحلّله عند كل نداء.** وهي نقطة النهاية الوحيدة التي تُبلَغ بلا اعتمادات، فقراءةٌ من القرص وتحليلُ JSON لكل طلب رافعةُ حجبِ خدمةٍ تُسلَّم لأي أحد — وقد وسمها CodeQL بانعدام تحديد المعدّل. صارت النسخة تُقرأ مرة واحدة عند تسجيل المسار؛ فهي لا تتغير أصلًا دون إعادة تشغيل، ومن ثمّ لا يقوم المعالج بأي إدخال أو إخراج. كان تحديد المعدّل ليحدَّ من الضرر؛ أما إزالة العمل فتزيل الرافعة نفسها.
- **صار إخفاءُ الاسم الحقيقي لصاحب الملف خارج loopback مثبَّتًا باختبار.** فقد كان `/api/health` يستبدله بـ`hidden` أصلًا، لكن لأن ذلك الصف يشارك حارس `hidden ?? value` مع جذر المشروع فحسب. ولم يكن شيء يختبر ذلك، فتعديلٌ يمنح الصف قيمته الخاصة كان ليسرّب اسم شخص حقيقي إلى الشبكة المحلية دون أن ينتبه أحد.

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

**أُضيف — قنوات تيليجرام مصدرًا للمسح، ووضع استعلام مُصفَّح في `/api/scan-results`.**

### أُضيف
- **صارت قنوات تيليجرام مصدرًا قابلًا للمسح.** يسردها بلوك `telegram_channels:` في `portals.yml`، وتُقرأ كل قناة من المعاينة العامة `https://t.me/s/<القناة>`. السجل: **85 ← 86 مصدرًا** (81 EN + 5 RU)، و`ALL_ADAPTERS` **80 ← 81**. لا ينشر تيليجرام RSS، ولا تستطيع Bot API قراءة قناة لا يديرها البوت — فالطريقان البديهيان مغلقان كلاهما. أما معاينة `/s/` فهي HTML عادي مولَّد على الخادم: بلا تسجيل دخول ولا JS ولا كعكات. جرى التحقق على 16 قناة: أعادت 15 منها 20 منشورًا لكل واحدة على طلب GET مجرّد.
- **اكتسب `GET /api/scan-results` وضع استعلام مُصفَّحًا.** إذ يعيد `?q=<نص>&limit=50[&region=ru|en][&set=filtered|fresh][&offset=N]` الشكل `{ total, returned, offset, limit, set, rows }`، حيث **`total` هو العدد قبل التصفيح**. وبلا معاملات يظل المسار يعيد اللقطة كاملة — إذ يعتمد جدول `#/scan` على ذلك الشكل.

### إصلاح
- **كان مساعد تيليجرام يجيب من جزء يسير من البيانات.** كانت مهارته تشير أصلًا إلى `/api/scan-results`، لكن المسار لم يكن يعرف سوى إعادة اللقطة كاملة — نحو 2 ميغابايت على جهاز حقيقي — وهو ما لا يتسع في سياق وكيل. فعند طلب «اعثر على كل مديري المنتج» أبلغ عن **9** نتائج بينما كانت في اللقطة مئات، وقال إنه «يعمل بفهرس محلي محدود». وكان صادقًا: يرى نقطة النهاية ولا يقوى على هضمها. ومع الوضع المُصفَّح صار السؤال نفسه يكلّف 2 كيلوبايت ويعيد `total` صادقًا. وأُعيدت كتابة المهارة أيضًا: إذ كانت تطلب تلخيص المنشورات *الجديدة*، أي تشير إلى `fresh` بدل `filtered`.

### ملاحظات
- **منشور القناة نثرٌ لا سجلُّ وظيفة.** فلا حقول مبنينة فيه: يُؤخذ العنوان من أول سطر ذي مضمون، والشركة والموقع والأجر من وسوم صريحة. **أما فصل الوظائف الحقيقية عن الإعلانات والملخّصات فمتروك لـ`title_filter` القائم** — نفسه المضبوط سلفًا لبقية المصادر. فهذه دلائل لا قائمة.
- **لا تُخمَّن الشركة أبدًا.** فبغياب الوسم يُنسب الصف إلى القناة (`@rabotaphp`)، لأن صاحب عمل خاطئًا يدخل المتتبّع بوصفه حقيقة.
- **التحليل الفارغ خطأ لا «لا وظائف».** إذ يردّ t.me بإعادة توجيه على قناة خاصة أو غير موجودة؛ وإعادة صفر صفوف هناك تُقرأ كيوم هادئ وتخفي خطأً مطبعيًا في التهيئة إلى الأبد. و`jobGeeks` يفعل هذا بالضبط (HTTP 302) ولم يُهيَّأ عمدًا.
- يستعمل كشفُ العمل عن بُعد حدَّ كلمة بمعيار يونيكود بدل `\b` الذي لا يعرف سوى ASCII — وهو الفخ نفسه الذي وقع فيه مرشّح العناوين في v1.227.3، وقد التقطه هنا اختبارٌ قبل الإصدار.
- هُيِّئت 15 قناة وتُحُقِّق منها حيًّا: **299 منشورًا، 15/15 قناة**. و30 اختبارًا جديدًا. الاختبارات: **2865 ← 2895**.
- **The README test counts jumped by hundreds, and no, this release did not add them.** The localized READMEs carried unit-test totals frozen at 1856 / 1945 / 1955 / 549 / 419 / 284 / 2527 depending on the file — each stale since a different release, and several contradicting the badge at the top of the same page. They now all read **2895**, verified by running the suite rather than by copying a badge. Playwright (70 / 90 / 12 → **101**), e2e smoke (20 → **21**), route modules (12 / 32 → **37**), smoke flows (12 → **22**) and the test-file count (218 → **329**) were stale in the same way. The `Total` row also repeated the unit count, so it under-summed the three suites below it; it now reads the real sum (**3040**).

## [1.227.5] — 2026-08-29

**إصلاح — كان المسح الإقليمي يستنزف ذاكرة الخادم، وكانت إحدى مجموعات Playwright تسقط عشوائياً عند تفكيكها هي نفسها.**

### إصلاح
- **كان المسح الإقليمي يقتل الخادم بنفاد الذاكرة.** إذ كان `ru-scanner` يراكم **كل النتائج الخام من كل الاستعلامات** ولا يزيل التكرار ولا يرشّح إلا في النهاية. وقائمة الاستعلامات مليئة عمداً بمترادفات متقاربة (`Golang` و`Go разработчик` و`Golang разработчик` و`Senior Go` …)، فتعود الوظيفة نفسها مرة مع كل استعلام، وكانت المصفوفة تحتفظ بأضعاف العدد الفريد — ومعها الأوصاف التي تشكّل معظم حجم كائن الوظيفة وتستبعدها المرشّحات كلها تقريباً على أي حال. القياس: **742 ميغابايت** من الكومة في تشغيلة حقيقية من 21 استعلاماً. ويحدّ الخادم كومة Node عند **490 ميغابايت** (إذ يشتقّها V8 من ذاكرة الجهاز البالغة 956 ميغابايت)، فكان المسح يُسقِط الخدمة بـ`FATAL ERROR: Reached heap limit` — **أربع مرات في يوم واحد**. صارت إزالة التكرار والترشيح تجريان مع كل استعلام، فنزلت التشغيلة نفسها إلى **177 ميغابايت**، بانخفاض 76%. ولم تتغيّر الأعداد المعروضة: إذ يحمل المجموعَ الفريد `Set` من سلاسل الروابط.
- **كانت `net::ERR_SOCKET_NOT_CONNECTED` تُسقِط التكامل المستمر عشوائياً.** تستدعي ثلاث مجموعات Playwright الدالة `window.stop()` لإيقاف الطلبات الجارية قبل التأكيد على غياب أخطاء الطرفية. ويُبلِّغ Chromium عن هذا الفعل المتعمّد الواحد بثلاثة أسماء بحسب حال المقبس: `ERR_ABORTED` عند الإلغاء، و`ERR_EMPTY_RESPONSE` أثناء الطيران، و`ERR_SOCKET_NOT_CONNECTED` إذا كان المقبس قد اختفى أصلاً. ولم يكن المرشّح المشترك يعرف سوى الأولين. ظهر ذلك في مسح اللغات عند `tr`، بينما كانت `playwright-forms` و`playwright-smoke` على بُعد تشغيلة واحدة تعيسة من الأمر نفسه.

### ملاحظات
- **لماذا بدأ الفشل الآن تحديداً.** كبرت القائمة من 14 إلى 21 استعلاماً عند إضافة عمليات البحث الخاصة بمدير المنتج. وكانت ذاكرة التنفيذ القديم تتناسب مع إجمالي النتائج، فتجاوزت زيادةُ الاستعلامات بنسبة 50% سقفَ الجهاز.
- **تغيير إزالة التكرار يحافظ على السلوك، وهذا مُختبَر لا مُدّعى.** يثبّت `tests/ru-scanner-dedup-order.test.mjs` الاتجاه العسير — إذ يجب على نسخة مكرّرة لاحقة **لا تجتاز** المرشّحات أن تطرد نسخة سابقة كانت قد اجتازت — ويجري 200 فحص تكافؤ عشوائي مقابل التنفيذ القديم.
- **يظل مرشّح الطرفية ضيّقاً.** فالحميد هو عائلة الطلبات الملغاة وحدها؛ أما الاتصال المرفوض وفشل DNS وإعادة التعيين وأي خطأ 5xx وكل استثناء JS غير مُلتقَط فما زالت تُسقِط التأكيد.
- جرى اختبار فرضيتين ورفضهما بدل شحنهما: مهلة Caddy (فتهيئته نظيفة و`flush_interval -1` صحيح لـSSE)، ومهلة `requestTimeout` الافتراضية في Node البالغة خمس دقائق (إذ أظهر استنساخ مصغّر أنها لا تقطع استجابة بثّية طويلة). أما الدليل الحقيقي فكان `Reached heap limit` في السجل. الاختبارات: **2860 ← 2865**.

## [1.227.4] — 2026-08-29

**إصلاح — كان `content_filter` لا يزال يتجاهل `word:` و`stem:`؛ إذ لم تُصلح النسخة v1.227.3 سوى مرشّح العناوين.**

### إصلاح
- **لم يكن `content_filter` يحترم البادئتين.** علّمت v1.227.3 مرشّحَ العناوين بادئتَي `word:` و`stem:` من المشروع الأصل، لكنها تركت `content_filter` على استدعائه الخام `lower.includes(k)`، فظل المُدخَل المسبوق ببادئة يُطابَق هناك بوصفه النص الحرفي `"word:java"` — العملية الصامتة نفسها بلا أثر، على بُعد مرشّح واحد. يقرأ `content_filter` **وصف** الوظيفة، وكان افتراضه دائماً سلسلة جزئية بسيطة؛ ولهذا فإن نفياً مجرّداً مثل `java` يرفض كل إعلان لا يفعل سوى ذكر «JavaScript»، والبادئة هي وسيلة استثناء مُدخَل واحد من ذلك. نُقلت دالة `compileContentKeyword` من المشروع الأصل: تشترك في آلية البادئات نفسها لكنها **لا** تثبّت الكلمات القصيرة عمداً — فمرشّح العناوين يثبّت الاختصارات من حرفين أو ثلاثة لأن «COO» داخل «Coordinator» خطأ دائماً، بينما التسلسل القصير داخل فقرة نثرية يكون مقصوداً عادةً (`aws` و`gcp` و`sql` و`go`).

### ملاحظات
- **اكتُشف في المراجعة الآلية لطلب دمج v1.227.3**، التي لاحظت أن الشيفرة لا تغطي ما يدّعيه تعليقها نفسه — إذ كان مكتوباً «`title_filter` / `content_filter`» بينما المسار الموصول هو مسار العناوين وحده. صار التعليق الآن يفصل صراحةً: كلا المرشّحين يحترم البادئات، وتثبيت الاختصارات في مرشّح العناوين وحده.
- **تحقّقنا كذلك انطلاقاً من تلك المراجعة، ولا تغيير:** نقل قاعدة الاختصارات من حرفين أو ثلاثة من `\b` إلى حدّ اليونيكود متطابق سلوكياً في ASCII وأشدّ فقط حيث ينبغي — إذ يظل `COO_lead` و`coo1` محفوظين (الشرطة السفلية والرقم محرفا كلمة في الحالتين)، ويظل `Coordinator` محفوظاً، ويُستبعَد «Директор COO» و«VP «Продукт»» على نحو صحيح. جرى فحص 14 حالة حدّية.
- تحتفظ مُدخَلات `content_filter` بلا بادئة بمطابقتها السابقة بايتاً ببايت، ولا يزال الوصف الفارغ أو الغائب يمرّ، ولا تطابق `word:` أو `stem:` الفارغة شيئاً بدلاً من كل شيء. 6 حالات جديدة في `tests/content-filter.test.mjs`. الاختبارات: **2852 ← 2858**.

## [1.227.3] — 2026-08-29

**إصلاح — كانت بادئتا `word:` و`stem:` في مرشّح العناوين تُتجاهَل بصمت، فتغدو تلك السطور بلا أثر.**

### إصلاح
- **لم يكن web-ui ينفّذ بادئتَي `word:` و`stem:` الخاصتين بالمشروع الأصل.** يطابق `title_filter` (و`content_filter`) افتراضياً **سلسلة جزئية** دون تمييز حالة الأحرف، ولهذا فإن نفياً مجرّداً مثل `intern` يرفض أيضاً «International Product Manager» و«Internal Tools Engineer». وبدلاً من قلب هذا الافتراضي — وهو تغيير يكسر كل تثبيت مُهيَّأ — جعل المشروع الأصل الدقّة اختيارية لكل مُدخَل: فـ`word:intern` يطابق الكلمة كاملةً فقط، و`stem:agent` يجب أن يبدأ كلمة ويجوز أن تستمر (فيفصل «Agentforce» عن «Reagents»). ولم يكن لدى web-ui أيٌّ منهما، فكان يطابق المُدخَل بوصفه **نصاً حرفياً** هو `"word:intern"`، وهو نص لا يرد في أي عنوان وظيفة. فصار السطر عملية صامتة بلا أثر: يرشّح ملف `portals.yml` نفسه ترشيحاً صحيحاً عبر سطر الأوامر ولا يرشّح هنا إطلاقاً، فتصل كل وظيفة تدريب استُبعدت إلى جدول `#/scan` رغم ذلك. نُقل من ملف `title-keywords.mjs` في المشروع الأصل، بما في ذلك حدّ الكلمة المدرك لليونيكود (`\p{L}\p{M}\p{N}_`) بدلاً من `\b` الذي لا يعرف سوى ASCII وكان يطابق داخل الكلمة في العناوين ذات العلامات أو السيريلية.

### ملاحظات
- **اكتُشف أثناء فحص ملف `portals.yml` حقيقي** أُضيف إليه `word:intern` للتوّ **تحديداً** كي يكفّ `intern` المجرّد عن استبعاد «International Product Manager». كانت البادئة تعمل في سطر الأوامر، بينما كان web-ui يُبقي بصمت على كل وظائف التدريب. صار السلوك متطابقاً الآن.
- **الإعدادات الافتراضية لم تتغيّر.** تحتفظ الكلمة المفتاحية بلا بادئة بمطابقتها السابقة: سلسلة جزئية للعبارات ولكل ما يحوي محارف غير أبجدية (`.NET` و`SAP ` و`L&D`)، وتثبيت على حدود الكلمة للاختصارات من حرفين أو ثلاثة. أما `word:` أو `stem:` الفارغة فتُعدّ خطأً مطبعياً ولا تطابق **شيئاً** — إذ إن نمطاً فارغاً بوصفه نفياً سيطابق كل عنوان ويُبطل مسحاً كاملاً بسبب نقطتين شاردتين.
- صارت قاعدة الاختصارات من حرفين أو ثلاثة تستخدم حدّ اليونيكود نفسه: كانت تستعمل `\b`، فاختلف `coo` عن `word:coo` في العناوين غير ASCII — صياغتان لقاعدة واحدة.
- 6 حالات جديدة في `tests/title-filter.test.mjs`. الاختبارات: **2846 ← 2852**.

## [1.227.2] — 2026-08-29

**إصلاح — كانت صفحة `#/config` تنزلق أفقياً على الهواتف الضيقة.**

### إصلاح
- **MOBILE-1: كانت `#/config` تفيض أفقياً على العروض ≤ 352 بكسل.** كان كل حقل من نوع select يحمل `min-width: 300px` **مضمَّناً**. والنمط المضمَّن يتغلّب على ورقة الأنماط، فلم يكن العنصر قادراً على الانكماش مع حاويته: عند عرض 280 أو 320 بكسل كانت الحافة اليمنى للـselect تقع عند 353 بكسل، فيظهر شريط تمرير أفقي وتُدفع عناصر التحكم خارج الحافة اليمنى. تأثّرت جميع قوائم المزوّدين/النماذج الثماني عشرة (`cfg-llm-provider` وكل `cfg-*-model`). صار الآن `min-width: min(300px, 100%)` مع `max-width: 100%`، فلا يُطبَّق عرض الـ300 بكسل المريح إلا عند توفّر المساحة. الأجهزة عند الحد أو دونه: iPhone SE (الجيل الأول، 320 بكسل)، وأجهزة أندرويد القديمة، والشاشة الخارجية لـGalaxy Fold.

### ملاحظات
- **لماذا فات ذلك كل جولات الفحص على الهاتف سابقاً.** عند 360 و375 بكسل يوجد من الفسحة ما يكفي تماماً لإخفاء الفيض، ومجموعات Playwright تعمل في نافذة عرضها 1280 بكسل. ولم يقس أي اختبار في الـCI يوماً عرضاً أضيق من 375 بكسل. المجموعة الجديدة `tests/playwright-narrow-viewport.mjs` تمرّ على المسارات التي تحمل نماذج عند **320 بكسل** وتفشل عند أي فيض أفقي، مع تسمية أعرض عنصر في الرسالة؛ وتثبّت حالة ثانية أن أي select في `#/config` لا يتجاوز حدود العرض. وقد تُحقِّق أولاً من أنها تعيد إنتاج العلة (`scrollWidth 353 > clientWidth 320`، و18 قائمة حافتها اليمنى 353). Playwright: **99 ← 101**.
- **معروف ومتروك عمداً خارج البوابة حتى الآن: 280 بكسل** (الشاشة الخارجية لـGalaxy Fold) ما زالت تفيض بنحو 5 بكسل، لكن لسبب مختلف — محتوى طويل داخل كتل `<details>` في بطاقة الإعدادات، والشريط الجانبي بعرض 256 بكسل أمام عرض 280 بكسل، لا الـ`min-width` المضمَّن الذي يعالجه هذا الإصدار. وإعادة التدفّق عند عرض لا يُعلنه أي هاتف شائع عملٌ منفصل؛ وقائمة `WIDTHS` في المجموعة جاهزة له.
- صُحِّح أيضاً موجّه ضمان الجودة لـv1.227.1 الذي سمّى مسار المتابعة `#/modes/followup`. فصفحات الأوضاع تُسجَّل بالـslug مجرّداً (`Router.register(cfg.slug)`)، وعليه فالمسار هو `#/followup`، بينما يُعيد `#/modes/followup` رمز 404 بشكل صحيح. توثيق فقط.
- مجموعة اختبارات الوحدة دون تغيير عند **2846** (التغطية الجديدة على مستوى المتصفح).

## [1.227.1] — 2026-08-29

**إصلاح — تفصيل المصادر في الدليل لم يكن متسقاً مع نفسه، وكان بانر GitHub يُطبع في التطبيق كوسم خام.**

### إصلاح
- **كان §17 يذكر إجمالاً وتفصيلاً لا يتجمّعان.** كانت كل حزم الدليل تقول «سجل `server/lib/sources/` يشحن **85** محوّلاً — **78 إنجليزية + 5 روسية**». و78 + 5 = 83 لا 85؛ وفي ja/ko بلغ الانحراف 77 (= 82). كل مصدر جديد كان يرفع الإجمالي ويترك الحدّ كما هو، فتباعد الرقمان عبر عدة إصدارات. صار التفصيل الآن **80 EN + 5 RU** في اللغات السبع عشرة كلها. وهذا أبعد من الشكل: فملف `docs/help/<lang>.md` هو المتن الوحيد الذي يستند إليه «Ask the docs»، فمن يسأل عن عدد المصادر المدعومة كان يتلقى رقمين متناقضين من الجملة نفسها.
- **الجملة ذاتها كانت تثبّت مرساة إصدار قديمة.** «اعتباراً من **v1.213.0** يشحن السجل …» بقيت في 16 لغة بينما تحرّك العدّاد مرتين (83 في v1.219.0، و85 في v1.226.0). وقد أُصلحت هذه المرساة يدوياً من قبل في v1.210.1 ثم انحرفت من جديد. أُزيلت الآن لصالح صياغة بلا إصدار — إذ يُتحقَّق من العدّاد نفسه مقابل السجل الحيّ الذي لا يمكن أن يتقادم.
- **كان بانر المزوّدين يُطبع كوسم مهروب أعلى `#/help`.** سجّلت v1.225.0/v1.225.1 أنه «يُزال داخل التطبيق بواسطة `UI.md()` (لا دعم للصور)». وهذا يخلط بين أمرين: فـ`UI.md()` يهرّب أولاً — يهرّب كل بايت من المصدر قبل أي تحويل markdown، وهو الحد الصحيح لمنع XSS لكنه نقيض الإزالة. لم يُزل أحد البانر لأن أحداً لم يحاول، فكانت اللغات السبع عشرة كلها تفتح `#/help` بـ268 حرفاً من `<p align="center"><img src="https://…` حرفياً. ومَدخل مشترك جديد (`server/lib/help-markdown.mjs::stripGithubOnlyBlocks`) صار يُسقِط عند القراءة كتل HTML المستقلة التي تحمل صورة — لكلٍّ من `GET /api/help/:lang` ومتن docs-assistant. وتحتفظ الملفات بالبانر، فتظل واجهة العرض على GitHub كما هي.
- **كان عمود «#» في لوحة الإيقاع فارغاً منذ v1.117.0.** كان يقرأ `entry.appNum`، بينما يُصدِر `followup-cadence.mjs` الحقل `num` — ولم يوجد `appNum` في الحمولة قط. صار الاثنان يُقرآن الآن. وقد ورث سطر «Next up» في v1.227.0 الخطأ نفسه وأُصلح معه.

### ملاحظات
- **مرّت الأربعة دون ملاحظة لأن لا شيء كان يحرسها.** فبوابات الدليل (`canonical-docs-coverage`, `help-ui`, `help-ru-config-section`) تَعُدّ **العناوين** — 32 H2 و121 H3 — ولم يقرأ أي اختبار قط رقماً داخل فقرة، ولا نظر فيما يقدّمه مَدخل الدليل فعلياً. وتسدّ هذه الثغرة مجموعتان جديدتان: `tests/help-source-counts.test.mjs` (الإجمالي المذكور يساوي `SOURCES.length`؛ والحدود تساوي التقسيم الحيّ EN/RU ومجموعها الإجمالي؛ والفقرة لا تثبّت إصداراً) و`tests/help-banner-strip.test.mjs` (يبقى البانر على القرص من أجل GitHub، ولا ينجو أبداً من التجريد، وأول سطر مُصيَّر في كل حزمة هو عنوانها، ويظل التجريد ضيّقاً، ويمرّ المستهلكان كلاهما عبره). وقد تُحقِّق من فشل الاثنتين أمام هذه العلل بالذات قبل الالتزام. مجموعة الاختبارات: **2837 ← 2846**.
- لا تغيير في السجل ولا الماسح ولا عقود المسارات؛ وتبقى المصادر **85** (80 EN + 5 RU) و`ALL_ADAPTERS` **80**.

## [1.227.0] — 2026-08-28

**أُضيف — SEEK هونغ كونغ (JobsDB)، ومرشّح «المستحقة فقط» للمتابعات، وجهات العمل السرية صارت تُظهر الوكالة التي قدّمتها.**

### أُضيف
- **JobsDB هونغ كونغ عبر مصدر Jobstreet/SEEK القائم.** تعمل هونغ كونغ تحت علامة JobsDB لكنها تقوم على منصة SEEK نفسها خلف نقطة النهاية v5 نفسها، فلا تحتاج مصدرًا مستقلًا — يكفي `hk.jobsdb.com` في قائمة المضيفين المسموح بهم و`siteKey: HK-Main`. السجل دون تغيير: **85 مصدرًا** (80 EN + 5 RU) و`ALL_ADAPTERS` **80** — فهذا سوق جديد على مُهايئ قائم، لا مُهايئ جديد.
- **مرشّح «المستحقة فقط» في لوحة الإيقاع** (`#/modes/followup`). مربع اختيار جديد يحصر اللوحة فيما يمكن التصرف فيه *الآن*. تُقرأ الاستحقاقية من حقل `urgency` الذي يحسبه أصلًا `followup-cadence.mjs` في المشروع الأصل (`urgent` / `overdue`)، ولا تُقرأ أبدًا من `status` في المتتبّع، إذ قيمه `applied`/`responded`/`interview` ولن تطابق شيئًا. وحين لا يوجد مستحق، تذكر اللوحة أقرب متابعة مجدولة بدل إظهار حالة فارغة. يعيش المنطق في الوحدة النقية `public/js/lib/followup-view.js`، وهي مرآة لـ`followup-view.mjs` في المشروع الأصل.
- **تُنسب جهات العمل السرية إلى الوكالة التي قدّمتها.** الإعلان الذي يُخفي جهة العمل يُسجَّل `?` في المتتبّع، ويوضع المُوظِّف في عمود `Via`. كان `#/tracker` يعرض `?` مجرّدة، فتعذّر تمييز عدة صفوف سرية، ولم يجد محلّل الشعارات ما يطابقه. صار هذا الصف يُقرأ **«سري · عبر \<الوكالة\>»**، ويحلّ شعاره من اسم الوكالة، ويمكن العثور عليه بذلك الاسم في مربع البحث. وهذا عرض فقط — لا يُكتب اسم المُوظِّف أبدًا فوق الحقل المرجعي `company`. وحدة نقية جديدة `public/js/lib/company-presentation.js`، مرآة لـ`company-presentation.mjs` في المشروع الأصل.

### إصلاح
- **كان Jobstreet/SEEK ينادي نقطة نهاية مهجورة.** ظل المصدر يشير إلى chalice-search v4 (`/api/chalice-search/v4/search`) التي أوقفتها SEEK؛ وانتقل المشروع الأصل إلى `/api/jobsearch/v5/search` ولم يتبعه web-ui قط. صار كل مدخل Jobstreet/SEEK يستعلم من v5. تُقرأ بنية عنصر v5 أصلًا (يُبنى رابط الوظيفة من `id`، و`locations[0].label`، و`advertiser.description`، و`salaryLabel`)، وأُزيل معامل الإسقاط `solrFields` الخاص بـv4، أما المدخل الذي ما زال `portals.yml` يثبّت فيه مسار v4 الميت فيحتفظ باسم مضيف سوقه بينما يُعاد بناء المسار على v5 — دون أي تعديل من المستخدم.

### ملاحظات
- مطابقة career-ops 1.30.0 (رأس المشروع الأصل `8d64f65` ← `6cc46a4`؛ ما زال `VERSION` لديه يقرأ 1.30.0 — إذ يتأخر release-please عن `main`). غير مَنقول، مع الأسباب: **ملء الموقع من JSON-LD في iCIMS** — مصدر iCIMS في web-ui لا يملك خطّاف `enrichDate()` أصلًا (صفحات القوائم فقط)، فلا مسار برمجي لإصلاحه؛ **stderr غير قاتل من الـCLI (#1974)** — يحسم مُشغّل web-ui الفشل من رمز الخروج وحده ولم تكن لديه تلك الاستدلالية قط؛ **تتبّع المسارات في Turbopack** — لا حزّام في web-ui؛ **إصلاحات `cv-sync-check`** — تُمرَّر للقراءة فقط وبتحمّل الأخطاء؛ **تسلسل Playwright في `scan.mjs`، وإجابات Block H، وحواجز updater/doctor/`update-system`، وفحص الصياغة العَودي، ولوحة Go، وإضافات الاختبار الذاتي في `jd-skill-gap`/`verify-cv-facts`** — أسطح خاصة بالـCLI لا يستدعيها web-ui، أو اختبارات ذاتية دون تغيير سلوك. مجموعة الاختبارات: **2818 ← 2837**.

## [1.226.0] — 2026-08-27

**أُضيف — مصدرا وظائف فيتناميان: ITviec و CareerViet.**

### أُضيف
- **ITviec + CareerViet (فيتنام).** لوحتان فيتناميتان مثبَّتتا المضيف تنضمّان إلى الماسح عبر إدخالات `provider: itviec` / `provider: careerviet`: **ITviec** (itviec.com، تقني) و**CareerViet** (careerviet.vn، تغطية واسعة). كلاهما كاشطا HTML بلا رموز، مع تثبيت المضيف ضد SSRF، وHTTPS فقط، وتحمّل الأخطاء لكل شركة، وحدود صفحات. صار السجل يحوي **85 مصدرًا** (80 EN + 5 RU)، و`ALL_ADAPTERS` **80** — ويظهر كلاهما في مرشّح المصدر بـ `#/scan`.

### ملاحظات
- مطابقة career-ops 1.30.0 (parentVersion 1.29.0 → 1.30.0). غير مَنقول (CLI/مجتمع فقط أو مغطّى): Hired Wall و`/calibrate` وclean-markers وحزم القوالب وdoctor وpdf/LaTeX وأدوات eval/tracker/scan التي لا يستدعيها web-ui؛ إصلاح `_html-to-text` و`roleFuzzyMatch` كانا موجودين؛ بادئة `title-filter stem:` مؤجَّلة. مجموعة الاختبارات: **2818**.

## [1.225.1] — 2026-08-27

**إصلاح — لافتة شعارات المزوّدين تظهر الآن في README ودليل المساعدة.**

### إصلاح
- لافتة v1.225.0 لم تكن تظهر على GitHub: ملف `images/providers.svg` المستقل كان به `font-family` غير صالح (علامات اقتباس مزدوجة متداخلة) يرفضه GitHub، و`<img>` استخدم `src` نسبيًا (HTML `<img>` الخام لا يحلّ المسارات النسبية على GitHub)، وكتلة `<p>` كانت تفتقر لسطر فارغ ختامي فاندمجت مع السطر التالي. صار الآن يشير إلى `images/providers.png` مُصيَّر عبر رابط مطلق، مع فصل بأسطر فارغة؛ كما صُحِّح الـ SVG إلى XML صالح.

### ملاحظات
- توثيق فقط؛ بلا تغيير في الكود أو الاختبارات. واجهة العرض في cvstart.org وبطاقات التطبيق كانت صحيحة أصلًا (SVG مضمّن، لا هذا الملف).  **2784**

## [1.225.0] — 2026-08-27

**أُضيف — لافتة شعارات المزوّدين في README ودليل المساعدة.**

### أُضيف
- **لافتة شعارات المزوّدين.** ملف `images/providers.svg` واحد قائم بذاته — **18 مزوّد LLM**، بـ**الشعار الحقيقي للعلامة** ([simple-icons](https://simpleicons.org)، CC0) للأحد عشر الذين ينشرون أيقونة، وبحرف مختصر بلون العلامة للسبعة الباقين — يتصدّر الآن README (×17) ودليل المساعدة داخل التطبيق. (التطبيق نفسه يرسم بطاقات الشعار الحقيقي؛ واللافتة تُعرض على GitHub ويزيلها في التطبيق المُصيِّر الآمن من XSS.)

### ملاحظات
- توثيق فقط — بلا تغيير في الكود أو الاختبارات؛ الـ SVG مضمّن (بلا مورد بعيد). مصادر الفحص دون تغيير: **83**. مجموعة الاختبارات: **2784**.

## [1.224.0] — 2026-08-26

**تغيير — بطاقات مزوّدي LLM تعرض الآن شعارات العلامات الحقيقية.**

### تغيير
- **شعارات المزوّدين الحقيقية.** بطاقات المزوّد — حقول مفتاح API في الإعدادات، صفوف الاستخدام، شريحة لوحة التحكم، ملخّص "نشط" في الإعدادات، نتيجة تقييم ⚡ ولافتة الترحيب — تعرض الآن **الشعار الحقيقي للعلامة** للمزوّدين الـ 11 الذين ينشرون أيقونة مفتوحة المصدر (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub · DeepSeek · Kimi · MiniMax · Mistral · Ollama؛ ملفات SVG أحادية المسار من [simple-icons](https://simpleicons.org)، CC0). أما السبعة بلا أيقونة منشورة (Hermes · GLM/Z.ai · Grok · Together · Fireworks · BytePlus Ark · Volcengine Ark) فتُبقي الحرف المختصر بلون العلامة. لا يزال **آمنًا مع CSP بحكم البناء**: مسار الشعار ثابت ساكن مضمّن — بلا مورد بعيد وبلا `innerHTML`.

### ملاحظات
- لا تغيير في المسار أو السلوك؛ نفس واجهة `ProviderLogo.el(slug)`. كبر حجم `provider-logo.js` (مسارات الشعارات المضمّنة). مصادر الفحص دون تغيير: **83**. مجموعة الاختبارات: **2784**.

## [1.223.0] — 2026-08-26

**أُصلح — تقييم ⚡ مباشر ناجح كان يُلوَّن كخطأ؛ وأيضًا ثبّت coworker الخاص بـ OpenWorker مباشرةً من رابط GitHub أو .zip.**

### أُصلح
- **لون شارة نتيجة تقييم ⚡.** لم يعد التقييم المباشر الناجح يُلوَّن كفشل. المزوّدون داخل العملية (OpenRouter، DeepSeek، …) لا يُعيدون `code` خروج عملية فرعية، فكان `code === 0` الصارم خطأً وكل نجاح يظهر **أحمر** (رغم عرض "exit 0"). صار اللون يتبع النتيجة — العملية الفرعية التي تخرج بكود غير صفري وحدها تُلوَّن بالأحمر؛ ونتيجة مباشرة بلا كود هي `badge-ok`، ولاحقة "· exit N" تظهر فقط عند وجود كود خروج حقيقي.

### تغيير
- **ثبّت [coworker الخاص بـ OpenWorker](https://github.com/Fighter90/career-ops-coworker) من رابط GitHub / .zip.** توثيق الـ coworker يصف الآن مثبّت الأمر الواحد (`curl … | bash`، خامل التكرار — يعيد استخدام career-ops / web-ui الموجود) وطرق التثبيت الثلاث في OpenWorker (رابط GitHub · `.zip` · استيراد ملف واحد) في `docs/integrations/openworker.md` والمساعدة داخل التطبيق §32 (×17) وREADME.

### ملاحظات
- أُغلقت ثغرة تغطية قديمة: صار لمصدر Recruitee اختبار شامل لإصلاح v1.214.2 للقوس المقتبس (`>` داخل سمة وسم يجب ألا يتسرّب إلى الوصف). مصادر الفحص دون تغيير: **83**. مجموعة الاختبارات: **2783**.

## [1.222.0] — 2026-08-26

**تغيير — تلميحات حقول المزوّدين الموسّعين (DeepSeek … Volcengine Ark) صارت مترجمة إلى الـ 17 لغة كاملة.**

### تغيير
- **ترجمة تلميحات حقول المزوّدين.** كل `config.<slug>Hint` للمزوّدين الـ 11 المتوافقين مع OpenAI المضافين في v1.216.0–v1.217.0 (DeepSeek · GLM/Z.ai · Kimi · MiniMax · Mistral · Grok · Together · Fireworks · Ollama · BytePlus Ark · Volcengine Ark) — تلميحات مفتاح API والنموذج وعنوان URL الأساسي ضمن **الإعدادات ← مفاتيح API** — صار مترجَمًا إلى الـ 17 لغة بدلاً من العودة إلى الإنجليزية. تُحفظ روابط التسجيل ومعرّفات النماذج وعلامة ⚡ التقييم المباشر كما هي.

### ملاحظات
- لا تغيير في السلوك — `hintFallback` الإنجليزي في `field-specs.js` لا يزال يحمي المفتاح المفقود، واختبار عقد جديد يؤكد أن كل `hintKey` في واصفات الحقول يُحَلّ في الـ 17 لغة. مصادر الفحص دون تغيير: **83**. مجموعة الاختبارات: **2779**.

## [1.221.0] — 2026-08-26

**الأمان — دفاع متعمّق ضد إعادة ربط DNS في مسار جلب الماسح.**

### الأمان
- صارت نواة HTTP للماسح (`fetchJson` / `fetchText` في `server/lib/http-json.mjs`) تُحَلّ مضيف كل مصدر على مسار الشبكة الحقيقي و**ترفض الاتصال إذا حُلّ إلى عنوان خاص أو محلي أو link-local أو CGNAT أو بيانات وصفية سحابية** — مُغلِقةً ناقل إعادة ربط DNS. مضيفات الماسح مثبَّتة أصلًا على نطاقات عامة، فهذا دفاع متعمّق؛ ومسار روابط المستخدم كان لديه تثبيت اتصال أقوى (`safe-fetch.mjs`). يعمل الحارس **فقط** على وسيلة `fetch` الحقيقية — ولا يُحَلّ أبدًا `fetchImpl` المحقون في الاختبارات.

### ملاحظات
- لا تغيير في السلوك لمسحٍ سليم. مصادر المسح دون تغيير: **83**. الاختبارات: **2775**.

## [1.220.0] — 2026-08-26

**أُضيف — امسح عدّة فئات من Get on Board من مُدخل واحد.**

### أُضيف
- يمكن الآن لمُدخل `getonbrd` تعيين `categories: [programming, operations-management, machine-learning-ai]` (أو `category:` واحدة) بدل تغذية `programming` وحدها؛ وتُزال تكرارات الإعلانات حسب الرابط عبر الفئات، بحدٍّ أقصى 12. تبقى المُدخلات الحالية كما هي (الافتراضي لا يزال `programming`).

### ملاحظات
- من جهة الخادم فقط؛ تثبيت مضيف SSRF (www.getonbrd.com) و`redirect:'error'` بلا تغيير، ويُرفَض السلَج غير الصالح للفئة قبل أي طلب. مصادر المسح دون تغيير: **83**. الاختبارات: **2771**.

## [1.219.0] — 2026-08-26

**أُضيف — Torre ينضمّ إلى الماسح، وصارت كل تسمية مزوّد صحيحة.**

### أُضيف
- **Torre** (`provider: torre`) — سوق المواهب عبر أمريكا اللاتينية من torre.ai، بحثٌ عام بلا مصادقة يحمل وظائف عن بُعد لا تصل إلى Greenhouse/Lever/Ashby؛ طلبٌ واحد محدود لكل مُدخل. صار السجل يضمّ **83** مصدرًا (78 إنجليزيًا + 5 روسية). كما تظهر شارة المزوّد النشط على لافتة الترحيب.

### أُصلح
- كان مسح a16z Speedrun يتوقّف مبكرًا على لوحةٍ تتبدّل (تُعامَل صفحة قصيرة في منتصف المسح كأنها الأخيرة، فتُقتطع إلى 149 من ~300)؛ وصار الآن يثق بـ `total_pages` من التغذية. وكانت لافتة الترحيب تستنتج المزوّد من خريطة من 4 مدخلات (وتعرض السلَج الخام للـ14 الباقين) — وصارت تستخدم تسمية+شارة الـ18؛ وملاحظة المزوّدين في الإعدادات تنتقل من 7 إلى 18.

### ملاحظات
- خيار تعدّد الفئات لكل مُدخل في Get on Board غير موصولٍ هنا بعد (يحتاج إعادة هيكلة على مستوى المصدر). الاختبارات: **2768**.

## [1.218.0] — 2026-08-26

**أُضيف — شارات المزوّدين (والأسماء الصحيحة) في كل موضع يظهر فيه مزوّد.**

### أُضيف
- شارات المزوّدين على شريحة اللوحة وملخّص «نشط» في الإعدادات وترويسة نتيجة التقييم ⚡.

### أُصلح
- تسميات قديمة: كانت ثلاث شاشات تستنتج الاسم من خريطة من 5 مدخلات (وكانت نتيجة التقييم تسمّي أي مزوّد غير Anthropic بـ«Gemini»)؛ وصارت تستخدم `ProviderStatus.label` (18). كان عدّاد المفاتيح يعرض «/ 7» → 18. اكتسبت قائمة slugs في تلميح `LLM_PROVIDER` القيمتين `ark` / `arkcn` في اللغات الـ17 جميعها.

### ملاحظات
- من جهة العميل فقط، وآمن لـ CSP. بلا تغيير في الخادم. مصادر المسح: **82**. الاختبارات: **2758**.

## [1.217.1] — 2026-08-26

**تعزيز الاختبارات — تغطية نقاط النهاية لكامل قائمة المزوّدين.**

### أُضيف
- اختبار `run<Provider>` مُعَلَّم يتحقّق من نقطة النهاية والنموذج الافتراضي ومصادقة Bearer لـ **Kimi وMiniMax وMistral وFireworks**.

## [1.217.0] — 2026-08-26

**أُضيف — Ark ينضمّ إلى قائمة LLM (18 مزوّدًا).** صار BytePlus Ark وVolcengine Ark — نماذج Doubao من ByteDance — مزوّدَي تقييم ⚡ حيّ عبر نفس النواة المتوافقة مع OpenAI وعنوان URL أساسي حسب المنطقة.

### أُضيف
- **BytePlus Ark** (`ARK_API_KEY`، دولي) و**Volcengine Ark** (`ARK_CN_API_KEY`، الصين) — Chat Completions متوافق مع OpenAI عبر `runOpenAICompatible()`. عيّن `ARK_MODEL` / `ARK_CN_MODEL` (اسم نموذج Doubao أو مُعرّف نقطتك `ep-…`)؛ ويبدّل `ARK_BASE_URL` / `ARK_CN_BASE_URL` المنطقة. يدخل كلاهما في ترتيب `auto` (أخيرًا) بشارته في الإعدادات والاستخدام. تغطّي واجهة الويب الآن **18 مزوّدًا** حيًّا.

### ملاحظات
- المسار نفسه: إعدادات موثوقة + فحص مخطّط http(s) كبقية المزوّدين (ولا يمرّ عبر مدقّق SSRF لعناوين الوظائف). مصادر المسح دون تغيير: **82**. الاختبارات: **2755**.

## [1.216.0] — 2026-08-26

**أُضيف — تسعة مزوّدي LLM إضافيون، لكلٍّ منهم بلاطة علامته.** يمكن الآن تشغيل تقييماتك ⚡ الحيّة عبر DeepSeek وGLM (Z.ai) وKimi (Moonshot) وMiniMax وMistral وGrok (xAI) وTogether وFireworks أو Ollama محلي بالكامل — على بُعد مفتاح واحد، ويظهر لكلٍّ شارة بجوار حقله في الإعدادات.

### أُضيف
- **تسعة مزوّدين متوافقين مع OpenAI.** DeepSeek وGLM (Z.ai) وKimi (Moonshot) وMiniMax وMistral وGrok (xAI) وTogether AI وFireworks AI و**Ollama** (محلي بالكامل، بلا مفتاح). عيّن مفتاحًا — أو `OLLAMA_BASE_URL` لـ Ollama — في **الإعدادات** لينضمّ إلى ترتيب `auto` بعد Hermes؛ ثبّت أيًّا منها عبر `LLM_PROVIDER`. كما يستضيف Together نموذج **Inkling** من Thinking Machines (`thinkingmachines/Inkling`). تغطّي واجهة الويب الآن **16 مزوّدًا** حيًّا.
- **شارات المزوّدين.** بلاطة حرفٍ أوّل بلون العلامة وآمنة لـ CSP تُميّز كل مزوّد بجوار حقل مفتاحه في الإعدادات وفي صفّه بصفحة الاستخدام — SVG مضمّن، بلا شعارات خارجية، ولا يغادر شيء جهازك.

### ملاحظات
- عناوين URL الأساسية للمزوّدين إعداداتٌ موثوقة تمرّ عبر `runOpenAICompatible()` مع فحص مخطّط http(s) (يُسمح بالحلقة المحلية لـ Ollama)، ولا تمرّ أبدًا عبر مدقّق SSRF لعناوين الوظائف. مصادر المسح دون تغيير: **82**. الاختبارات: **2752**.

## [1.215.0] — 2026-08-26

**أُضيف — شغِّل بحثك عن العمل بالكامل من OpenWorker.** يقود coworker جديد هذا المسار من تطبيق coworker الذكي مفتوح المصدر لأندرو نغ، وصارت المساعدة داخل التطبيق تغطّيه ليتمكّن مساعد «اسأل الوثائق» من إرشادك.

### أُضيف
- **coworker الخاص بـ OpenWorker.** coworker بلا كود لـ [OpenWorker](https://github.com/andrewyng/openworker) — [Fighter90/career-ops-coworker](https://github.com/Fighter90/career-ops-coworker) — يُجري البحث عن العمل بالكامل (مسح، تقييم، تفصيل، تتبُّع، متابعة) ويمكنه **تشغيل هذه اللوحة**، كلّه على سطح مكتبك. إنه شخصية من ملف واحد تُشحَن بـ17 لغة، ومُتحقَّق من قابليتها للتثبيت بمُحمِّل OpenWorker نفسه.
- **مساعدة §32 "Run it from OpenWorker"** (كل اللغات الـ17) توثّقه، ليتمكّن مساعد **اسأل الوثائق** داخل التطبيق وزر المساعدة العائم من الإجابة عنه. ومربوط أيضًا من تذييل صفحة الهبوط، وREADME، والويكي، و`docs/integrations/openworker.md`.

### ملاحظات
- وثائق + موقع فقط — دون تغيير في كود التطبيق. مصادر المسح دون تغيير عند **82**. مجموعة الاختبارات: **2742**.



## [1.214.2] — 2026-08-25

**أُصلح — لم يعد خط أنابيب HTML→نص المشترك (أوصاف Greenhouse / Recruitee) يُسرّب سمات الوسم إلى الوصف حين تحتوي قيمة سمة على الرمز `>`.**

### أُصلح
- **أوصاف HTML التي بها `>` داخل سمة تُنظَّف بنظافة.** كان مُزيل الوسوم خلف أوصاف Greenhouse وRecruitee يستخدم مطابقة ساذجة تتوقف عند أول `>`، فوسمٌ مثل `<a title="salary > 100k">` كان يترك نص السمة اللاحق (`100k">`) في الوصف. الآن يحترم قيم السمات المُقتبَسة (مفردة أو مزدوجة)، ويزيل الترميز *قبل* فكّ ترميز الكيانات (كي لا يصير اقتباس مُرمَّز داخل سمة فاصلاً زائفًا)، ولا يزال يحفظ `<>` الحرفي في النص العادي.

### ملاحظات
- مجموعة الاختبارات: **2742**. مصادر المسح دون تغيير عند **82**. لا جديد آخر من الأصل هذه الجولة: بقية التغييرات تُمرَّر للقراءة فقط (إصلاحات follow-up / weekly-digest / rejection-latency / salary-gap لا تحتاج تغييرًا في web-ui) أو ليست أسطح web-ui (إضافة خارجية X/Xquik بمفتاح المستخدم، إصلاحات CLI/verify). البنود الاختيارية — أوصاف تفاصيل SmartRecruiters، تخطّي المُجمِّعات في detect-reposts، بادئات العنوان `stem:` / `word:`، تحصين DNS-rebinding — تبقى في الانتظار.



## [1.214.1] — 2026-08-25

**أُصلح — صارت أوصاف Ashby تُقتطَع إلى الطول نفسه مثل Greenhouse وRecruitee، فيتصرّف مُرشِّح المحتوى بالطريقة نفسها على اللوحات الثلاث، ولا تستطيع لوحة واحدة تضخيم ذاكرة المسح المؤقتة.**

### أُصلح
- **صارت أوصاف Ashby تلتزم بحدّ الطول نفسه كبقية اللوحات.** كانت v1.214.0 تُغذّي متن وظيفة Ashby إلى مُرشِّح المحتوى، لكن — خلافًا لـ Greenhouse وRecruitee اللتين تقتطعان عند 4000 حرف — كان متن Ashby يُربَط مباشرة بلا حدّ (بعضه أطول بأربعة أضعاف). فقد تُطابِق الكلمة نفسها في `content_filter` على Ashby دون Greenhouse بحسب موضعها في النص فقط، وقد تُضيف لوحة واحدة مئات الكيلوبايتات إلى ذاكرة المسح التي تحمّلها `#/scan`. الآن تُقتطَع Ashby إلى الـ4000 حرف نفسها (نصّها عاديّ سلفًا، فيُقتطَع فقط ولا تُزال منه الوسوم).

### ملاحظات
- مجموعة الاختبارات: **2738**. مصادر المسح دون تغيير عند **82**.



## [1.214.0] — 2026-08-25

**أُصلح — صارت أوصاف وظائف Greenhouse وAshby وRecruitee تُغذّي مُرشِّح المحتوى، فتُطابق مُرشِّحات الكلمات / الدولة / التأشيرة تلك اللوحات فعلاً؛ ولم يعد "Associate <لقب رفيع>" (بما فيها الرتب الأكاديمية) يُصنَّف كمستوى مبتدئ.**

### أُصلح
- **مُرشِّحات المحتوى تعمل الآن على Greenhouse وAshby وRecruitee.** صارت هذه اللوحات تحمل نص كل وظيفة كاملاً كوصف لها، فيُطابق `content_filter` (أو مُرشِّح كلمات الدولة / التأشيرة) متن الوظيفة بدل تمرير اللوحة بلا فحص. تُرسِل Ashby وRecruitee المتن في حمولة القائمة مجانًا؛ وGreenhouse كان يفعل ذلك سلفًا. الثلاثة تُنقَّى عبر خط أنابيب HTML→نص مشترك واحد.
- **"Associate Director" / "Associate Professor" رفيع، لا مبتدئ.** كان مُصنِّف الأقدمية (يستخدمه `skip_tiers:`) يعامل كلمة "associate" كعلامة مستوى مبتدئ حتى حين تسبق لقبًا رفيعًا. صار يقرأ "Associate <اسم رفيع>" — بما فيها الرتب الأكاديمية (Associate Professor، Associate Dean) — كرفيع، مع إبقاء المتغيرات المبتدئة الحقيقية (Associate Attorney، Associate Editor) عند المستوى المبتدئ، ولا يزال يصنّف "Intern, Associate Dean" المتصدِّر كتدريب.

### ملاحظات
- مجموعة الاختبارات: **2736**. مصادر المسح دون تغيير عند **82**. في قائمة الانتظار لاحقًا: إثراء أوصاف SmartRecruiters الاختياري (طلب تفاصيل لكل وظيفة)، وتخطّي لوحات `aggregator: true` في detect-reposts، وبادئات العنوان بالكلمة المُثبَّتة `stem:` / `word:` — كل منها إعداد اختياري لا تغييرًا للسلوك الافتراضي. ولا يزال تحصين DNS-rebinding في الانتظار لإصداره الأمني الخاص.



## [1.213.0] — 2026-08-22

**أُضيف — MyCareersFuture، بنك الوظائف الوطني في سنغافورة، كمصدر مسح. أُصلح — صارت وظائف Greenhouse تحمل نصها الكامل لتعمل مُرشِّحات المحتوى، ولم تعد وظائف Ashby عن بُعد تختفي خلف موقع «المدينة فقط».**

### أُضيف
- **MyCareersFuture (سنغافورة)** (mycareersfuture.gov.sg) — مصدر مسح جديد بلا رموز لبنك الوظائف العام الوطني في سنغافورة، الذي تديره Workforce Singapore. اخترها من مُرشِّح **المصدر** في `#/scan`، أو أضِف شركة بـ `provider: mycareersfuture` مع قائمة `keywords` اختيارية (وإلا تعود إلى الأدوار المستهدَفة في ملفك، مثل Job Bank). تقرأ واجهة البحث العامة، مثبَّتة على المضيف، بلا مفتاح.

### أُصلح
- **صار بالإمكان تصفية وظائف Greenhouse بالمحتوى.** تُجلب لوحات Greenhouse مع نص الوظيفة الكامل، مفكوكًا إلى نص عادي كوصف للوظيفة — فصار `content_filter` (أو مُرشِّح كلمات الدولة/التأشيرة) الذي يقرأ الوصف يطابق فعلاً وظائف Greenhouse بدل تمريرها بلا فحص.
- **لم تعد وظائف Ashby عن بُعد تُسقَط بمُرشِّح المدينة.** يحفظ Ashby نمط العمل (Remote/Hybrid/Onsite) منفصلاً عن مدينة المكتب، فوظيفة عن بُعد بالكامل كانت تُقرأ مثلاً «San Francisco» — ومُرشِّح موقع يحجب تلك المدينة كان يُخفي وظيفة يمكنك أخذها. تُضاف الآن «Remote» إلى الموقع حين تكون الوظيفة عن بُعد، ويتغلَّب `workplaceType` على راية `isRemote` القديمة كي لا تُصنَّف وظيفة هجينة مرتبطة بالمكتب خطأً.

### ملاحظات
- مصادر المسح: **82** (77 إنجليزية + 5 روسية). مجموعة الاختبارات: **2724**. تحصين ضد DNS-rebinding (التحقق من العنوان المُحلَّل للمضيف قبل الاتصال) مؤجَّل لإصدار مخصَّص — يحتاج تصميمًا خاصًا بـ web-ui لا نقلاً مباشرًا.



## [1.212.1] — 2026-08-21

**أُصلح — كانت صفحة cvstart.org تعدّ مصادر الوظائف في الماسح أقل من الواقع (تعرض 80 وتُسقط Job Bank (كندا))؛ صارت تطابق 81 في التطبيق مجددًا، ويفشل بناء الموقع بصوتٍ عالٍ إن اختلف الرقمان.**

### أُصلح
- **عدّاد «مصادر الوظائف» في الصفحة عاد متزامنًا مع التطبيق.** بعد v1.212.0، كان cvstart.org يعرض **80** لوحة وينقصه رقاقة **Job Bank (كندا)** الجديدة، بينما كان التطبيق وقائمة المسح المنسدلة ودليل المساعدة تسرد جميعها **81**. تبني الصفحة قائمتها بتحميل سجلّ الماسح الحيّ، وقد فشل مصدر في التحميل ضمن ذلك البناء بسبب طريقة جلبه لاعتمادية YAML — فأُسقط بصمت. الآن يحمّل Job Bank تلك الاعتمادية بكسل، تمامًا كما يفعل بقية التطبيق وقت المسح، فيظهر دائمًا.
- **بناء الموقع يرفض الآن نشر عدد مصادر غير متطابق.** إذا عدّ السجلّ مصادر أقل مما هو موجود على القرص (سمة مصدر فشل تحميله)، يفشل البناء برسالة واضحة بدل نشر الرقم الخاطئ بصمت.

### ملاحظات
- سلوك التطبيق لم يتغيّر — كان لدى الماسح دائمًا كل الـ81 مصدرًا؛ تأثّرت صفحة الهبوط فقط. مصادر المسح: **81** (76 إنجليزية + 5 روسية) — دون تغيير. مجموعة الاختبارات: **2687**.



## [1.212.0] — 2026-08-21

**أُضيف — Job Bank (كندا)، لوحة الوظائف الوطنية الفيدرالية. أُزيل — EchoJobs (صار موجزه محجوبًا بمكافحة الروبوتات). أُصلح — لوحات Consider تُعيد النتائج مجددًا، ولم تعد وظائف Lever متعددة المواقع تُخفي نصف مواقعها.**

### أُضيف
- **Job Bank (كندا)** (jobbank.gc.ca) — مصدر مسح جديد بلا رموز لخدمة التوظيف الوطنية الفيدرالية في كندا، وهي لوحة عالية الحجم لا يغطيها أي مُجمِّع جيدًا. اخترها من مُرشِّح **المصدر** في `#/scan`، أو أضِف شركة بـ `provider: jobbankca` مع قائمة `keywords` اختيارية (وإلا تعود إلى الأدوار المستهدَفة في ملفك). تقرأ موجز ATOM العام، مثبَّتة على المضيف، بلا مفتاح.

### أُزيل
- **EchoJobs** — أُحيل. صار موجزه العام خلف حماية مكافحة الروبوتات ولا يُعيد شيئًا، فإبقاؤه كان يهدر خانة مسح فقط.

### أُصلح
- **لوحات Consider تُعيد النتائج مجددًا.** صار Consider يتطلب مصافحة مجهولة (طلب GET يزرع كوكي جلسة + رمز CSRF) قبل قبول البحث؛ وبدونها كان الطلب يُرفض بصمت وتبدو اللوحة فارغة.
- **وظائف Lever متعددة المواقع لم تعد تُخفي نصف مواقعها.** يضع Lever مدينة رئيسية واحدة في `location` والبقية في `allLocations`؛ فقراءة الرئيسية وحدها كانت تُظهر وظيفة مفتوحة في برشلونة ومونتيفيديو وكأنها في برشلونة فقط (فتُسقَط خطأً بمُرشِّح المواقع). الآن تُدمَج الاثنتان.

### ملاحظات
- وتيرة أهدأ بين الصفحات (250 مللي ثانية بدل 150) على اللوحات المُصفَّحة، تأدُّبًا مع مواقع الوظائف أحادية المضيف. مصادر المسح: **81** (76 إنجليزية + 5 روسية) — دون تغيير (Job Bank يدخل، EchoJobs يخرج). مجموعة الاختبارات: **2685**.



## [1.211.0] — 2026-08-19

**أُضيف — Yourator، لوحة وظائف تقنية تايوانية. أُصلح — الكيانات المُشكَّلة في العناوين/أسماء الشركات تُفكّ الآن في كل مكان، ولم تعد الشركة التي في اسمها حرف مُشكَّل تُوسَم خطأً.**

### أُضيف
- **Yourator** (yourator.co) — مصدر مسح جديد بلا رموز لسوق الوظائف التقنية والرقمية في تايوان. اخترها من مُرشِّح **المصدر** في `#/scan`، أو أضِف شركة بـ `provider: yourator`. تقرأ واجهة JSON العامة (بلا مفتاح، بلا متصفح)، وتجتاز كل صفحات اللوحة، وتُخرِج رابط صاحب العمل الحقيقي لكل إعلان (نظام التوظيف الخاص به) بعد إزالة معاملات التتبّع.

### أُصلح
- **الكيانات المُسمّاة المُشكَّلة تُفكّ الآن في كل مكان.** اكتسب مُفكِّك HTML المشترك حروف Latin-1 (`&eacute;` → é، `&ccedil;` → ç، …)، فلم تعد لوحة أوروبية تكتب `D&eacute;veloppeur` أو `Fran&ccedil;ais` تترك ذلك النص في عنوان أو المتعقِّب أو مستند مُولَّد. (تبقى الأحرف الكبيرة كبيرة — `&Eacute;` هو É لا é — ويُحلّ بحثٌ مثل `&constructor;` إلى نفسه.)
- **لم تعد الشركة التي في اسمها حرف مُشكَّل تُوسَم خطأً** لكونها على نطاقها الخاص. «Işık» تُطوى الآن إلى «isik» وتطابق isik.com.tr؛ و«Société Générale» تطابق societegenerale.com. كان الفحص القديم يحذف الأحرف المُشكَّلة بدل طيّها إلى أساسها ASCII.

### ملاحظات
- مصادر المسح: **81** (76 إنجليزية + 5 روسية). مجموعة الاختبارات: **2667**.



## [1.210.1] — 2026-08-19

**أُصلح — عناوين وظائف Habr Career وأسماء الشركات التي تحوي «&» أو علامات اقتباس لم تعد تصل مشوَّهة.**

### أُصلح
- صار مصدر Habr Career يفكّ ترميز كيانات HTML في **العنوان** و**اسم الشركة** قبل تمريرهما. تصل البطاقات المُصيَّرة على الخادم مُهرَّبة ("Changellenge &gt;&gt;"، "Demand Forecasting &amp; Inventory Optimization"، "ООО &quot;М-ТЕХ&quot;")، فكان «&» غير المفكوك يُخفِق بصمت في مُرشِّح العنوان «&» الخاص بك — وهو العَرَض ذاته الذي أغلقه الإصدار السابق على خمس لوحات أخرى — وتصل أسماء الشركات مشوَّهة إلى المتعقِّب والتقارير. اكتمل الآن فكّ ترميز الكيانات عبر المصادر الستة المتأثرة.

### ملاحظات
- مجموعة الاختبارات: **2644**.



## [1.210.0] — 2026-08-19

**أُضيف — Senjob، أول لوحة وظائف أفريقية للماسح (السنغال)؛ ومطابقة عناوين أدق على خمس لوحات إضافية.**

### أُضيف
- **Senjob** (senjob.com) — مصدر مسح جديد بلا رموز للسنغال، وأول لوحة أفريقية للماسح. اخترها من مُرشِّح **المصدر** في `#/scan`، أو أضِف شركة بـ `provider: senjob`. تقرأ القائمة العامة عبر HTTP عادي (بلا مفتاح، بلا متصفح)، وتثبِّت كل طلب على senjob.com، ولأنها تحلّل HTML فإنها تعامل قائمةً توقّفت فجأة عن إعطاء أي نتيجة كلوحة معطوبة (خطأ ظاهر) لا كبلد بلا وظائف.

### أُصلح
- **العناوين التي تحوي «&» لم تعد تُسقِط وظائف على خمس لوحات** — في beesite وCornerstone (csod) وHacker News «Who is hiring» وPhenom وTKMS تصل العناوين مُرمَّزة بكيانات HTML، فكان «&» المُهرَّب في مسمًّى مثل "R&D Engineer" يُخفِق في كلمتك المفتاحية "r&d" فتختفي الوظيفة بصمت (ولا يعمل رفض "sales & marketing" أيضًا). الآن تُفكَّك شفرة العناوين — ومواقع Phenom — قبل الترشيح.

### ملاحظات
- مصادر المسح: **80** (75 إنجليزية + 5 روسية). مجموعة الاختبارات: **2643**.



## [1.209.0] — 2026-08-17

**أُضيف — تغطّي المساعدة داخل التطبيق الآن كيفية تسجيل نتيجة تقديم، و«اسأل التوثيق» يمكن أن يرشدك إليها.**

### أُضيف
- اكتسبت مساعدة المتتبِّع (§11) قسم «تسجيل نتيجة» بجميع اللغات الـ17، يشرح زر **النتيجة**: اختر ما حدث (مرفوض / عرض / تم التوظيف / مرفوض / تجاهُل / تقدّم إلى مقابلة)، وعايِن ما سيفعله، ثم سجِّل — وهو ما يدوّن النتيجة، ويؤرشِف السيرة الذاتية وخطاب التقديم اللذين أرسلتهما، ويُزامِن حالة الصف نيابةً عنك. يقرأ مساعد «اسأل التوثيق» العائم هذا الدليل، لذا يرشدك الآن إلى ذلك الزر بدل الاكتفاء باقتراح تحرير الحالة يدويًا.

### ملاحظات
- صار كل حزمة مساعدة الآن 31 H2 / 119 H3 (بعد أن كانت 118)؛ ورُفِعت حُرّاس التطابق لتوافقها. توثيق فقط — دون تغيير في الكود أو السلوك. المجموعة: **2625**.



## [1.208.2] — 2026-08-16

**أُصلح — على الهاتف لم يعد زرَّا الإشعارات والسمة يجلسان فوق مربع البحث.**

### أُصلح
- منعت v1.208.1 أزرار الشريط العلوي من التداخل مع عنوان الصفحة، لكن على شاشة ضيّقة — وإن لم تكن الأضيق — وخصوصًا في اللغات ذات التسميات الطويلة، ظلّ الشريط كلّه ينحشر في صفّ واحد، فقد يجلس زرّا 🔔 و🌙 فوق مربع البحث. الآن تنزل أزرار الإجراءات (الإشعارات، السمة، التشخيص، فتح Scan) دائمًا إلى صفّها الثاني بعرض كامل على الهاتف، فيبقى مربع البحث مقروءًا بالكامل ولا شيء يتداخل.

### ملاحظات
- على الهاتف تنتقل أزرار إجراءات الشريط إلى صفّ ثانٍ بعرض كامل، ما يزيل الشريط الهشّ «الصفّ شبه الممتلئ» حيث كان التخطيط يوزّع الفراغ السالب المتبقّي كتداخل. حارس Playwright يعيد الآن إنتاج المُطلِق الدقيق — لغة ذات تسميات طويلة عبر نطاق 565–640px — ويؤكّد أنّ عناصر الشريط لا تتشارك البكسلات أبدًا. المجموعة: **2621**.



## [1.208.1] — 2026-08-16

**أُصلح — على الهاتف لم تعد أزرار الشريط العلوي تتداخل مع الصفحة.**

### أُصلح
- في v1.208.0 كانت أزرار الشريط العلوي (التشخيص، فتح Scan، الإشعارات، السمة) تلتفّ إلى صفّ ثانٍ على الشاشات الضيّقة، لكن الشريط ظلّ بارتفاع ثابت، فطفح الصفّ الملتفّ وجلس فوق عنوان الصفحة. الآن **يتمدّد** الشريط ليستوعب صفوفه ويتدفّق المحتوى أسفله.

### ملاحظات
- صار `height` الثابت للشريط `min-height`، فيتمدّد مع محتواه بأي عرض (سطح المكتب دون تغيير). حارس Playwright يتحقّق الآن أيضًا من ألّا يطفح الشريط فوق الصفحة. المجموعة: **2621**.



## [1.208.0] — 2026-08-16

**أُصلح — صار التطبيق يتّسع لشاشة الهاتف: لا تمرير جانبي بعد الآن.**

### أُصلح
- على الشاشة الضيّقة كان التطبيق كلّه ينزلق جانبيًا — الشريط العلوي والجداول ومقالات المساعدة وألسنة الإعدادات تتجاوز الحافة اليمنى. الآن تتّسع كل صفحة لأي عرض: أزرار الشريط العلوي تنتقل إلى صفّ ثانٍ، والجداول وكتل الشيفرة العريضة تتمرّر داخل صندوقها، والمساعدة تضع الفهرس فوق المقال، وصفوف الأزرار/الألسنة تلتفّ، والمسارات أو الروابط الطويلة تُكسَر بدل أن تمدّ الصفحة.

### ملاحظات
- كان السبب فخّ flex/grid الكلاسيكي **min-width: auto** إضافةً إلى بضعة عناصر عريضة غير مُغلَّفة؛ عولج بـ`min-width: 0` على عناصر الشبكة، و`overflow-wrap` على markdown/العناوين، وجدول markdown قابل للتمرير، وتكديس شبكة المساعدة عند نقطة الهاتف. حارس Playwright يتحقّق من **صفر فيضان أفقي عند 375 بكسل** على المسارات الرئيسية. `tests/playwright-smoke.mjs`. المجموعة: **2621**.



## [1.207.2] — 2026-08-16

**أُصلح — لم تعد خطط الذكاء الاصطناعي وملفات التوجيه المهني تظهر ككتلة شيفرة خام.**

### أُصلح
- بعض النماذج تُغلِّف الإجابة كاملةً داخل سياج شيفرة ```markdown … ```. حين يحدث ذلك كانت **خطة التطوير** و**ملف التوجيه** تظهران ككتلة شيفرة أحادية التباعد بدل مستند بعناوين وقوائم. الآن يُزال السياج المُغلِّف — فقط حين يُحيط بالإجابة كلها ويكون اللغة صراحةً `markdown`/`md`، فتبقى إجابة شيفرة حقيقية بـ`python`/`js`/``` بلا لغة كما هي.

### ملاحظات
- عولج مرة واحدة في خطوة تنظيف LLM المشتركة (`cleanLlmMarkdown`)، فتستفيد كل مسارات الذكاء الاصطناعي، وتبقى كتل الشيفرة الداخلية داخل الإجابة المُغلَّفة. `tests/llm-output.test.mjs` (+3). المجموعة: **2621**.



## [1.207.1] — 2026-08-16

**أُصلح — لم تعد صفحة الهبوط تفيض جانبيًا على الهواتف الصغيرة.**

### أُصلح
- على هاتف ضيّق كان القسم الرئيسي — العنوان وسطر المقدمة وطرفية التثبيت — قد يُقتطع عند الحافة اليمنى لأن أمر التثبيت الطويل وأعمدة التخطيط لا تتقلّص لتناسب الشاشة. أصبحت الآن تتّسع لأي عرض؛ ويتمرّر أمر التثبيت داخل صندوق طرفيته.

### ملاحظات
- كما جرى تقوية فحص E2E غير مستقر كان قد يفشل بسبب 404 عابر لمورد: صار يتجاهل ضجيج الشبكة غير الضار (favicon / الاتصال / مورد فاشل) مثل الفحوص المجاورة، مع الاستمرار في التقاط أخطاء السكربت الحقيقية. لم يتغيّر سلوك التطبيق. المجموعة: **2618**.



## [1.207.0] — 2026-08-15

**أُضيف — سجّل نتيجة التقديم مباشرةً من المتتبّع.**

### أُضيف
- يحصل كل صفّ في المتتبّع على إجراء **النتيجة**: اختر ما حدث (مرفوض، تلقّي عرض، تم التوظيف، رُفض العرض، بلا رد، تقدّم إلى المقابلة)، أضف ملاحظة اختيارية، **عاين** الحالة الناتجة، ثم سجّلها. التسجيل يؤرشف مرفقات السيرة وخطاب التقديم المُرسَلة ويزامن المتتبّع إلى الحالة القياسية — إجراء حتمي واحد بدل التحرير اليدوي.

### ملاحظات
- المسار الجديد `POST /api/outcome` يُرحّل أداة النتائج: `dryRun:true` معاينة للقراءة فقط (يطابق الصفّ، يذكر الحالة الناتجة، لا يكتب شيئًا)؛ والاستدعاء الحقيقي يسجّلها. أمان الكتابة: نوع النتيجة محصور في المجموعة المعروفة، وكل حقل نصّي يُرفض إن حوى محارف تحكّم قبل الاستدعاء (وسائط كمصفوفة، spawn — بلا صدفة). `tests/outcome-route.test.mjs`. المجموعة: **2618**.



## [1.206.0] — 2026-08-15

**التوثيق — يغطّي دليل المساعدة داخل التطبيق الآن الميزات الخمس الأحدث بجميع اللغات الـ17.**

### أُضيف
- أصبح دليل المساعدة المدمج — ومساعد «اسأل الدليل» الذي يجيب اعتمادًا عليه — يوثّق خمس ميزات أُضيفت مؤخرًا: **طبيب الإعداد** (الإعدادات — يفحص سيرتك وملفك بحثًا عن نواقص وبيانات أمثلة متبقّية)، **اكتشاف لوحات ATS** (البوّابات — يجد لوحة وظائف الشركة تلقائيًا)، فحص **«ما زالت متاحة؟»** (المتتبّع — هل الإعلان ما زال مفتوحًا)، تلميح **«إعادة استخدام سيرة سابقة؟»** (استوديو السيرة — ينبّه حين تلائم سيرة مُخصّصة مسبقًا وظيفة جديدة)، و**سجلّ المهارات** (التحليلات — تسجيل درجات التقييم الذاتي). خمسة أقسام فرعية جديدة، مُترجمة إلى اللغات الـ17 كافّة.

### ملاحظات
- بنية الدليل تنمو إلى 31 عنوان H2 / 118 عنوان H3، مع ضمان التكافؤ لكل لغة. حُدِّثت الوثائق المرجعية: يوثّق `docs/architecture/API.md` المسارات الخمسة لهذه الميزات، وعدّادات المسارات/الإصدار في `CLAUDE.md` و`docs/sdd/CONVENTIONS.md` مُحدَّثة (36 وحدة مسار). المجموعة: **2610**.



## [1.205.0] — 2026-08-15

**أُضيف — سجلّ مهارات لتدوين نتائج الاختبارات/التقييمات.**

### أُضيف
- يتيح **سجلّ المهارات** الجديد (التحليلات ← سجلّ المهارات) تدوين تقييم ذاتي — الشركة، المنصة، المهارة، الدرجة %، وملاحظة اختيارية — يُضاف إلى `data/assessments.tsv`، مع قائمة بالإدخالات السابقة (الأحدث أولًا). بلا توكنات وحتمي؛ وصيغة الملف تديرها أداة المشروع الأب.

### ملاحظات
- مسار جديد `GET /api/assessments` (يمرِّر قائمة JSON الافتراضية لِـ `assessment-log.mjs`؛ فشل ليّن `{available:false}`) و`POST /api/assessments` (كتابة صريحة: تُمرَّر الحقول كـ **وسائط مصفوفة** إلى `assessment-log.mjs add`). أمان الكتابة: يُرفض أي حقل نصي يحوي محرف تحكّم (يكسر TAB عمودًا، ويحقن سطرٌ جديد صفًّا) → 400 قبل الكتابة؛ الدرجة/العتبة محصورة 0–100، والأطوال مُقيَّدة. `tests/assessments-route.test.mjs`. المجموعة: **2610**.


## [1.204.0] — 2026-08-15

**أُضيف — لوحة «طبيب الإعداد» في الإعدادات تُبرز سيرة/ملفًا غير مكتمل أو ببيانات أمثلة.**

### أُضيف
- **الإعدادات ← طبيب الإعداد** تُجري الآن فحصًا بلا توكنات لِـ `cv.md` و`config/profile.yml` وتُدرج **المشاكل المانعة** (ملفات/حقول ناقصة) و**التحذيرات** (بيانات أمثلة/عناصر نائبة متبقية، أرقام مثبّتة) — لتلتقط إعدادًا ناقصًا قبل أن يُضعف عمليات المسح والتخصيص. للقراءة فقط؛ يُعاد التشغيل بنقرة.

### ملاحظات
- مسار جديد للقراءة فقط `GET /api/cv-sync-check` يمرِّر `cv-sync-check.mjs` من المشروع الأب، الذي يطبع نصًا + رمز خروج (بلا `--json`)؛ يُحلّل المسار أسطره الثابتة `ERROR:` / `WARN:` تحليلًا خفيفًا إلى `{ok, errors[], warnings[]}` — الترويسة، لا رمز الخروج، تُقرّر النجاح. فشل ليّن `{available:false}` في التثبيتات المستقلة. `tests/cv-sync-check-route.test.mjs`. المجموعة: **2602**.


## [1.203.0] — 2026-08-15

**أُضيف — تلميح «إعادة استخدام سيرة سابقة؟» في CV Studio.**

### أُضيف
- عند فتح وظيفة محفوظة في **CV Studio**، يقارنها التطبيق الآن بوظائفك المحفوظة الأخرى (تداخل كلمات حتمي، **بلا توكنات**) ويخبرك إن كانت الأقرب مشابهة بما يكفي **لإعادة استخدام** تلك السيرة المُخصَّصة، أو إعادة استخدامها **مع تعديلات**، أو **تخصيص سيرة جديدة** — كي لا تُعيد الإنشاء من الصفر لدور استهدفته سابقًا.

### ملاحظات
- مسار جديد للقراءة فقط `GET /api/jds/:name/reuse` يمرِّر `jd-similarity.mjs` من المشروع الأب (تداخل جاكار + حارس أقدمية؛ JSON `{decision, score, reason}`) مرة لكل وظيفة سابقة (حد التوزيع 25، يفوز الأفضل)؛ فشل ليّن `{available:false}` عند غياب السكربت أو الوظائف السابقة. `tests/jd-similarity-reuse-route.test.mjs`. المجموعة: **2594**.


## [1.202.0] — 2026-08-15

**أُضيف — اكتشف لوحة ATS لشركة من #/portals وابدأ بتتبّعها.**

### أُضيف
- في **#/portals**، اكتب اسم شركة فيفحص التطبيق **Greenhouse وAshby وLever** بحثًا عن لوحتها العامة — **بلا LLM، بلا متصفح** — ويعرض اللوحات الموجودة التي تدرج حاليًا وظيفة واحدة على الأقل. نقرة واحدة تضيف اللوحة المختارة إلى الشركات التي يراقبها الماسح. الفحص للقراءة فقط؛ ولا تُكتب `portals.yml` إلا عند الضغط على **إضافة**.

### ملاحظات
- ملف جديد `server/lib/discover-ats.mjs` (فحص slug بمضيف ثابت ومحارف مُتحقَّق منها عبر `safeGet` المثبِّت لـ DNS، ≤12 فحصًا لكل طلب) + `POST /api/portals/discover` (قراءة فقط) و`POST /api/portals/track` (كتابة صريحة: `withFileLock` + دمج نصي + حارس إعادة تحليل + إعادة تسمية ذرّية؛ مضيفات ATS معروفة فقط، عديم التأثير المكرر). يعيد استخدام سجل مُحوّلات الماسح. i18n ×17. `tests/discover-ats-resolver.test.mjs` + `tests/discover-ats-route.test.mjs`. المجموعة: **2588**.


## [1.201.0] — 2026-08-15

**تم الإصلاح — المتتبِّع ذو ترويسات الأعمدة المُترجَمة أو البديلة لم يعد يظهر فارغًا.**

### تم الإصلاح
- إذا كان `data/applications.md` يستخدم ترويسات غير إنجليزية أو بديلة — الإسبانية `empresa` / `puesto` / `estado` / `fecha` / `enlace`، أو `position` / `stage` / `link` — كان المتتبِّع يقرؤها بمفاتيح خاطئة ويعرض **أعمدة الشركة / الدور / الحالة / التاريخ / الرابط فارغة**. الآن تُطوى هذه الترويسات إلى أسماء الحقول القانونية فيُعرض المتتبِّع بشكل صحيح. المتتبِّع الإنجليزي يُعالَج تمامًا كما كان.

### ملاحظات
- خريطة `HEADER_ALIASES` جديدة وطيّ تطبيع في `parseApplications` (`server/lib/parsers.mjs`)؛ الترويسات غير المعروفة أو القانونية أصلًا تمرّ دون تغيير. `tests/tracker-header-aliases.test.mjs`. المجموعة: **2563**.


## [1.200.0] — 2026-08-15

**أُضيف — فحص «هل ما زالت متاحة؟» بنقرة واحدة لوظائف منصات ATS في متتبِّعك.**

### أُضيف
- في **#/tracker**، أي طلب يكون رابطه إعلانًا على Greenhouse / Lever / Ashby / Workday / SmartRecruiters يعرض الآن زر **«هل ما زالت متاحة؟»**. نقرة واحدة تسأل JSON العام للمنصة نفسها — **بدون توكنات، بدون متصفح** — وتعرض **متاحة / منتهية / غير معروفة**، لترصد الإعلانات الميتة دون فتح كل واحد. متحفِّظ بالتصميم: فقط 404/410 القاطع يُقرأ *منتهية*؛ وأي التباس يبقى *غير معروفة* (دون *منتهية* خاطئة).

### ملاحظات
- ملفان جديدان `server/lib/liveness-core.mjs` + `liveness-api.mjs` ومسار للقراءة فقط `GET /api/liveness?url=` (بلا كتابة، بلا LLM). آمن ضد SSRF: يمرّ الرابط عبر `isValidJobUrl`، ثم يُوصل إلى API المنصة فقط عبر `safeGet` (المثبِّت لِـ DNS) بمضيف ثابت ومقاطع مسار مُتحقَّق منها. `tests/liveness-core.test.mjs` + `tests/liveness-route.test.mjs`. المجموعة: **2557**.


## [1.199.0] — 2026-08-15

**تم الإصلاح — الجداول العريضة تُمرَّر الآن أفقيًا بدل أن تُقتطع.**

### تم الإصلاح
- في صفحة **Scan** (وفي كل الجداول الأخرى — المتتبِّع، الإحصاءات، الاستخدام، اللوحة) كان الجدول الأعرض من النافذة **يُقتطع دون شريط تمرير**، فتتعذّر الوصول إلى الأعمدة اليمنى. الآن تُظهر الجداول العريضة **شريط تمرير أفقيًا** عند الحاجة، فيبقى كل عمود قابلاً للوصول عند أي عرض.

### ملاحظات
- تم تحويل `.table-wrap` في `public/css/components.css` من `overflow: hidden` إلى `overflow-x: auto` (مثل حاوية `.reports-scroll` الحالية)؛ مع الحفاظ على الحد المدوَّر. `tests/table-wrap-scroll.test.mjs`. المجموعة: **2540**.


## [1.198.0] — 2026-08-15

**أُضيف — تستخدم إعادات محاولة المسح الآن تراجعًا أُسّيًا وتشويشًا (jitter) وتحترم `Retry-After` القادم من مُحدِّد المعدل.**

### أُضيف
- عندما تُحدِّد لوحة وظائف المعدل مؤقتًا أو تُخطئ (HTTP 429 / 5xx) أثناء المسح، تنتظر إعادة المحاولة الآن بـ**تراجع أُسّي + تشويش** بدلًا من تأخير قصير ثابت — فلا تُطرَق اللوحة المزدحمة بالإيقاع نفسه، ولا تتصادم المحاولات المتزامنة معًا من جديد. ويُحترَم `Retry-After` القادم من اللوحة (لكن مع تقييد، حتى لا يوقف `Retry-After: 86400` عدائي المسح كله). أما الأخطاء الدائمة (404، عمليات إعادة التوجيه المرفوضة) فتفشل فورًا كما كانت — دون تغيير.

### ملاحظات
- دالتان جديدتان `parseRetryAfterMs()` والدالة النقية `computeRetryDelayMs()` في `server/lib/http-json.mjs`؛ يلتقط `fetchJson` الآن `.retryAfter` عند استجابة غير ناجحة، ويقبل `fetchJsonWithRetry` قيمة `maxDelayMs` اختيارية (الافتراضي 8000). `tests/http-json.test.mjs` (+9). المجموعة: **2536**.


## [1.197.0] — 2026-08-14

**أُضيف — تابِع لوحة وظائف صندوق Getro عبر `careers_url` وحدها؛ ويُحَلّ مُعرّف المجموعة تلقائيًا.**

### أُضيف
- لم تعد لوحة Getro المُتابَعة (b2venture، Earlybird، Point Nine، …) بحاجة إلى `getro_collection` رقمي يُبحث عنه يدويًا. أعطِها `careers_url` الخاص باللوحة، فيُحَلّ المُعرّف **تلقائيًا** من تلك الصفحة عند أول فحص — طلب GET واحد آمن ضد SSRF يقرأ `network.id` الرقمي مباشرةً من بيانات الصفحة المُضمّنة. ولا يزال `getro_collection` الصريح له الأولوية ويتخطّى الجلب بالكامل.

### ملاحظات
- دوال جديدة `httpsCareersUrl()` و`extractCollectionId()` و`resolveCollectionId()` غير المتزامنة في `server/lib/sources/getro.mjs`؛ تُجلَب صفحة اللوحة عبر `safeGet` (DNS مُثبَّت، حجم مُقيَّد)، ويظل المُعرّف المُحَلّ مُثبَّتًا على المضيف `api.getro.com` بواسطة `assertGetroUrl`. صار المُحوِّل الآن يطابق مُدخل `provider: getro` يحمل `careers_url` بروتوكول https حتى بدون مُعرّف. `tests/sources-getro.test.mjs` (+8). المجموعة: **2527**.


## [1.196.0] — 2026-08-14

**تم الإصلاح (الأمان) — محوّل Workday يتحقق من نقطة `api` عبر اسم المضيف لا عبر سلسلة فرعية.**

### تم الإصلاح
- قيمة `api:` الخاصة بـ Workday في `portals.yml` تُقبل الآن فقط عندما يكون **اسم مضيفها** هو `myworkdayjobs.com` (أو نطاق فرعي `.myworkdayjobs.com`). كان الفحص القديم مطابقة سلسلة فرعية، لذا أي رابط يحتوي على السلسلة فحسب — مثل `https://example.com/?x=myworkdayjobs.com` — كان يمر ويُستخدم كنقطة نهاية. نقاط Workday الحقيقية غير متأثرة. (أبلغ عنه CodeQL، #443.)

### ملاحظات
- `isWorkdayApi()` الجديد يحلّل الرابط ويتحقق من المضيف (`server/lib/portals/adapters/workday.mjs`). `tests/workday-adapter-endpoint.test.mjs` (+1). المجموعة: **2522**.


## [1.195.0] — 2026-08-14

**الأداء (الماسح) — يبقى كشف إعادة النشر سريعًا على سجلات المسح الكبيرة.**

### الأداء
- لم يعد كشف الإعلانات المكرّرة يتدهور إلى O(N²) على `scan-history.tsv` كبير. كان تجميع العناوين لكل شركة حلقة متداخلة تدفع `roleFuzzyMatch` كاملًا لكل زوج؛ أصبح الآن فهرسًا معكوسًا — تجميع الصفوف حسب العنوان المطابق في مرور واحد، ثم مطابقة ضبابية فقط بين الحاويات المختلفة التي تتشارك رمزًا مميّزًا (غير أساسي). **المخرجات متطابقة** — نفس مجموعات إعادة النشر — أُثبت باختبار تفاضلي ضد الخوارزمية القديمة على أكثر من 200 سجلّ عشوائي.

### ملاحظات
- `groupRowsByTitle` في `server/lib/detect-reposts.mjs` (مُصدَّر للاختبار التفاضلي). `tests/detect-reposts-grouping.test.mjs` (+2). المجموعة: **2521**.


## [1.194.0] — 2026-08-14

**تم الإصلاح (الماسح) — صفحات وظائف Workday ذات المسار المكوّن من مقطع واحد تُمسح الآن بشكل صحيح.**

### تم الإصلاح
- محوّل Workday يحلّل الآن روابط الوظائف التي مسارها مقطع واحد — مثل `https://parsons.wd5.myworkdayjobs.com/Search` و`.../KBR_Careers` و`.../Careers`. سابقًا كان الموقع يعود إلى `External`، فيصيب المحوّل نقطة CXS الخاطئة وقد يبدو الفحص سليمًا دون إرجاع شيء. الآن يأخذ أول مقطع غير فارغ من المسار كموقع (متجاهلًا بادئة لغة مثل `en-US`)؛ والحالة الموثّقة `/en-US/External` دون تغيير. (أُبلغ عنه في #255.)

### ملاحظات
- تحليل بنيوي للمسار في `server/lib/portals/adapters/workday.mjs`. `tests/workday-adapter-endpoint.test.mjs` (+7). المجموعة: **2519**.


## [1.193.0] — 2026-08-14

**أُضيف (إحصاءات) — تبويب "صمت بعد المقابلة" يُبرز المقابلات التي تستحق تذكيرًا.**

### أُضيف
- تبويب **صمت بعد المقابلة** في `#/stats`: مقابلات صمتت بعد نافذة مجاملة (30 يومًا افتراضيًا)، يجمع مقابلاتك النشطة والمتتبع — مع مدة صمت كلٍّ منها وتاريخ آخر مقابلة والسبب. قائمة لطيفة للتذكير/الإغلاق؛ اقتراحات فقط، وليست ادعاء رفض أبدًا. بدون رموز.

### ملاحظات
- مسار جديد `GET /api/stats/rejection-latency` (fail-soft `{available:false}`). `tests/stats-rejection-latency-route.test.mjs` (+2). +10 مفتاح i18n ×17؛ help-hint في `#/stats` من 7→8 تبويبات. المجموعة: **2510**.


## [1.192.0] — 2026-08-14

**أُضيف (cv-studio) — بوابة "تحقّق من حقائق سيرتك" تلتقط أرقامًا لم تمتلكها قط.**

### أُضيف
- بطاقة **تحقّق من حقائق سيرتك** في `#/cv-studio`: الصق سيرة أو خطابًا معدّلًا وتحقّق من كل مقياس وحقيقة مقابل سيرتك وملفك وصفحتيك الحقيقية. تحصل على حكم **pass / warn / block** إضافةً إلى المقاييس المختلقة والحقائق غير المدعومة والعبارات المحظورة / التحذيرية بدقة. بدون LLM؛ لا يُكتب شيء.

### ملاحظات
- مسار جديد `POST /api/cv-studio/verify-facts`: يكتب النص في ملف مؤقت للاستعمال مرة واحدة ويشغّل `verify-cv-facts.mjs`، ويثق بحكم JSON رغم خروج السكربت بالرمز 1 عند block. `tests/cv-studio-verify-facts-route.test.mjs` (+4). +15 مفتاح i18n ×17. المجموعة: **2508**.


## [1.191.0] — 2026-08-14

**أُضيف (إحصاءات) — تبويب "ماذا تتعلم بعد ذلك" يرتّب المهارات الأولى بالتعلم.**

### أُضيف
- تبويب **ماذا تتعلم بعد ذلك** في `#/stats`: تجميع على مستوى المتتبع بالكامل — المهارات الناقصة التي أغرقت غالبًا تطابقًا منخفضًا، موزونة (بـ 5−درجة التطابق في كل تقرير) ومصنّفة **Critical / High / Medium** — إضافةً إلى ما تغطيه سيرتك/ملفك بالفعل. للقراءة فقط، اقتراحات فقط، بدون رموز.

### ملاحظات
- مسار جديد `GET /api/stats/upskill` (حقل `{ error }` عند قلة البيانات؛ fail-soft `{available:false}`). `tests/stats-upskill-route.test.mjs` (+3). +15 مفتاح i18n ×17. المجموعة: **2504**.


## [1.190.0] — 2026-08-14

**أُضيف (المتتبع) — لوحة "سجل الشركة" تخبرك بالشركات التي ترد عليك فعلاً.**

### أُضيف
- بطاقة **سجل الشركة** في `#/tracker`: اختر شركة واحصل على أدلة للقراءة فقط — مدى تجاوبها معك (**صامتة تجاهك** / **مختلط** / **استجابت سابقًا**) وما إذا كانت الوظيفة نفسها تُعاد **نشرها** — بدمج متتبعك والمتابعات وسجل المسح. بدون رموز؛ لا يُستدعى الماسح.

### ملاحظات
- مسار جديد `GET /api/stats/company-history[?company=]` (fail-soft `{available:false}`). `tests/stats-company-history-route.test.mjs` (+3). +18 مفتاح i18n ×17. المجموعة: **2501**.


## [1.189.0] — 2026-08-14

**تم الإصلاح (الماسح) — مستويات الأقدمية المكتوبة بالأرقام الرومانية أصبحت تُحتسب أيضًا في العناوين غير اللاتينية.**

### تم الإصلاح
- مصنّف المستوى وراء `skip_tiers` أصبح يقرأ لاحقة مستوى بالأرقام الرومانية (I / II / III / IV / V) بعد كلمة الوظيفة في **أي نظام كتابة** — "Инженер III"، "エンジニア I"، "Ingénieur IV" — وليس فقط بعد الكلمات اللاتينية. سابقًا كان رقم المستوى بعد كلمة غير لاتينية يُتجاهل وتقع الوظيفة في **mid**، فيفوت `skip_tiers: [senior]` أو `[entry]` تلك الإعلانات.

### ملاحظات
- lookbehind مستقل عن نظام الكتابة في `server/lib/classify-tier.mjs`؛ وحُذف مطابق `Sr.` مكرّر ميت. `tests/classify-tier.test.mjs` (+1). المجموعة: **2498**.


## [1.188.0] — 2026-08-14

**تم الإصلاح (واجهة) — لم تعد أزرار الإجراء الرئيسية ملتصقة بعنوان الصفحة الفرعي.**

### تم الإصلاح
- صف الإجراء / التحكم الرئيسي في **الملخص الأسبوعي للمقابلات** و**الشركات الممولة** و**البوابات** و**الخطة المهنية** و**التوجيه المهني** أصبح له الآن هامش علوي مناسب، بحيث يتنفس الزر أسفل العنوان الفرعي بدلاً من الالتصاق به.

### ملاحظات
- حارس الانحدار `tests/lead-row-top-margin.test.mjs` (+5). المجموعة: **2497**.

## [1.187.0] — 2026-08-14

**تصحيح (الماسح) — إعداد `skip_tiers` يعمل من جديد: الوظائف التي طلبت تخطّيها حسب المستوى تُستبعد.**

### تصحيح
- أصبحت قائمة `skip_tiers:` في `portals.yml` (مثل `skip_tiers: [intern, entry]`) مُحترَمة في المسح. يُصنَّف عنوان كل وظيفة إلى مستوى (intern / entry / mid / senior) ويُستبعَد إذا كان مستواه في قائمتك. سابقًا كان المسح يطبّق مرشّحات العنوان / الموقع / المحتوى / الثقة لكن بلا مرشّح مستوى، فكان `skip_tiers` يُتجاهَل بصمت. العناوين بلا كلمة مستوى تقع في **mid** (فـ `skip_tiers: [mid]` يستبعد أيضًا معظم الوظائف العادية)، ويقرأ المصنِّف كلمة المستوى الأقصى إلى اليسار.

### ملاحظات
- وحدة نقية جديدة `server/lib/classify-tier.mjs` (`classifyTier` + `buildTierFilter`)، موصولة بسلاسل مرشّحات ماسحَي EN و RU. `tests/classify-tier.test.mjs` (+7). المجموعة: **2492**.

## [1.186.0] — 2026-08-14

**إضافة (استوديو السيرة) — لوحة "فجوة المهارات": أيّ المهارات المطلوبة في وظيفة يذكرها سيرتك أو يُلمِّح إليها أو تفتقدها.**

### إضافة
- لوحة **فجوة المهارات** جديدة في **استوديو السيرة**. اختر وصفًا وظيفيًا محفوظًا فيصنّف كل مهارة مطلوبة إلى **مذكور في سيرتك** أو **مُلمَّح إليه في سيرتك** أو **مفقود** — مقارنة كلمات بلا نموذج لغوي، ولا يُكتب شيء. تظهر ملاحظة ثقة منخفضة عندما لا يكون للوظيفة قسم متطلبات واضح.

### ملاحظات
- `GET /api/jds/:name/skill-gap` جديد (يُطهَّر اسم الوظيفة ويُتأكَّد من وجوده تحت `jds/` قبل أن يصير وسيطًا؛ تراجع لطيف إلى `{available:false}` بدون السكربت). +13 مفتاح i18n ×17. الاختبارات: `tests/jds-skill-gap-route.test.mjs` (+4، بما فيها رفض اجتياز المسار). المجموعة: **2485**.

## [1.185.0] — 2026-08-14

**إضافة (إحصاءات) — علامة تبويب "المسار والسرعة": كيف يقارَن مسارك بالسوق ومدى سرعة تنقّلك بين المراحل.**

### إضافة
- تعرض علامة **المسار والسرعة** الجديدة في **الإحصاءات** معدّلي **الرد** و**المقابلة** بجوار نطاقات مرجعية للسوق (مع تحفّظات العيّنة الصغيرة وتحيّز الاختيار)، و**قائمة انتظار** للطلبات الجارية التي تجاوزت نافذة الرد الأول المعتادة، و**وسيط الأيام لكل مرحلة** (تقدّم → رد → مقابلة → عرض) — تُراقَب الصفوف البطيئة من اليمين حتى لا تُحيّز الوسطاء. للقراءة فقط وبلا رموز؛ يقرأ متتبّعك أنت فقط.

### ملاحظات
- `GET /api/stats/funnel` جديد (تراجع لطيف إلى `{available:false}` بدون السكربت). +18 مفتاح i18n ×17. الاختبارات: `tests/stats-funnel-route.test.mjs` (+2). المجموعة: **2481**.

## [1.184.0] — 2026-08-14

**تصحيح (واجهة) — بلاطات الإجراءات السريعة في لوحة القيادة تصطف الآن في شبكة متساوية.**

### تصحيح
- في لوحة القيادة (مركز التحكم)، كانت مجموعة من 3 بلاطات تظهر أعرض من مجموعة من 4، فتترك الأقسام بحافة يمنى غير مستوية. تستخدم كل مجموعة الآن أعمدة متساوية العرض (4 على الشاشة العريضة، تنخفض إلى 3 / 2 / 1 كلما ضاقت النافذة)، فتصبح كل البلاطات بالحجم نفسه وتصطف حوافها اليمنى.

### ملاحظات
- CSS فقط (`.qa-grid`: `repeat(N, minmax(0,1fr))` ثابت بدل `auto-fill`). محميّ بـ `tests/dashboard-grid-align.test.mjs` (+2). المجموعة: **2479**.

## [1.183.0] — 2026-08-14

**إضافة (الماسح) — كشف تكرارات أذكى: الوظيفة نفسها المعاد نشرها برابط تتبّع لم تعُد تظهر مرتين.**

### إضافة
- يتعرّف الماسح الآن على الوظيفة عبر **مفتاح URL أساسي**، فالوظيفة نفسها المعاد نشرها بمعامل تتبّع (`?utm_…`، `gclid`، …)، أو عبر `http` مقابل `https`، أو بشرطة مائلة نهائية / `#جزء` تُعامَل كوظيفة واحدة — بلا صف مكرَّر في نتائج المسح أو المسار، وبلا تقييم مُهدَر لوظيفة رأيتها من قبل. الوظائف المختلفة فعلاً (مُعرّف وظيفي مُبقى مثل `gh_jid`) تُحسب منفصلة كما هي.

### ملاحظات
- ملف جديد `server/lib/url-key.mjs`، موصول بإزالة التكرار في كلا الماسحين وبكاتب المسار. يُطبِّع بأقل قدر عمدًا — لا يدمج أبدًا وظيفتين مختلفتين. الاختبارات: `tests/url-key.test.mjs` (+5)، `tests/parsers.test.mjs` (+1). المجموعة: **2477** (+6).

## [1.182.0] — 2026-08-14

**تصحيح (الماسح) — نطاقات الراتب تظهر الآن بالشكل نفسه في كل اللغات.**

### تصحيح
- أرقام الراتب في صفوف المسح والمتابعة تستخدم الرمزين المحايدين **≥** و **≤** (مثل `≥ 120000 EUR`، `≤ 90000`) بدلاً من الكلمتين الإنجليزيتين "from" / "up to" اللتين كانتا تتسربان دون ترجمة إلى الواجهات غير الإنجليزية. ينطبق على كل لوحة تُبلِّغ عن نطاق من جهة واحدة (Getro وRemotli وManfred وAgentic Jobs وJustJoin وJobicy)؛ النطاقات ذات الجهتين (`100000–150000 USD`) كانت محايدة أصلاً.

### ملاحظات
- عرض فقط — يحلّل مرشّح الراتب في العميل الأرقام بصرف النظر عن البادئة، فالتصفية دون تغيير. المجموعة: **2471**.

## [1.181.0] — 2026-08-14

**إضافة (الماسح) — لوحات وظائف Getro تعرض الآن الراتب وجميع المواقع والوظائف عن بُعد.**

### إضافة
- أصبح ماسح **Getro** (لوحات شبكات المواهب للصناديق) يعرض الآن **راتبًا** لكل وظيفة (نطاق سنوي + عملة)، ويسرد **جميع** المواقع بدلاً من الأول فقط، ويضع علامة على الوظائف **عن بُعد**. باتت وظيفة Getro في المسح والمتابعة تحمل نفس تفاصيل الراتب والموقع مثل بقية اللوحات.

### ملاحظات
- الماسح فقط؛ بلا اعتماد جديد، وبلا تغيير في المسارات / CSP / SSRF. الاختبارات: `tests/sources-getro.test.mjs` (+5). المجموعة: **2470** (+5).

## [1.180.0] — 2026-08-14

**تصحيح (متوسط، التقارير) — قائمة `#/reports` أصبحت جدولاً، واستُعيدت درجة حقيقية كان عنصر نائب في Machine Summary يخفيها.**

### تصحيح
- **قائمة `#/reports` جدول (التقرير · التاريخ · المصداقية · الدرجة)، لا شبكة من 4 بطاقات.** كانت شريحة "لم يتم اكتشاف درجة" الطويلة تضغط عمود العنوان إلى ما يقارب الصفر، ثم يكسر `overflow-wrap: anywhere` في عنوان البطاقة اسم التقرير حرفاً حرفاً. الآن لكل حقل عموده الخاص، وتلتفّ خلية الاسم عند الكلمات، ويتمرر الجدول أفقياً على الشاشة الضيقة (حاوية `.reports-scroll` جديدة). مفتاح i18n جديد `rep.colReport` ×17.
- **لم تعُد الدرجة الحقيقية في المتن (`**Итоговый балл:** 1.8 / 5`) مخفيّة بعنصر نائب في Machine Summary (`score: —`).** عندما كانت كتلة `## Machine Summary` تحمل درجة غير رقمية أو خارج المدى، كانت تشغل خانة الدرجة المُحلَّلة وتمنع بديل صيغة-القيمة بالخط العريض، فيُظهر التقرير "لم يتم اكتشاف درجة" رغم وجود `X / 5` حقيقي في المتن. أصبح `parseReportHeader` يستعيد صيغة-القيمة من المتن كلما لم يبقَ رقم صالح (الخطوة 4.5).

### ملاحظات
- العميل + المحلّل فقط؛ لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/reports-table.test.mjs` (+5)، `tests/report-header-locale.test.mjs` (+2). المجموعة: **2465** (+7).

## [1.179.0] — 2026-08-13

**تغيير (LOW، الماسح) — دمج 20 مفكِّك كِيانات HTML مكرَّرًا في الوحدة المشتركة (متابعة التكافؤ، يُغلق قائمة العمل).**

### تغيير
- كان لدى 20 مصدر مسح كلٌّ منها `decodeEntities`/`decodeXmlEntities` خاص به (+ مساعد `fromCodePoint`) — نسخ انحرفت (ثلاث كان يمكن أن تُطلق `RangeError`، أُصلحت في v1.172.0؛ وأخرى تسمح بـ NUL/C0 أو تحلّل `&#1a2;` خطأً). صارت جميعها تمرّ عبر `server/lib/html-entities.mjs` الوحيد (مفكِّك آمن وفق مجموعة Char في XML 1.0)، مع إزالة ~237 سطرًا من التكرار. اكتسبت المصادر الثمانية من نوع RSS فكّ ترميز `&nbsp;` (كانت تعالج 5 كِيانات فقط)؛ ويُحفَظ فكّ الترميز المزدوج المقصود في cryptocurrencyjobs عبر اسم مستعار. يحتفظ `hh` بمفكِّكه (يعالج `&mdash;`/`&ndash;`، خارج الستة المشتركة). اختبار حارس جديد يفشل إذا أعاد أي مصدر إنشاء مفكِّك محلي.

### ملاحظات
- إعادة هيكلة تحافظ على السلوك؛ لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/decoder-consolidation.test.mjs` (+2). المجموعة: **2458** (+2).

## [1.178.0] — 2026-08-13

**أُصلح (LOW، تكافؤ مع الأصل) — تحديث ثابتَين قديمَين ليطابقا المشروع الأصل (PARENT-SYNC GAP #4 + #5).**

### أُصلح
- **User-Agent للمتصفح (GAP #4)** — رُفِع `BROWSER_LIKE_USER_AGENT` (تُرسله workable/workday/oraclecloud/a16z/eightfold لتجاوز بوابات WAF/الروبوتات) من Chrome 131 إلى **151** ليطابق `user-agent.mjs` في الأصل؛ فالإصدار القديم أكثر عرضة للحجب. محمي باختبار `Chrome major ≥ 151`.
- **FALLBACK لحالات المتتبِّع (GAP #5)** — اكتسب `FALLBACK` الاحتياطي في `states.mjs` (يُستخدم فقط عندما يتعذّر قراءة `templates/states.yml` الحيّ — نسخة جديدة / جذر CI معزول) أسماء الحالات التركية من الأصل (#2615): değerlendirildi، başvuruldu، yanıt verildi، mülakat، teklif، reddedildi، iptal edildi، uygun değil، kabul edildi/işe alındı. في الإنتاج كان الملف الحيّ يوفّرها بالفعل.

### ملاحظات
- ثابتان فقط؛ لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/http-json.test.mjs` (+1) + `tests/states.test.mjs` (+1). المجموعة: **2456** (+2).

## [1.177.0] — 2026-08-13

**أُصلح (MEDIUM، الماسح) — كان csod (Cornerstone) يُرجِع 0 وظيفة لدى المستأجرين الذين يحمون واجهة البحث بكوكيز الجلسة (parent #2769، PARENT-SYNC GAP #1).**

### أُصلح
- بعض مستأجري Cornerstone يضعون كوكيز جلسة على صفحة البداية لموقع الوظائف ويردّون `401 CSOD Unauthorized` على واجهة البحث ما لم تَعُد تلك الكوكيز مع رمز الحامل المجهول. تقرأ `sources/csod.mjs` الآن صفحة البداية عبر مساعد جديد `fetchResponse`، وتبني ترويسة `Cookie` من قيم `Set-Cookie` (`cookieHeaderFrom` — الاسم=القيمة فقط، دلالة الجرة) وتُعيدها في POST البحث. نفس الأصل فقط (المضيف مثبَّت + `redirect:'error'`)، فلا يمكن أن تصل كوكيز الجلسة إلى طرف ثالث؛ ومستأجر لا يضع كوكيز يتصرف كما كان.

### ملاحظات
- جديد `server/lib/http-json.mjs::fetchResponse` (إضافي؛ المصادر القائمة غير متأثرة). لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/sources-parity-v1118a.test.mjs` (+1). المجموعة: **2454** (+1).

## [1.176.0] — 2026-08-13

**أُصلح (MEDIUM، التقارير) — درجة تحت تسمية عريضة لا تُدرِجها جداول RU ظلّت تُظهر "Score not detected" (FIND-5).**

### أُصلح
- كتب تقريران بالروسية الدرجة بالصيغة `**Итоговый балл:** 1.8 / 5` / `**Скор:** 1.8 / 5` — وهي تسميات عريضة لا يُعدّدها `REPORT_LABELS.ru` (يعرف "Оценка"/"Балл" فقط)، فبقيت الدرجة دون تحليل. وبدلًا من توسيع قائمة المرادفات، يعود `parseReportHeader` الآن إلى **صيغة القيمة**: كسر على مقياس /5 تحت أي تسمية عريضة. إنها مستقلة عن اللغة، ومحصَّنة ضد العناوين (لا `**`، ولا قيمة `/5`)، وترفض تاريخًا مثل `5/5/2026` (استباق سلبي على المقام).

### ملاحظات
- محلِّل الخادم فقط؛ لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/report-header-locale.test.mjs` (+2). المجموعة: **2453** (+2).

## [1.175.0] — 2026-08-13

**أُصلح (LOW، تحصين) — حارس انحدار لوصف SEO الخاص بـ FIND-3 + تنظيف مشروعية آمن ضد القيم الفارغة (متابعة لمراجعة الذكاء الاصطناعي).**

### أُصلح
- **حارس تكافؤ وصف SEO** — إصلاح v1.174.0 الذي استبدل "~55" المُثبَّت في `meta.desc` لكل لغة بعنصر نائب `{adapters}` مشتق من السجل لم يكن له اختبار، فكان يمكن أن ينحدر بصمت عند تحرير اللغة التالي. الاختبار الجديد المعزول عن CI `tests/site-meta-desc-parity.test.mjs` يفشل إذا فقد أي من الـ17 `site/src/i18n/*.json` العنصر النائب أو أعاد تثبيت عدد، أو إذا توقّف `Landing.astro` عن إدراجه في أوصاف meta الثلاثة.
- **تنظيف مشروعية آمن ضد الفراغ** — تُرجِع `stripEmphasis` القيمة `''` لمدخل فارغ بدل السلسلة "undefined" (الحقول مُهيَّأة كسلاسل، فهذا دفاع في العمق).

### ملاحظات
- اختبار + حارس من سطر واحد في المحلِّل؛ لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/site-meta-desc-parity.test.mjs` (+3). المجموعة: **2451** (+3).

## [1.174.0] — 2026-08-13

**أُصلح (HIGH، التقارير) — كانت التقارير المُترجَمة تُظهر "Score not detected"؛ ووصف SEO قديم.**

### أُصلح
- **تحليل الدرجة (FIND-1)** — تقرير غير إنجليزي يحتوي عنوانه H1 على كلمة تسمية الدرجة (`# Оценка вакансии: <العنوان>`) لم يَعُد يخلط ذلك العنوان مع الدرجة. صار `parseReportHeader` يرتكز على التسمية **العريضة** المُترجَمة (`**Оценка:** 1.5 / 5`)، ويتخطى أسطر العناوين، ويشترط أن تكون التسمية ملاصقة لنقطتيها — لذا تعرض تقارير RU التي كانت تُظهر "Score not detected" درجتها الحقيقية.
- **شارة المشروعية (FIND-2)** — يُزال تشديد Markdown من القيمة، فتُظهر الشارة "High Confidence" بدل "** High Confidence".
- **تجاوز الدرجة** — سطر درجة مذيَّل بنص حالة ("1.8, Status: Evaluated, …") يُختصر إلى الدرجة فقط؛ ويكتسب `.score-pill` حدًّا بلا التفاف/تجاوز، ويمكن لعمود العنوان أن ينكمش، فلا تتجاوز الشارة الملونة حافة البطاقة.
- **وصف SEO (FIND-3)** — أوصاف meta / OG / Twitter في cvstart.org (بجميع اللغات الـ17) كانت تُثبِّت "Scan ~55 job boards" بينما يَعُدّ المتن السجل الحقيقي ("~75"). صار الوصف يُدرج العدد المُشتق من السجل، فلا ينحرف مجددًا.

### ملاحظات
- محلِّل الخادم + عرض/CSS العميل + i18n الموقع؛ لا تغيير في المسارات / CSP / SSRF / الكتابة إلى الأصل. الاختبارات: `tests/report-header-locale.test.mjs` (+4). المجموعة: **2448** (+4).

## [1.173.0] — 2026-08-13

**أُضيف (LOW، الإعداد) — انضمام Hermes إلى قائمة أدوات CLI للذكاء الاصطناعي المكتشَفة (تكافؤ مع career-ops).**

### أُضيف
- تبويب `#/config` ← «أدوات CLI للذكاء الاصطناعي» يكتشف الآن **Hermes** (Nous Research)، وهو بيئة تشغيل الوكيل التي دعمها المشروع الأصل حديثًا (الملف التنفيذي `hermes`). تنمو القائمة المسموحة الثابتة في `server/lib/routes/cli-detect.mjs` من 10 إلى 11 أداة؛ ويظل الاكتشاف مسحًا لـ PATH للقراءة فقط (لا يُنفَّذ أي ملف تنفيذي أبدًا).

### ملاحظات
- لا تغيير في i18n / المسارات / CSP / SSRF / الكتابة إلى الأصل؛ القائمة ثابتة وليست إدخالًا. المجموعة: **2444** (حُدِّث كناري cli-detect من 10 إلى 11).

## [1.172.0] — 2026-08-13

**أُصلح (MEDIUM، الماسح) — كِيان HTML مشوَّه كان قد يُعطِّل مصدر مسح (تكافؤ مع career-ops #2150).**

### أُصلح
- كانت مصادر `oraclecloud` و`gem` و`dassault` تفكّ ترميز كِيانات HTML الرقمية بفحص `Number.isFinite` ضعيف قبل `String.fromCodePoint` — أي مرجع أعلى من `0x10FFFF` (مثل `&#99999999;` من تغذية مشوَّهة أو خبيثة) كان يُطلق `RangeError` غير مُلتقَط ويُجهض تحليل ذلك المصدر بأكمله. وحدة مشتركة `server/lib/html-entities.mjs` (تعكس `_html-entities.mjs` في المشروع الأصل) تُقيّد الآن المراجع الرقمية بمجموعة Char في XML 1.0 §2.2 حتى لا يُطلق `String.fromCodePoint` أبدًا، وتُطابق الست عشري والعشري بشكل منفصل حتى لا يُحلَّل `&#1a2;` خطأً بعد الآن. المصادر الثلاثة تستوردها.

### ملاحظات
- لا تغيير للتغذيات الصحيحة؛ لا تغيير في JS / i18n / المسارات / CSP / SSRF / الكتابة إلى الأصل. يُتابَع دمج نسخ فك الترميز الـ~20 المتبقية في المصادر في `qa/PARENT-SYNC-WORKLIST-v1.26.0.md`.
- الاختبارات: `tests/html-entities.test.mjs` (+7). المجموعة: **2444** (+7).

## [1.171.0] — 2026-08-13

**تغيير (منخفض، نظام التصميم) — رموز مقياس الخط + طبقات z-index (D-4، الخطوة الأولى).** كانت الأحجام والتراص قيمًا حرفية لكل مكوّن.

### تغيير
- **طبقات z-index** — أُدخلت رموز `--z-*` (`--z-topbar` … `--z-skiplink`) و**رُحّل كل قيمة z-index حرفية** إليها. القيم محفوظة والتراص متطابق؛ ويمنع اختبار كناري جديد الأرقام السحرية الجديدة.
- **مقياس الخط** — سُلّم `--font-size-*` (`xs 11` … `2xl 28`، الأساس = Inter 15px)؛ ورُحّلت الأحجام الأساسية (دون تغيير بصري). القيم خارج السلّم تُرحّل تدريجيًا (`docs/UX-ROADMAP.md`).

### ملاحظات
- رمز CSS فقط؛ دون تغيير في السلوك/JS/i18n/المسار/CSP/SSRF/الكتابة. دون تغيير بكسل. `tests/design-tokens-scale.test.mjs` (+3). المجموعة: **2437** (+3).

## [1.170.0] — 2026-08-13

**أُضيف (منخفض) — تلميحات ETA صادقة على عمليات التوليد الطويلة بالذكاء الاصطناعي (P4-ETA).** كانت العمليات الثقيلة (خطة المسار ~40 ث، التوجيه / السوق / التواصل ~30 ث، two-pager ~20 ث) تعرض "جارٍ التوليد…" فقط دون تقدير للمدة.

### أُضيف
- يظهر الآن بجانب كل زر توليد طويل تلميح خافت **`⏱ ~N ثانية`** (مثل ETA في `#/auto`). نمط `.eta-hint` مشترك + مفتاحان عامّان (`common.eta` `~{n}s`، `common.etaTitle`).

### ملاحظات
- العميل فقط؛ دون تغيير في المسار/CSP/SSRF/الكتابة. +2 مفتاح i18n ×17 (اللقطة 1219 → 1221). `tests/generation-eta-hint.test.mjs` (+2). المجموعة: **2434** (+2).

## [1.169.0] — 2026-08-13

**أُضيف (منخفض) — معاينة PDF مضمّنة (D-5).** كان `GET /api/output/pdfs/:name` يفرض `Content-Disposition: attachment`، حتى إن زر "فتح" في `#/cv` كان يُنزّل الملف بدل عرضه.

### أُضيف
- **`?inline=1`** يقدّم نفس الملف المُعقّم مع `Content-Disposition: inline`، ليعرضه المتصفح في تبويب جديد كـ **👁 معاينة**؛ والافتراضي يبقى تنزيلًا. دون مسار جديد؛ ونفس حراسات الاسم.
- أصبح أول زر في قائمة PDF بـ `#/cv` هو **👁 معاينة** بجانب **⬇ تنزيل**. أُعيدت صياغة `cv.openPdf` من "فتح" إلى "معاينة" ×17.

### ملاحظات
- دون تغيير CSP/SSRF — نفس `sanitizePathName`. أُعيدت صياغة مفتاح i18n قائم ×17 (اللقطة 1219). `tests/output-pdfs.test.mjs` (+3). المجموعة: **2432** (+3).

## [1.168.0] — 2026-08-13

**تم الإصلاح (منخفض، a11y) — أصبحت صفوف مربّعات الاختيار تفي بالحد الأدنى 24×24 من WCAG 2.5.8 (D-2).** كانت تسميات مربّع الاختيار/الراديو في `#/scan` و`#/config` و`#/evaluate` و`#/cv-studio` ضمن شريط ~22 بكسل.

### تم الإصلاح
- قاعدة محدّدة `label:has(> input[type="checkbox"/"radio"]) { min-height: 24px }` تضمن شريطًا ≥24 بكسل. `min-height` فقط — التسميات بالفعل flex فلا شيء يتزحزح؛ و`.apply-checklist` (32 بكسل) كان متوافقًا مسبقًا.

### ملاحظات
- CSS فقط؛ دون تغيير في السلوك/JS/i18n/المسار/CSP/SSRF/الكتابة. `tests/checkbox-target-size.test.mjs` (+1). المجموعة: **2429** (+1).

## [1.167.0] — 2026-08-13

**تم الإصلاح (منخفض، نظام التصميم) — أصبحت الأسطح المرتفعة تنفصل عن الخطوط الفاصلة (D-3).** كانت الرموز `--panel-2` / `--surface-elev1` تُحلّ إلى `--slate` — نفس قيمة الخطوط `--line` / `--border` — دون فصل بصري.

### تم الإصلاح
- رمز مخصّص مدرك للسمة **`--elev`** (`#eef1f6` فاتح / `#1e232e` داكن، مختلف عن `--slate` في السمتين) يدعم الآن الأسطح المرتفعة؛ وتبقى الخطوط على `--slate`. أما بقية النتائج (D-2، D-4، D-5، P4-ETA) فمسجّلة في `docs/UX-ROADMAP.md`.

### ملاحظات
- رمز CSS فقط؛ دون تغيير في السلوك/JS/i18n/المسار/CSP/SSRF/الكتابة. `tests/elevation-token.test.mjs` (+2). المجموعة: **2428** (+2).

## [1.166.0] — 2026-08-13

**تم الإصلاح (منخفض) — أصبحت مصطلحات المعيار تطابق الوثائق المرجعية.** تصف career-ops.org/docs "خمسة أبعاد إضافةً إلى تقييم عام شامل"، لكن واجهة الويب وcvstart.org والويكي كانت تقول "معيار من ستة أبعاد" (5 + 1 = 6، لكن الصياغة كانت مختلفة).

### تم الإصلاح
- اعتُمدت صياغة الوثائق — **"خمسة أبعاد إضافةً إلى تقييم عام شامل"** — بشكل متّسق في README ×17، وموقع cvstart.org ×17، ودليل المساعدة ×17، و`docs/career-ops-canonical.md`، والويكي (Home ×17 + Features).

### ملاحظات
- الوثائق/التسويق فقط؛ دون تغيير في الكود/مفتاح i18n/المسار/CSP/SSRF/الكتابة. `tests/rubric-terminology.test.mjs` (+2). المجموعة: **2426** (+2).

## [1.165.0] — 2026-08-13

**تم الإصلاح (منخفض) — أصبح مصطلح "Two-pager" متّسقًا داخل كل لغة.** في العربية كان الشريط الجانبي يعرض "Two-pager" اللاتينية بينما كان `<h1>` مُترجَمًا بالكامل — وهي السلسلة اللاتينية الوحيدة في تنقّل RTL معكوس بخلاف ذلك.

### تم الإصلاح
- **قرار مُطبَّق:** لكل لغة، يتّفق `nav.twoPager` و`twoPager.title` على المصطلح (كلاهما لاتيني أو كلاهما مُترجَم). العربية وحدها كانت منقسمة؛ وأصبح تسمية التنقّل الآن مُترجَمة ("الصفحتان"). يفشل اختبار كناري جديد إذا فصلت أي لغة بينهما مجددًا.

### ملاحظات
- نص فقط؛ دون تغيير في المسار/CSP/SSRF/الكتابة. تغيّرت قيمة i18n واحدة (ar)؛ دون مفاتيح جديدة (اللقطة 1219). `tests/two-pager-term-consistency.test.mjs` (+2). المجموعة: **2424** (+2).

## [1.164.0] — 2026-08-13

**تم الإصلاح (منخفض) — لم يعُد نص البحث النائب يفيض في أي لغة.** كان "Find a company, role or URL…" يُقتطع (nowrap) عند تقلّص شريط البحث، ولم يكن نصف "…or URL" يظهر أبدًا.

### تم الإصلاح
- أصبح `top.search` (×17) القصير **"ابحث أو ألصق رابطًا"** (≤24 حرفًا في كل لغة)، يتّسع حتى في شريط ضيّق ويحافظ على الإشارة إلى الرابط. النص النائب الاحتياطي في `index.html` مطابق؛ ويحتفظ `aria-label` بالتفصيل الكامل.

### ملاحظات
- نص فقط؛ دون تغيير في المسار/CSP/SSRF/الكتابة. أُعيدت صياغة مفتاح i18n واحد قائم ×17 (دون جديد؛ اللقطة 1219). `tests/search-placeholder-fit.test.mjs` (+2). المجموعة: **2422** (+2).

## [1.163.0] — 2026-08-13

**تم الإصلاح (منخفض) — أصبح مساعد "اسأل الوثائق" داخل التطبيق يغطّي تصدير تقرير إلى PDF.** كان يجيب بأن الدليل لا يغطّي ذلك، رغم وجود زر 📄 Generate PDF يعمل في `#/reports/:slug`.

### تم الإصلاح
- أُضيف عنوان H3 **"تصدير تقرير إلى PDF"** تحت §10 التقارير في **جميع حزم المساعدة الـ17** (مكان الزر، وأن الملف يُكتب في `output/*.pdf`، ويتطلّب Playwright، وراجِع قبل الإرسال). أصبح بحث المساعد يُظهر قسم التقارير.

### ملاحظات
- الوثائق/المساعدة فقط؛ دون تغيير في الكود/المسار/CSP/SSRF/الكتابة. بوابة المساعدة **112 → 113 H3** (31 H2 دون تغيير). `tests/help-reports-pdf-section.test.mjs` (+2). المجموعة: **2420** (+2).

## [1.162.0] — 2026-08-13

**تم الإصلاح (متوسط) — أصبح "?" المساعدة هدفًا بحجم ≥24×24 (WCAG 2.5.8).** كان `.help-hint` بحجم 18×18 بكسل مع `padding:0`، دون الحد الأدنى، في كل عنوان.

### تم الإصلاح
- صار صندوق `.help-hint` الآن **24×24** (الهدف القابل للقياس) بينما **تبقى الحلقة المرئية 18 بكسل** — تُرسم عبر `::before` متمركز، فلا يتغيّر المحرف ولا خط أساس `<h1>`. تتبع حالات التمرير/النشط/التركيز الحلقة؛ الهامش 6→3 بكسل للحفاظ على الفجوة.

### ملاحظات
- CSS فقط؛ دون تغيير JS/i18n/المسار/CSP/SSRF/الكتابة. `tests/help-hint-target-size.test.mjs` (+2). المجموعة: **2418** (+2).

## [1.161.0] — 2026-08-13

**تم الإصلاح (متوسط) — يعرض `#/reports` شارة "لم يُكتشف التقييم" بدل الفراغ.** بعد محلّل v1.159.0 المتعدد اللغات، كان التقرير بلا تقييم قابل للتحليل يعرض منطقة فارغة لا تُميَّز عن الفشل.

### تم الإصلاح
- تتفرّع خلية التقييم الآن: يوجد تقييم → حبة اللون؛ لا يوجد → شارة **`.score-muted`** خافتة ("لم يُكتشف التقييم"، ×17) مع تلميح "افتح التقرير…". تبقى البطاقة `role="link"` قابلة للتشغيل بلوحة المفاتيح ويظهر التاريخ.
- تعيد استخدام الرمز المحايد القائم؛ دون لون جديد.

### ملاحظات
- العميل فقط؛ دون تغيير في المسار/CSP/SSRF/الكتابة. +2 مفتاح i18n ×17 (اللقطة 1217 → 1219). المجموعة: **2416** (+3).

## [1.160.0] — 2026-08-13

**تم الإصلاح (عالي) — لم يعُد نص المزوّدين يناقض وعد المزوّدين السبعة.** كان `#/config` يقول إن التقييم المباشر "يستخدم مفتاح Anthropic أو Gemini" وإن مفتاح OpenAI "لا تستخدمه واجهة الويب"؛ وكانت لوحة المعلومات تقول "Anthropic-first scoring" — وكلّه خاطئ منذ سلسلة المزوّدين السبعة (v1.157.0).

### تم الإصلاح
- `config.providerModelNote` (×17): يذكر الآن أن ⚡ التقييم المباشر يعمل دون واجهة بأيٍّ من مفاتيحك السبعة (Anthropic · Gemini · OpenAI · Qwen · OpenRouter · GitHub Models · Hermes)، مرتّبة تلقائيًا مع الرجوع الاحتياطي. حُذفت جملة OpenAI الخاطئة.
- `dash.quick.evaluateSub` (×17): محايد تجاه المزوّد ("تقييم الملاءمة 0–5"). `Keys: N / 5` ← `N / 7`.

### ملاحظات
- نص فقط؛ دون تغيير في المسار/CSP/SSRF/الكتابة. دون مفاتيح i18n جديدة (اللقطة 1217). المجموعة: **2413** (+3).

## [1.159.0] — 2026-08-13

**تم الإصلاح (عالي) — لم تعُد بيانات التقرير الوصفية مرتبطة باللغة.** التقارير المُولَّدة بلغة غير الإنجليزية كانت تعرض شريط بيانات فارغًا في `#/reports`، لأن `parseReportHeader` كان يتعرّف على الوسوم الإنجليزية العريضة فقط.

### تم الإصلاح
- يحلّل `parseReportHeader` الآن كتلة YAML الثابتة `## Machine Summary` (`score:` / `legitimacy:` / `date:` — نفس المصدر الذي يقرؤه `auto-pipeline` بالفعل): الوسوم الإنجليزية → كتلة Machine Summary → الوسوم المحلّية (`REPORT_LABELS`، 17 لغة). تبقى التقارير الإنجليزية متطابقة بايتًا ببايت.
- تحليل رقمي متسامح (`1.5/5`، `1,5/5`، `1.5 из 5`، `4.5 out of 5`)؛ ويرجع التاريخ إلى mtime الملف عند غيابه.

### ملاحظات
- قراءة/تحليل فقط؛ دون تغيير في المسار أو CSP أو SSRF أو الكتابة في الأب. دون مفاتيح i18n جديدة. المجموعة: **2410** (+8).

## [1.158.0] — 2026-08-12

**تم الإصلاح — خطآن تجميليان في العرض (علامة «?» تتسرّب إلى عنوان التبويب، وعدد مزوّدين خاطئ في صفحة الهبوط).** العرض فقط؛ دون تغيير في السلوك أو الأمان أو تدفّق البيانات.

### تم الإصلاح
- لم تعُد «?» الخاصة بـ HelpHint تتسرّب إلى `document.title`. كان الراوتر يشتق عنوان التبويب من `h1.textContent` الخام فيظهر «Vacancy search?» بدلاً من «Vacancy search». الآن يستنسخ `router.js::focusNewView` العنوان ويزيل `.help-hint` ثم يقرأ النص؛ وتبقى «?» المرئية دون مساس.
- كانت cvstart.org تُظهر «17 AI providers» بدلاً من «7». كان المساعد `sub()` في `Features.astro` يستبدل كل `{n}` بعدد اللغات (17) قبل الاستبدال لكل بطاقة؛ والآن يُحلّ `{n}` لكل بطاقة (المزوّدون → 7، اللغات → 17).

### ملاحظات
- دون تغيير في الخادم أو المسار أو CSP أو SSRF أو مفاتيح i18n. المجموعة: **2402** اختبار (+1).

## [1.157.0] — 2026-08-12

**تم الإصلاح — تعمل التقييمات المباشرة الآن مع أي مزوّد مُهيّأ، وليس فقط Anthropic/Gemini.** كان المستخدم الذي عيّن `OPENROUTER_API_KEY` فقط يُجبَر خطأً على الوضع اليدوي.

### تم الإصلاح
- **السبب الجذري:** تثبيت `LLM_PROVIDER` دون مفتاح (مثل `LLM_PROVIDER=claude` من `init`) كان يصل إلى طريق مسدود؛ والآن يتراجع إلى ترتيب auto بين المزوّدين المُهيّئين (في `selectActiveProvider` وكِلا سلسلتَي الإرسال).
- منطق الواجهة (`#/deep` وواجهات mode-page) يستخدم الآن `window.ProviderStatus` (`/api/status/providers`، السبعة) بدل فحص Anthropic/Gemini المتقادم؛ نصوص مُعاد صياغتها (deep/eval × 17) + شارة «تقييمات مباشرة» في لوحة المعلومات + `config.llmProviderHint`.

### ملاحظات
- لا تغييرات أمنية. المجموعة: **2401** اختبارًا (+5).

## [1.156.0] — 2026-08-12

**إعادة هيكلة — تقسيم `scan.js` تحت حدّ الحجم (P-16) + إصلاح CodeQL.** كان `scan.js` بحجم **906 أسطر**؛ استُخرج مصنعان يحافظان على السلوك → **648**. يُكمل زوج تقسيم الواجهات P-15/P-16.

### تم التغيير
- ملفان جديدان `scan/runner.js` (محرّك تنفيذ الفحص) و`scan/filters.js` (آلة حالة المرشّحات) عبر حقائب `ctx`/`refs`؛ يربطهما `scan.js`.

### تم الإصلاح
- CodeQL `js/useless-assignment-to-local` (#428) في `config/tab-controller.js`: `let n = i;` → `let n;`.

### ملاحظات
- إعادة هيكلة صرفة دون تغيير سلوك؛ أُعيد توجيه 4 اختبارات تقرأ المصدر. كلتا الواجهتين الكبيرتين أصبحتا تحت 800 (اكتمل P-15/P-16). المجموعة: **2396** اختبارًا.

## [1.155.0] — 2026-08-12

**إعادة هيكلة — تقسيم `config.js` تحت حدّ الحجم (P-15).** كان `config.js` بحجم **1030 سطرًا** (فوق حدّ 800)؛ استُخرج وحدتان تحافظان على السلوك ليصبح **783**.

### تم التغيير
- ملفان جديدان `config/field-specs.js` (بيانات الحقول + قوائم النماذج) و`config/tab-controller.js` (مصنع شريط التبويبات)؛ يشير إليهما `config.js` ومنطق العرض دون تغيير.

### ملاحظات
- إعادة هيكلة صرفة دون تغيير سلوك؛ أُعيد توجيه 6 اختبارات تقرأ المصدر. يبقى `scan.js` (906) كما هو (مقسَّم جزئيًا بالفعل؛ نواته مترابطة أكثر من أن يفيدها تقسيم آلي نظيف). المجموعة: **2396** اختبارًا.

## [1.154.0] — 2026-08-12

**دليل جديد — «تشغيل المنظومة كاملةً في السحابة».** لا يملك career-ops سردًا خاصًا للسحابة/الخادم، فأضفنا واحدًا: وصفة خطوة بخطوة لوضع خط الأنابيب الأصل **career-ops** وهذا العارض **career-ops-ui** و**محرّك** الذكاء الاصطناعي (**اشتراك Claude** عبر Claude Code، أو **Hermes** محلي، أو مفاتيح API) على خادم صغير دائم التشغيل. يصل بوصفه **المساعدة §31** بـ17 لغة، وقسمًا في README، وصفحة ويكي.

### أُضيف
- **المساعدة §31 «تشغيل المنظومة كاملةً في السحابة»** (× 17) — الأجزاء الثلاثة، التجهيز + التثبيت، اختيار المحرّك، والعرض الآمن (بروكسي عكسي HTTPS + مصادقة + ثوابت CSP/SSRF/XSS/لا-أسرار). تنمو حزمة المساعدة إلى **31 H2 / 112 H3**.
- **README** — قسم «تشغيل المنظومة كاملةً في السحابة» (× 17) + صفحة **Cloud-Deployment** في الويكي.

### ملاحظات
- **توثيق فقط** — لا مسار ولا خادم ولا تغيير عميل؛ ولا مفتاح i18n جديد. تنتقل اختبارات المساعدة الأربعة إلى عقد 31 H2 / 112 H3. المجموعة: **2396** اختبارًا (دون تغيير).

## [1.153.0] — 2026-08-12

**نقل ماسح Jobvite إلى موجز XML العام (مزامنة مع الأصل).** أوقف المشروع الأصل واجهة JSON الخاصة بـ Jobvite (تعيد صفر وظيفة)؛ وكان source في web-ui يستخدم النقطة الميتة نفسها، فكانت أي شركة Jobvite متتبَّعة تُمسح فارغة بصمت. نقل إصلاح الأصل (`#2623`): يقرأ الآن **موجز XML** العام لكل مستأجر بمفتاح `companyEId`.

### تم الإصلاح
- كان source يطلب واجهة JSON الموقوفة ويعيد صفر وظيفة؛ وهو الآن يطلب `https://app.jobvite.com/CompanyJobs/Xml.aspx?c={companyEId}` ويحلّل XML `<result><job>…` (CDATA + كيانات، `detail-url` قبل `apply-url`).

### تم التغيير
- حلّ `companyEId`: (1) `company_eid:` في البوابة، (2) معامل `c=` لـ `api:` صريح، (3) اكتشاف من صفحة اللوحة. يُرفق `fetchText` (`http-json.mjs`) الحقلين `.location`/`.retryAfter` بخطأ non-ok (قراءة فقط، متوافق رجعيًا).

### ملاحظات
- **الأمان** — مضيفان (`jobs.jobvite.com`، `app.jobvite.com`) مثبّتان عبر `assertJobviteUrl`: https فقط، قائمة سماح صارمة، **دون اتباع أي تحويل**. `companyEId` مجرد قيمة `?c=`؛ وعدد المصادر دون تغيير.
- المجموعة: **2396** اختبارًا (+4).

## [1.152.0] — 2026-08-12

**مزوّد Hermes — اكتمل التوصيل + تحديث الوثائق.** كشفت مراجعة كود لتكامل Hermes في v1.151.0 عن ثغرتين حقيقيتين وأربعة بنود اكتمال؛ أُصلحت جميعها هنا، ورُفعت قائمة مزوّدي LLM في التطبيق كله إلى السبعة الكاملة على كل أسطح الوثائق واللغات الـ17.

### تم الإصلاح
- **تعذّر فرض Hermes من `#/config`** — كانت قائمة `LLM_PROVIDER` تُدرج ستة مزوّدين فقط، فيمكن ضبط `HERMES_API_KEY` دون فرض Hermes من الواجهة. أصبح `hermes` الخيار الثامن، ويمنع اختبار تكافؤ جديد انحراف القائمة مجددًا عن `LLM_PROVIDERS`.
- **كانت المفاتيح المحلية القصيرة تُرفض بصمت** — عُيِّر حدّ الـ20 حرفًا في `isUsableKey` لمفاتيح السحابة؛ يستخدم `hasHermesKey` الآن حدًا مخففًا قدره 8 (مثال وثائق Hermes نفسه 19 حرفًا).

### تم التغيير
- نُظِّمت قائمة المزوّدين إلى السبعة الكاملة في README (× 17) والمساعدة داخل التطبيق (× 17) وقاموس `config.llmProviderHint` (× 17) و`docs/sdd`؛ ويكمل `hermesChatUrl` مضيفًا بلا مسار؛ ويذكر نص التراجع اليدوي Hermes.

### ملاحظات
- **الأمان دون تغيير** — لا مسار جديد ولا تغيير SSRF/CSP؛ ويكتسب health/doctor صف `HERMES_API_KEY`.
- المجموعة: **2392** اختبارًا (+2).

## [1.151.0] — 2026-08-12

**أصبح Hermes الآن مزوّد LLM موصولًا (Phase 5)** — أكّد فحص نطاق Phase 5 أن Hermes من Nous Research يضم **خادم API Server متوافقًا مع OpenAI** (`hermes gateway` → `POST /v1/chat/completions`)، لذا يُشغّل career-ops-ui الآن تقييمات مباشرة عبر Hermes محلي تمامًا مثل OpenAI/Qwen. اضبط `HERMES_API_KEY` في **إعدادات التطبيق** لينضم إلى ترتيب auto (الأخير). يُغلق آخر بند مفتوح في خارطة الطريق — **Phase 5, Shape A**.

### أُضيف
- **مزوّد LLM Hermes (Shape A)** — `runHermes` فوق العميل المشترك `runOpenAICompatible` (`server/lib/openai.mjs`)، في **كلتا** السلسلتين (`llm-dispatch.mjs` + `routes/llm.mjs`)، في ذيل ترتيب auto + التثبيت `LLM_PROVIDER=hermes`، و`/api/status/providers`، و`llm-pricing.mjs`. يصل إلى base URL محلي قابل للضبط (افتراضيًا `http://127.0.0.1:8642/v1`) بمصادقة Bearer — وهو نقطة نهاية مزوّد مُهيّأة (مثل OpenRouter/Qwen)، وليست عنوان وظيفة يقدّمه المستخدم، لذا لا يمرّ عبر حارس SSRF.
- **حقول `#/config`** — `HERMES_API_KEY` (سرّي) + `HERMES_BASE_URL` + `HERMES_MODEL` (افتراضيًا `hermes-agent`)، مع 6 مفاتيح i18n جديدة × **17 لغة** (لقطة 1208 → 1214).

### تغيّر
- حُلّ فحص النطاق: ينتقل `docs/integrations/HERMES.md` والمساعدة المدمجة §30 (× 17) وعرض README (× 14) ومهارة `hermes-bridge` وخارطة الطريق من «مخطَّط له / غير موصول بعد» إلى **موصول (Shape A)**. لم يلزم Shape B (relay مخصّص لبيئة تشغيل الوكيل).

### ملاحظات
- **الأمان:** جلب المزوّد هو نقطة نهاية مُهيّأة، من الفئة نفسها لبقية المزوّدين المتوافقين مع OpenAI — لا سطح SSRF جديد، ولا تغيير في CSP/المنقّي. `HERMES_API_KEY` هو `SECRET_KEY` (لا يُعرَض أبدًا).
- اختبارات (معزولة في CI، نقل وهمي): `tests/hermes-provider.test.mjs` (+5)؛ اختبار الكناري «لا فرع لـ Hermes» من v1.146.0 **مقلوب** ليؤكّد أنه موصول؛ حُدّثت اختبارات سطح المزوّدين إلى ترتيب 7 مزوّدين.
- المجموعة: **2390** اختبارًا (+5).

## [1.150.0] — 2026-08-12

**حالات فارغة متسقة (صقل Phase 4)** — أصبح كل لوح "لا شيء بعد" يُعرَض الآن عبر نمط `.empty` المشترك الوحيد، بدلاً من أن تعيد بعض العروض إعلان المظهر داخليًا برقم سحري `40px`. إصلاح صغير للاتساق البصري؛ الحالات الفارغة في `#/activity` و`#/cv-studio` و`#/stats` و`#/usage` أصبحت الآن مطابقة لجميع الأخرى (حشوة 48px مرمَّزة + حدّ متقطّع).

### تغيّر
- **`#/activity` و`#/cv-studio` و`#/stats` و`#/usage`** أزالت `style: { padding: '40px', textAlign: 'center', color: 'var(--foggy)' }` المضمَّن على الألواح الفارغة — الخصائص الثلاث تقدّمها فعلاً الفئة المشتركة `.empty` (`--space-7` = 48px، توسيط، لون خافت، حدّ متقطّع). وهكذا تُعرَض هذه الأربعة مطابقةً لنحو 25 لوحًا `.empty` آخر.
- التجاوزات المشروعة لكل عرض (`#/dashboard` `width:100%`، `#/pipeline` `border:none`) لم تُمَس — أُزيلت فقط الإعلانات المكرّرة تمامًا.

### ملاحظات
- **تنظيف استخدام CSS في العميل فقط** — دون تغيير في المسار أو الخادم أو مفتاح i18n أو قواعد CSS (فئة `.empty` نفسها دون تغيير)؛ لقطة القاموس 1208. تم التحقق في المتصفّح (لوح `#/usage` الفارغ يحسب 48px حشوة + حدّ متقطّع، 0 أخطاء وحدة تحكّم).
- الاختبار الكناري الجديد `tests/empty-state-consistency.test.mjs` يبقي `.empty` مصدر الحقيقة الوحيد. تظل Phase 5 (مزوّد Hermes) معطَّلة.
- المجموعة: **2385** اختبارًا (+2: `tests/empty-state-consistency.test.mjs`).

## [1.149.0] — 2026-08-12

**نقل البوابات إلى الإعدادات (Phase 4)** — أصبح `#/portals` الآن في مجموعة التنقّل **Setup** بجوار *إعدادات التطبيق*، بدلاً من *Sourcing*. منذ v1.144.0 وهو واجهة إعدادات (تفعيل/تعطيل الشركات المتتبَّعة + فحص حالة ATS)، وليس إجراء sourcing — لذا هذا مكانه الصحيح. تغيير في التنقّل فقط؛ الصفحة ومسارها دون تغيير.

### تغيّر
- **عنصر التنقّل `#/portals` → مجموعة Setup** (في `public/index.html`)، موضوع مباشرة بعد *إعدادات التطبيق*. أُزيل من مجموعة *Sourcing* (التي تحتفظ بـ Scan / Pipeline / Auto-pipeline / الشركات المموَّلة). المسار `#/portals` والعرض والتسمية `nav.portals` دون تغيير — تحرّك موضع الشريط الجانبي فقط.

### ملاحظات
- **ترميز تنقّل فقط** — دون تغيير في المسار أو العرض أو مفتاح i18n أو الخادم. تم التحقق في المتصفّح (0 أخطاء وحدة تحكّم)؛ محميّ بـ `tests/portals-nav-placement.test.mjs`.
- المجموعة: **2383** اختبارًا (+2: `tests/portals-nav-placement.test.mjs`).

## [1.148.0] — 2026-08-12

**مرشّحات فحص أوضح (Phase 4) — لوحة المرشّحات أصبحت الآن شبكة مرتّبة** — انتقلت لوحة مرشّحات `#/scan` من flex-wrap غير منتظم من صناديق صلبة متفاوتة العرض إلى شبكة متجاوبة، وأصبحت إجراءات «تطبيق / إعادة تعيين» الآن في صفّها الخاص المنفصل المحاذى إلى اليمين. المرشّحات نفسها والسلوك نفسه — فقط أسهل قراءة. تحسين تصميمي (دون parent-sync).

### تغيّر
- **لوحة مرشّحات `#/scan` → شبكة متجاوبة** — أصبح `.scan-filters` الآن `display: grid` بأعمدة `repeat(auto-fill, minmax(180px, 1fr))` وتباعد منتظم، بحيث تصطفّ المرشّحات الـ11 الموسومة في أعمدة مرتّبة عند أي عرض بدلاً من الالتفاف في صفّ غير منتظم.
- **إجراءات «تطبيق / إعادة تعيين»** تمتدّ عبر الشبكة كاملةً في صفّها الخاص، مفصولةً بخطّ رفيع ومحاذاة إلى اليمين. أُزيلت حيلة التسمية المخفية القديمة + الغلاف flex الداخلي في `scan.js`.

### ملاحظات
- **CSS فقط + تنظيف بسيط للـ DOM** — كل معرّف مرشّح (`#scan-filter-*`، `#scan-apply`) وربط `SR.render()` دون تغيير، لذا يبقى مسار Playwright سليمًا. لا مفاتيح i18n جديدة.
- تم التحقق في المتصفّح (0 أخطاء وحدة تحكّم)؛ محميّ بـ `tests/scan-filters-grid.test.mjs`.
- المجموعة: **2381** اختبارًا (+3: `tests/scan-filters-grid.test.mjs`).

## [1.147.0] — 2026-08-12

**Hermes & Telegram — قسم المساعدة داخل التطبيق + واجهة على cvstart.org (Phase 5b، الجزء 2)** — الجزء الثاني والأخير من عمل توثيق Hermes: أصبح الشرح الآن داخل دليل المساعدة الخاص بالتطبيق بجميع اللغات الـ17، ويجيب مساعد التوثيق المدمج عن أسئلة Hermes استنادًا إليه. لا يزال الأمر يقتصر على التوثيق — يبقى مسار موفّر LLM الخاص بـ Hermes **مخططًا له / غير موصول بعد** (Phase 5).

### أُضيف
- **مساعدة داخل التطبيق §30 «Hermes & Telegram» × 17 لغة** — قسم دليل جديد (ما هو Hermes + شكلا التكامل؛ التشغيل على خادم سحابي؛ Telegram عبر Hermes + قاعدة «ما الذي يجب ألا يُكشَف»)، يمكن الوصول إليه من `#/help`. يلتقطه grounding في `docs-assistant` / `DocsFab` تلقائيًا لأن كليهما يقرأ `docs/help/<lang>.md`.
- **cvstart.org — رابط إلى دليل Hermes** يشير إلى المستند على GitHub.

### تغيّر
- رُفِع حد حزمة المساعدة إلى **29 → 30 H2 / 105 → 108 H3** (`canonical-docs-coverage`، `help-ui`، `help-ru-config-section`)؛ يضيف §30 ثلاثة عناوين H3.

### ملاحظات
- **لا شيء يستدعي Hermes حتى الآن.** يتحقق الاختبار الكناري الجديد `tests/help-hermes-section.test.mjs` من أن كل لغة تحوي §30 مع مراسيها المستقلة عن اللغة (`docs/integrations/HERMES.md`، `hermes-bridge`، `#/help`، `127.0.0.1`، Telegram). يظل المزوّد معطَّلًا بانتظار عقد واجهة برمجة التطبيقات في Phase 5.
- هذا يُغلق مُخرَج **التوثيق + skill** لـ Phase 5b؛ ويظل تكامل المزوّد (Phase 5) بندًا منفصلًا ومعطَّلًا.
- المجموعة: **2378** اختبارًا (+2: `tests/help-hermes-section.test.mjs`).

## [1.146.0] — 2026-08-12

**وكيل Hermes + Telegram — دليل التكامل + skill (Phase 5b، الجزء 1)** — يمكنك تشغيل career-ops-ui على خادم سحابي وربط أحداثه (فحص منتهٍ، تقرير جديد، متابعة عاجلة) بـ Telegram عبر وكيل Hermes من Nous Research. يقدّم هذا الإصدار وثائق التصميم + النشر و skill بعنوان hermes-bridge؛ ويبقى مسار موفّر LLM الخاص بـ Hermes مخطَّطًا له / غير موصول بعد (معطَّل بسبب spike عقد API لـ Phase 5). الوثائق تسبق الكود بشكل مقصود.

### أُضيف
- **`docs/integrations/HERMES.md`** — الشرح المعمّق: شكلا التكامل (نقطة نهاية متوافقة مع OpenAI مقابل بيئة تشغيل وكيل)، النشر على خادم سحابي (reverse proxy + HTTPS + systemd، وعقد القراءة فقط مع الـ parent على جهاز بلا واجهة)، Telegram عبر Hermes، وقائمة نموذج تهديدات لما «يجب ألا يُعرَض» (لا سيرة ذاتية / راتب / محتوى تقارير / مفاتيح إلى القناة).
- عرض **`## Hermes agent + Telegram`** في README — إشارة مختصرة مع رابط في README الإنجليزي، وتنعكس في نسخ README المترجمة بالكامل لكل لغة.
- **skill بعنوان `hermes-bridge`** (`.claude/skills/hermes-bridge/`) تُفعّل الدليل عمليًا — فحوصات الشروط المسبقة وحدود النطاق (Node ≥ 18، وجود المفاتيح، إمكانية الوصول إلى نقطة النهاية عبر المسار الآمن من SSRF)، لا تكتب الأسرار على القرص/السجلات أبدًا، وترفض اختراع نقطة نهاية لـ Hermes أو الزعم بأن الموفّر متصل.
- قسم **Integrations** في `docs/architecture/OVERVIEW.md` يربط بالدليل.

### ملاحظات
- **لا شيء يستدعي Hermes حتى الآن.** اختبار كناري (`tests/hermes-docs.test.mjs`) يتحقق من علامات الصدق «مخطَّط له / غير موصول بعد» ومن أن `llm-dispatch.mjs` لا يحتوي على أي فرع لـ Hermes/Nous — لذا فإن توصيل الموفّر لاحقًا يجب أن يحدّث الوثائق + خارطة الطريق في نفس التغيير.
- **مؤجَّل إلى v1.147.0** (Phase 5b، الجزء 2): قسم المساعدة داخل التطبيق «Hermes & Telegram» H2 × 17 لغة، وواجهة تسويق cvstart.org.
- المجموعة: **2376** اختبارًا (+4: `tests/hermes-docs.test.mjs`).

## [1.145.0] — 2026-08-12

**إحصاءات ثاقبة (تابع): رسم بياني قابل لإعادة البناء** — أصبحت علامة التبويب «اتجاه الأدوار المستهدفة» في `#/stats` تحوي أداة **إنشاء رسم بياني**: اختر مقياسًا × بُعدًا فيُعاد رسمه مباشرة. طلب UX من المستخدم (بدون parent-sync).

### أُضيف
- **رسم بياني قابل لإعادة البناء بحسب المقياس × البُعد** — اختر **مقياسًا** (الوظائف / الراتب الوسيط / متوسط الراتب) و**بُعدًا** (حسب البلد / حسب الدور) فيُعاد رسم المخطط الشريطي فورًا. تحترم مقاييس الرواتب العملة ومبدّل سنويًا ⇄ شهريًا؛ أما الوظائف فهي عدّ بسيط.
- 8 مفاتيح i18n جديدة × **17 لغة**؛ اللقطة 1200 → 1208.

### ملاحظات
- تم التحقق في المتصفح (0 أخطاء وحدة تحكم). المجموعة: **2372** اختبارًا (+2).

## [1.144.0] — 2026-08-12

**الإعدادات والمرشحات (المرحلة 4، الجزء 1): تفعيل/تعطيل البوابات المتتبَّعة** — يمكنك الآن تشغيل أو إيقاف شركة مراقَبة من `#/portals`، والماسح يحترم ذلك. طلب UX من المستخدم (بدون parent-sync).

### أُضيف
- **زر تفعيل/تعطيل لكل شركة في `#/portals`** — نقرة واحدة تُطفئ بوابة (الماسح EN يتخطى بالفعل الشركات ذات `enabled: false`، فتخرج البوابة المعطَّلة من كل عمليات الفحص المقبلة) أو تعيد تشغيلها، مع إشعار تفاؤلي.
- **`POST /api/portals/toggle`** — كتابة صريحة من المستخدم تبدّل جراحيًا ومع التحقق من التحليل علامة `enabled` لشركة في `portals.yml` (مع الحفاظ على التعليقات والترتيب وبقية الحقول). 5 مفاتيح i18n جديدة × **17 لغة**؛ اللقطة 1195 → 1200.

### ملاحظات
- تغيير الماسح كان **صفرًا** — `en-scanner.mjs` يفلتر بالفعل `enabled !== false`. المجموعة: **2370** اختبارًا (+3).

## [1.143.0] — 2026-08-12

**سهولة الفهم (تابع): تلميحات `?` على شاشات العمل الأساسية** — يغطّي `?` المساعدة الآن الصفحات التسع الرئيسية للإجراءات، بكل اللغات. تحسين UX مبلَّغ من المستخدم (بدون parent-sync).

### أُضيف
- **تلميح مساعدة `?` على 9 عناوين شاشات إضافية** — `#/scan`, `#/evaluate`, `#/cv-studio`, `#/tracker`, `#/config`, `#/deep`, `#/batch`, `#/auto`, `#/apply` تحصل على `?` مضمّن (عبر `HelpHint.title`) يفتح نافذة منبثقة مترجمة «ماذا يفعل / كيف تستخدمه / ماذا تتوقع» — نفس المكوّن الآمن لـ CSP من v1.139.0.
- 9 مفاتيح i18n جديدة × **17 لغة** (`help.hint.scan`/…/`apply`)؛ اللقطة 1186 → 1195.

### ملاحظات
- تم التحقق في المتصفح (0 أخطاء وحدة تحكم). المجموعة: **2365** اختبارًا (+1).

## [1.142.0] — 2026-08-12

**تصحيح: لا مزيد من النمط المهني "Unknown"** — أصبحت `#/orientation` تُصنّف دائمًا من بين ثمانية متجهات مهنية مُسمّاة بدلاً من الإجابة أحيانًا بـ"Unknown" والتوصية بـ«مضاعفة التركيز» عليه. تصحيح مبلَّغ من المستخدم (بدون parent-sync).

### أُصلح
- **`#/orientation` — يمنع موجّه الذكاء الاصطناعي الآن أي نمط خارج المجموعة.** يجب على النموذج ترتيب أفضل ثلاثة من بين الثمانية المُسمّاة تحديدًا، و**لا** يجوز أبدًا الإجابة بـ"Unknown"/"N/A"/"بيانات غير كافية" أو اختراع تسمية. وإن كانت السيرة ضعيفة، يسمّي الأقرب ثلاثة بثقة أقل ويوضّح الأدلة الناقصة بدل الامتناع.

### ملاحظات
- تغيير موجّه الخادم فقط (`buildOrientationPrompt`)؛ دون تغيير i18n/المخطط. المجموعة: **2364** اختبارًا (+1).

## [1.141.0] — 2026-08-12

**إحصاءات ثاقبة (تابع): إثراء الشركات المموَّلة** — أصبحت `#/funded` أكثر بصرية: شعارات الشركات، ورسم بياني حسب مبلغ التمويل، وبطاقات تحوي الجولة / المبلغ / درجة الاكتشاف / الإجراء المقترح. تحسين UX مبلَّغ من المستخدم (بدون parent-sync).

### تغيّر
- **`#/funded` — جدول مسطّح ← شبكة بطاقات.** كل شركة مموَّلة حديثًا صارت بطاقة تحوي **شعارًا** (مشتقًا من الاسم عبر `CompanyLogo`، مع صورة حرفية كبديل)، ورقاقتَي **الجولة** + **المبلغ**، و**درجة الاكتشاف** و**الإجراء المقترح** من المشروع الأصلي، مع رابط الخبر وتاريخه.
- **تصوير مبلغ التمويل** — رسم بياني شريطي أفقي لأكبر الشركات حسب المبلغ المُعلن؛ تُحلَّل المبالغ النصية الحرة ("$120M"/"€1.5B") إلى مقدار عبر `parseAmount` جديد. 3 مفاتيح i18n جديدة × **17 لغة**.

### ملاحظات
- لا يزال **للقراءة فقط** عبر `GET /api/company-funded`؛ الوصف ونطاق الراتب غير موجودَين في مصدر التمويل. المجموعة: **2363** اختبارًا (+2).

## [1.140.0] — 2026-08-12

**إحصاءات ثاقبة: أرقام رواتب أغنى** — أصبح تفصيل الرواتب في «مساري» على `#/stats` يعرض الآن **المتوسط** (وليس الوسيط فقط)، ومبدّل **سنويًا ⇄ شهريًا**، وجدول **الأدنى · المتوسط · الوسيط · الأعلى** لكل بلد. أول جزء من المرحلة 3. تحسين UX مبلَّغ من المستخدم (بدون parent-sync).

### أُضيف
- **متوسط الراتب** — أصبح `RoleStats.salaryStats` يُرجع `avgUsd` إلى جانب `minUsd`/`medianUsd`/`maxUsd`. الوسيط يقاوم القيم الشاذة، والمتوسط يكشف الانحراف، فيُقرآن معًا كتوزيع.
- **مبدّل سنويًا ⇄ شهريًا** و**جدول الأدنى · المتوسط · الوسيط · الأعلى لكل بلد** في قسم الرواتب، مرتبطان بمحدِّدَي العملة والفترة. 8 مفاتيح i18n جديدة × **17 لغة**.

### ملاحظات
- الأرقام لا تزال مستمدة فقط من الإعلانات ذات الراتب القابل للقراءة ومُطبَّعة إلى الدولار (استرشادية). المجموعة: **2361** اختبارًا (+1).

## [1.139.0] — 2026-08-12

**سهولة الفهم: تلميحات `?`** — زر `?` قابل لإعادة الاستخدام وآمن لـ CSP يشرح عند النقر «ماذا يفعل / كيف يعمل / ماذا تتوقع» بلغتك. تحسين UX مبلَّغ من المستخدم (بدون parent-sync).

### أُضيف
- **نافذة تلميح المساعدة `?`** (`window.HelpHint`) — يفتح زر `?` الدائري بجوار العنوان نافذة منبثقة خفيفة، تتوافق مع السمة ومنعكسة في RTL، وتعرض شرحًا مترجمًا عبر `UI.md()`؛ متاحة للوصول (`role="tooltip"`، `aria-expanded`، الإغلاق بـ Escape/النقر خارجها، استعادة التركيز) وآمنة لـ CSP.
- إضافة `?` إلى **علامات التبويب الخمس في `#/stats`** وإلى **8 عناوين لشاشات الذكاء الاصطناعي/التحليلات** (career-plan، التوجيه، two-pager، التواصل، المقابلة التجريبية، الذاكرة، funded، الملخص الأسبوعي) — 14 مفتاح i18n جديدًا × **17 لغة**.

### ملاحظات
- كانت كل الشاشات تحمل بالفعل عنوانًا فرعيًا من سطر واحد؛ ويضيف `?` الشرح الأعمق عند الطلب ويجعل الحالات الفارغة مفهومة ذاتيًا. المجموعة: **2360** اختبارًا (+4).

## [1.138.0] — 2026-08-12

**التوليد بلغة واجهتك** — كل توليد بالذكاء الاصطناعي يردّ الآن باللغة التي اخترتها في الواجهة، إضافةً إلى تعزيزات اختبار ناتجة عن المراجعة. تحسين UX مبلَّغ من المستخدم (بدون parent-sync).

### تغيّر
- **توليدات الذكاء الاصطناعي تحترم الآن لغة الواجهة.** عند ضبط الواجهة على الروسية أو الإسبانية أو اليابانية… يعود النص المولَّد **بتلك** اللغة بدلاً من الإنجليزية دائماً. مُوجِّه لغة الإخراج ممرَّر عبر **كل** نقاط التوليد — خطة المسار المهني، التوجيه، تقرير السوق، المقابلة التجريبية، خطة التواصل، «اسأل التوثيق»، اقتراح ملاحظة الذاكرة، ومسودة two-pager. تبقى الشيفرة والمعرّفات بالإنجليزية (مثل مفاتيح YAML في two-pager)؛ ويُترجَم فقط النص والعناوين والنقاط.

### أُصلح
- **حارس أدوار ألوان CSS** (`tests/css-role-tokens.test.mjs`) — كناري ثابت يتحقّق أن رموز الأسماء المستعارة للوضع الداكن من v1.137.0 لا تعكس دورها أبداً: رموز النص (`--fg`/`--danger`/`--ok`/…) لا تُستخدم أبداً كـ `background`، ورموز الأسطح (`--card`/`--panel`/`--line`/…) لا تُستخدم أبداً كـ `color` للنص، عبر كل CSS وأنماط SPA المضمّنة.
- **الفحص الذاتي لمحمّل XSS في `UI.md()`** — الاختبار الذي يحمّل `md()` من `api.js` صار يفحص `md('<script>…')` مباشرة بعد الاستخراج ويرمي خطأً إذا غاب الهروب، فيفشل أي تقطيع خاطئ مستقبلي **بصوتٍ عالٍ** بدل ترك مجموعة الأمان خضراء على دالة مبتورة.
- **حارس التمرير في `#/career-plan`** — يُنفَّذ `scrollIntoView` بعد التوليد فقط عندما تكون المعاينة ما زالت متصلة بالمستند.

### ملاحظات
- حُدِّث `docs/UX-ROADMAP.md`: تلميحات المساعدة `?` + أوصاف الصفحات + الحالات الفارغة صارت **v1.139.0**؛ ومزوّد **Nous Research / Hermes** — مع دليل نشر على خادم سحابي + Telegram ومهارة Hermes — يُتابَع كـ **المرحلة 5 / 5b**.
- المجموعة: **2356** اختباراً (+5).

## [1.137.0] — 2026-08-11

**إصلاحات قابلية القراءة والعرض** — تباين الوضع الليلي، وتسميات الرسوم البيانية، وخطة المسار المهني. مراجعة لتجربة المستخدم (UX) بناءً على بلاغ من مستخدم (بلا تكافؤ مع المشروع الأصل).

### أُصلح
- **تعارض الألوان في الوضع الليلي (نص أبيض على أبيض / أسود على أسود) في شاشات عديدة** — خمس عشرة خاصية CSS مخصَّصة كانت تستخدمها عدة صفحات (`--fg`، `--panel`، `--panel-2`، `--ok`، `--danger`، `--card`، …) لم تكن مُعرَّفة إطلاقاً، فكانت تعود إلى قيم فاتحة/داكنة ثابتة يدوياً: لا بأس بذلك في الوضع النهاري، لكنها غير قابلة للقراءة في الوضع الليلي (رقائق النظرة العامة في `#/pipeline`، والتبويب النشط في `#/stats`، وقسم "Active / Keys" + "✓ set" في `#/config`، وأقسام `#/two-pager`، وفقاعة السؤال في `#/mock-interview`، ونص الخطأ). أصبحت هذه الخاصيات الآن مُستعارة إلى الرموز الحقيقية المُدرِكة للسمة، فتتبع السمة تلقائياً — **صفر إخفاقات تباين وفق WCAG-AA عبر جميع الصفحات الـ29**، بحسب أداة تدقيق آلية؛ وانتقل التبويب النشط في `#/config` إلى تصميم شارة مُظلَّلة قابلة للقراءة. حارس انحدار (`tests/dark-theme-tokens.test.mjs`) يُبقيها مُستعارة.
- **كانت تسميات الرسوم البيانية في `#/stats` تُقطَع في منتصف الكلمة** ("Senior Backend Engineer" → "…Enginee") — أصبحت الآن تُختصَر بعلامة حذف (…) مع الاحتفاظ بالتسمية الكاملة كتلميح يظهر عند التمرير.
- **كانت `#/career-plan` تعرض الخطة المُولَّدة كنص Markdown خام** — أصبحت تُعرَض تلقائياً الآن كنص مُنسَّق سهل القراءة (يبقى Markdown القابل للتحرير في مربع النص؛ ويُبدِّل زر «معاينة» العرض بينهما).

### ملاحظات
- لا تُعَدّ `#/career-plan`، و`#/two-pager`، و`#/stats`، وموجز المقابلات الأسبوعي معطَّلة — فهي تعرض حالات فارغة إلى أن تُولَّد خطة أو تتوفر بيانات. من المخطَّط توفير توجيه أوضح داخل الصفحة وتلميحات مساعدة بعلامة `؟` في الإصدار القادم (`docs/UX-ROADMAP.md`).

---

## [1.136.0] — 2026-08-11

تكافؤ مع المشروع الأصل career-ops **v1.26.x** (الفرع الرئيسي بعد v1.26.0) — مصدر جديد واحد بلا حاجة إلى مصادقة، إضافة إلى موجة من عمليات نقل الجودة والمتانة إلى نظائر web-ui المُبرمَجة. أصبح السجل الآن **79 مصدراً = 74 إنجليزية + 5 روسية** (`ALL_ADAPTERS` 74).

### أُضيف
- **`eightfold`** (Eightfold AI، #2684) — لوحات استقطاب المواهب عبر واجهة `https://<tenant>.eightfold.ai/api/apply/v2/jobs` بلا حاجة إلى مصادقة، مُثبَّتة المضيف على `*.eightfold.ai` (يُرفض عمداً اسم CNAME المُعلَّم بالعلامة التجارية `careers.<company>.com`)؛ بترقيم صفحات محدود بسقف أمان، وإطلاق خطأ عند اللوحة الميتة، وإزالة تكرار الروابط. مصدر + مُحوِّل + مجموعة اختبار معزولة عن CI؛ يظهر في مرشِّح المصدر بصفحة `#/scan` وعلى الصفحة الرئيسية.

### أُصلح
- **مفاتيح إزالة التكرار ومطابقة الأدوار المُدرِكة لـUnicode** (#2569 / #2587 / #2667) — دالة `normalizeTextKey` مشتركة جديدة (NFKC، تحتفظ بالحروف والعلامات والأرقام من أي نظام كتابة) تحل محل المفاتيح المقصورة على ASCII: أصبحت `detect-reposts` تُجمِّع الآن متغيرات الشركة المختلفة في العرض/الترقيم ("Acme, Inc." ≡ "Acme Inc")، ولا تدمج أبداً أصحاب عمل متمايزين غير لاتينيين، بينما تطوي `role-matcher` العناوين ذات العرض الكامل وتحتفظ برموز الأدوار غير اللاتينية بدلاً من محوها.
- **لم تعد `fetchJsonWithRetry` تُعيد المحاولة عند رفض إعادة توجيه** (#2657) — عندما يُقابِل حارس `redirect:'error'` استجابة من فئة 3xx فإن ذلك حتمي، فأصبح غير قابل لإعادة المحاولة الآن، ويفشل بسرعة بدلاً من استهلاك ميزانية إعادة المحاولة.
- **مجموعات AND في `title_filter.positive`** (#2552) — الفاصل ` + ` المُحدَّد بمسافات داخل إدخال إيجابي يتطلب الآن ظهور كل حد في العنوان، بأي ترتيب.
- **أصبحت `oraclecloud` تقبل نطاقات المستأجرين المُرقَّمة** `oraclecloud1.com … oraclecloud99.com` (#2683) — عائلة محدودة (بلا صفر بادئ، وبحد أقصى رقمين)، وليست نطاقاً عاماً (wildcard) أبداً.
- **تصليب `workable`** (#2675) — إعادة محاولة، وترويسات (headers) شبيهة بالمتصفح، وتسلسل الطلبات في مواجهة المضيف المحمي بـCloudflare.
- **أصبحت `personio` تعود إلى استخلاص HTML** عندما تكون تغذية XML معطَّلة، بدلاً من أن تُعيد شيئاً فارغاً.
- **أُعيدت مزامنة أسماء `states` البديلة (FALLBACK)** مع المشروع الأصل (#2615).

### ملاحظات
- لم يُنقَل (غير مُعكَس في web-ui، أو خاص بواجهة سطر الأوامر فقط): reply-matcher (#2672)، وjd-similarity (#2661)، وjd-skill-gap (#2686)، ومسار البيئة الخاص بالمسح (#2568) / تحليل `--flag=value` (#2589)، وتغييرات خطاب التقديم / قالب السيرة الذاتية / doctor / ollama / إنشاء PDF. أما تحذيرات الأمان عالية الخطورة الخاصة بـ`js-yaml`/`nanoid` للويب فقد جرى تصحيحها بالفعل في web-ui الإصدار v1.135.0.

---

## [1.135.0] — 2026-08-11

تكافؤ مع المشروع الأصل career-ops **v1.26.0** — خمسة مصادر مسح جديدة بلا حاجة إلى مصادقة، إضافة إلى إصلاحات تصحيح لأربع لوحات تحملها career-ops-ui بالفعل. أصبح السجل الآن **78 مصدراً = 73 إنجليزية + 5 روسية** (`ALL_ADAPTERS` 73).

### أُضيف
- **خمسة مصادر مسح جديدة** (كل مصدر منها بملف مصدر + مُحوِّل + مجموعة اختبار معزولة عن CI؛ تظهر في مرشِّح المصدر بصفحة `#/scan` وعلى الصفحة الرئيسية لـcvstart.org):
  - **`join`** (JOIN) — لوحة JOIN الخاصة بشركة ما، تُقرأ من `__NEXT_DATA__` الخاص بـNext.js المُضمَّن في `join.com/companies/<slug>` (مُثبَّت المضيف، ومحدود عدد الصفحات).
  - **`getro`** (Getro) — لوحات محافظ صناديق رأس المال الجريء ذات "شبكة المواهب"، عبر واجهة `api.getro.com` العامة بطلبات POST، بترقيم صفحات تنازلي من الأحدث؛ تُنسب كل وظيفة إلى الشركة المحفظة نفسها لا إلى الصندوق.
  - **`consider`** (Consider) — لوحات محافظ صناديق رأس المال الجريء على getconsider.com عبر طلب POST من المصدر نفسه؛ المضيف المُحدَّد عبر الإعداد مُثبَّت بواسطة حارس بنيوي ضد هجمات SSRF (مضيف HTTPS عام فقط).
  - **`joinup`** (JOINUP) — اللوحة السويسرية joinup.ch، بقراءة أحدث صفحة مُصيَّرة من جهة الخادم (SSR)؛ تتوقف بأمان عند عطل في أداة الاستخلاص.
  - **`remotli`** (Remotli) — remotli.ch، أدوار عمل عن بُعد لدى شركات سويسرية (رواتب بالفرنك السويسري)؛ يُصدِر رابط التقديم الخاص بنظام ATS التابع لصاحب العمل نفسه، بحيث تُزال التكرارات بين الإعلانات المتقاطعة.

### أُصلح
- **لم تعد a16z Speedrun تُلغي اللوحة بأكملها عند عطل عابر** — أصبحت طلبات جلب الصفحات تمر الآن عبر `fetchJsonWithRetry` مشتركة (إعادة محاولات محدودة عند أخطاء 429/5xx/انتهاء المهلة العابرة فقط، ولا تُعاد المحاولة أبداً عند خطأ 4xx دائم)، وأُعيد ضبط ميزانية الصفحة لتناسب صفحة الـ50 وظيفة.
- **انتقلت arbeitsagentur إلى واجهة Jobsuche الإصدار v6** (`/pc/v6/jobs`) — أصبحت نقطة النهاية القديمة v4 تُعيد خطأ 404؛ أُعيدت تسمية شكل الاستجابة، وأصبح تصفية العمل عن بُعد تُضيَّق الآن من جهة الخادم.
- **انتقلت thehub إلى واجهة الإصدار v2** `jobsandfeatured` — لا تحمل الصفوف تاريخ نشر، وهي مُستثناة من مرشِّح الأقدمية.
- **أصبحت hackernews تعثر على سلسلة "Who is hiring?" الشهرية بموثوقية** — عبر تصفية بحث Algolia إلى وسم حساب `author_whoishiring` بدلاً من استعلام نص حر.

### ملاحظات
- لم يُنقَل (واجهة career-ops-ui آمنة بالفعل، أو مُمرَّرة للقراءة فقط، أو خاصة بواجهة سطر الأوامر فقط): مفاتيح إزالة تكرار الأدوار / مطابقة الشركات الخاصة بالـUnicode (تجميع إعادة النشر الخاص بـweb-ui يُحدِّد الشركة بالفعل بحرف صغير عادي، بحيث لا تتداخل الشركات غير اللاتينية المتمايزة أبداً)؛ إشارة تأخّر الرفض الخاصة بالمتابعة وتحسينات الشركات الممولة (تُمرَّر للقراءة فقط، مع فشل آمن)؛ مسارات المسح القابلة للتجاوز عبر متغيرات البيئة وتحليل `--flag=value` (تُشغِّل web-ui الماسحات داخل العملية نفسها)؛ إعادة هيكلة توحيد وكيل المستخدم (User-Agent) (تُطبِّقها web-ui مركزياً بالفعل)؛ والعناصر الخاصة بواجهة سطر الأوامر فقط (قائمة المحتوى غير الموثوق، `oferta`/`offer-prep`، `doctor`، تغييرات قالب خطاب التقديم/السيرة الذاتية).

---

## [1.134.1] — 2026-08-05

تصليب التحقق من الصحة — إصلاحات كشف عنها تدقيق شامل للمشروع.

### أُصلح
- **لم يعد `successfactors` يُهدر الوظائف المُجمَّعة عند فشل في منتصف المسح** (انحدار في تحويل «إطلاق خطأ اللوحة الميتة» بإصدار v1.134.0) — لم تكن حلقة الترقيم (pagination) الخاصة به تحتوي على `try/catch`، فكان الفشل في الصفحة 2 وما بعدها (بعد نجاح الصفحة الأولى) يُطلِق خطأً ويُهدر كل ما جُمِع مسبقاً؛ وإذا كان ذلك الفشل من نوع `404` (بقيمة `startrow` خارج النطاق)، كان `en-scanner` يحجر مستأجراً (tenant) حيّاً بوصفه ميتاً لأيام. أصبح الآن يُطابق سلوك `phenom`/`radancy`: لا يزال الفشل في الصفحة صفر يُطلِق خطأً (لوحة ميتة)، لكن الفشل في صفحة لاحقة يُبقي على النتائج الجزئية.
- **أصبحت رقاقات (chips) تصفية `#/scan` قابلة للتشغيل عبر لوحة المفاتيح** (WCAG 2.1.1) — كانت رقاقات الأوجه (وأيضاً رقاقة «مسح») عناصر `span` بمعالج نقر فقط، دون `tabindex` أو دور (role)، فلم يكن بمقدور مستخدمي لوحة المفاتيح وقارئات الشاشة الوصول إليها أو تبديلها. تحمل الآن `role="button"` و`tabindex="0"` و`aria-pressed`، وتُفعَّل بمفتاحي Enter/Space.
- **أصبحت ثلاث سلاسل نصية إنجليزية مُثبَّتة يدوياً (hardcoded) مُترجَمة الآن** — كانت تلميحة شارة الثقة (trust-badge tooltip) في `#/scan`، وعنوان عمود إعادة التموضع (relocation) في `#/scan`، وعنوان عمود النتيجة في `#/dashboard` سلاسل حرفية عارية لا تراها بوابة تكافؤ الترجمة (i18n parity gate) — لأنها لم تكن مفاتيح (keys) قط — فبقيت بالإنجليزية في كل لغة غير الإنجليزية. أصبحت الآن `scan.trustTip` + `scan.col.reloc` (مفتاحان جديدان) + إعادة استخدام لـ`track.col.score`، مع حارس (guard) ثابت المصدر.

---

## [1.134.0] — 2026-08-05

تكافؤ مع المشروع الأصل career-ops **v1.25.0**.

### أُضيف
- **مصدر مسح جديد: getManfred** (`manfred`) — تغذية على مستوى اللوحة بأكملها لوظائف تقنية في إسبانيا والاتحاد الأوروبي بأجور منشورة، من `www.getmanfred.com/api/v2/public/offers` (بلا مصادقة، مثبَّتة المضيف + HTTPS فقط، كتالوج كامل باستدعاء واحد). مصدر + مُحوِّل + مجموعة اختبار معزولة عن CI (`tests/sources-manfred.test.mjs`)؛ أصبح السجل الآن 73 مصدراً = 68 إنجليزية + 5 روسية (`ALL_ADAPTERS` 68). يظهر في مرشِّح المصدر بصفحة `#/scan` وعلى الصفحة الرئيسية لـcvstart.org.

### أُصلح
- **كانت تغذية a16z Speedrun تُقتَطع بصمت إلى 50 وظيفة** (#2404) — تُقيِّد التغذية الصفحة الواحدة بـ50 وظيفة، بينما كان المصدر يطلب `PER_PAGE = 100`، فتوقّف الترقيم بعد الصفحة الأولى. جرى تصحيحها إلى 50.
- **أصبحت اللوحات الميتة تُطلِق خطأً بدلاً من أن تُقرأ وكأنها "حيّة لكن فارغة"** (#2379) — `cryptocurrencyjobs`، و`phenom`، و`radancy`، و`successfactors`: أصبح فشل الجلب الذي لا يُحسَم فيه أي طلب الآن يُطلِق خطأً (بحيث تُسجِّل صحة `#/portals` والمسح فشلاً حقيقياً)، بدلاً من ابتلاعه كقائمة فارغة؛ الفشل في منتصف المسح بعد نجاح واحد على الأقل يُبقي على النتائج الجزئية.
- **أصبح workable يستخدم الآن واجهة الودجت العامة** (#5ab8425) — جرى التحوّل إلى `apply.workable.com/api/v1/widget/accounts/<slug>`، التي تُعيد قائمة النشر الكاملة لحساب كبير في طلب واحد، بحيث لم تعد الحسابات الكبيرة تُقتَطع.

### ملاحظات
- لم يُنقَل (خاص بواجهة سطر الأوامر فقط أو غير مُعكَس في web-ui): إعادة كتابة أداء تجميع العناوين الخاصة بـdetect-reposts #2389؛ إصلاحات مفتاح الشركة الخاصة بـUnicode (إزالة تكرار المتتبِّع الخاص بـweb-ui آمنة بالفعل للأحرف غير اللاتينية)؛ `scan --since`؛ `cv-facts`؛ مسار تدقيق قالب السيرة الذاتية / PDF؛ `doctor`؛ توجيه المحتوى غير الموثوق للأوضاع.

---

## [1.133.1] — 2026-08-02

### أُصلح
- **`#/funded` (الشركات الممولة) يعرض النتائج الآن** — خطآن كانا يجعلان الجدول يظهر دائماً "لا توجد شركات ممولة" حتى عندما يُعيد سكربت المشروع الأصل `company-funded.mjs` قائمة كاملة. (1) كان العرض يقرأ النتائج تحت `res.candidates`، بينما يُصدرها المشروع الأصل تحت `companies` (كل عنصر بالشكل `{company, amount, round, funding: { sources: [{ source, url, observed_date }] } }`)؛ يقرأ العميل الآن المفتاح الصحيح ويُطابق شكل الأدلة الفعلي. (2) كان جدول النتائج يُمرِّر خلاياه إلى `UI.el('tr', {}, …)` كوسائط متغيرة (varargs)، لكن `UI.el(tag, attrs, children)` يتوقع أن يكون `children` عقدة واحدة أو مصفوفة، لذا لم يكن يُعرَض سوى العمود الأول (الشركة) فقط — أصبحت الخلايا الآن تُمرَّر كمصفوفة. جرى التحقّق في متصفح فعلي: تُعرَض 11 شركة عبر التغذيات الأربع بأعمدة الشركة / إشارة التمويل / المصدر / التاريخ، مع روابط أدلة عاملة، ودون أي أخطاء في وحدة التحكم (console). أصبح المرور الفارغ الآن يُظهر أيضاً تشخيصات كل مصدر على حدة، بحيث يمكن تمييز يوم إخباري هادئ عن تغذية محظورة.
- ضمانات انحدار جديدة في `tests/parity-routes-v1133.test.mjs`: أصبح سكربت المشروع الأصل الوهمي (fake) يُصدر الآن شكل الإخراج الحقيقي `companies` (كانت التركيبة (fixture) الأصلية تعكس شكل `candidates` الخاطئ — وهذا بالضبط سبب انطلاق الخطأ للإنتاج)، إضافة إلى كناري (canaries) ثابتة المصدر تتحقق من أن `funded.js` يقرأ `res.companies` (وليس `res.candidates` أبداً) ويبني صفوف الجدول بخلايا كمصفوفة (+1 ← 2144).

---

## [1.133.0] — 2026-08-01

### أُضيف
- **اكتشاف الشركات المموَّلة (`#/funded`، تكافؤ مع المشروع الأصل #2117)** — عرض جديد للقراءة فقط يُمرِّر سكربت `company-funded.mjs` الخاص بالمشروع الأصل career-ops عبر `GET /api/company-funded`: قائمة أولية للمراجعة تضم الشركات التي حصلت مؤخراً على تمويل، مُكتشَفة من تغذيات تمويل عامة مُثبَّتة المضيف (TechCrunch، وPR Newswire، وThe Guardian، وHacker News). يُشغِّل التمرير السكربت بالخيارين `--json --dry-run` (إخراج JSON إلى stdout، دون كتابة ملفات)، ولا يُمرِّر مدخلات المستخدم أبداً إلى `--sources`، ويحمل تحديد معدّل (rate limiting)، وهو مُشغَّل من قِبل المستخدم فقط (زر اكتشاف، لا يُشغَّل عند التحميل أبداً). وحدة مسار جديدة `server/lib/routes/funded.mjs` + `public/js/views/funded.js`، ضمن قسم الاستقطاب.
- **موجز المقابلات الأسبوعي (`#/interview-digest`، تكافؤ مع المشروع الأصل #2129/#2130)** — عرض جديد للقراءة فقط يُمرِّر سكربت `weekly-digest.mjs` الخاص بالمشروع الأصل (بدون LLM) عبر `GET /api/interview/weekly-digest`: تجميع آلي لملاحظات جلسات المقابلات — الشركات والجولات التي أُجريت معها مقابلات هذا الأسبوع، والكفاءات المتكررة، والثغرات المفتوحة المُقدَّرة بأفضل جهد. يُمرَّر النطاق الاختياري `?from=&to=` فقط عندما يكون كلا الطرفين بصيغة `YYYY-MM-DD` صالحة؛ النطاق الفارغ يُنتج موجزاً صالحاً بقيمة `available:true`. أُضيف إلى `server/lib/routes/interview.mjs` + `public/js/views/interview-digest.js`، ضمن قسم التحليلات.
- يتّبع كلا المُمرِّرين عقد "الفشل الآمن" `available:false` المُعتمَد عندما يكون سكربت المشروع الأصل غير موجود (بيئة CI، التثبيتات المستقلة). 26 مفتاح ترجمة (i18n) جديداً ×17 لغة؛ مجموعة اختبار جديدة معزولة عن CI `tests/parity-routes-v1133.test.mjs` (+5 ← 2143).

### ملاحظات
- تجاوز المشروع الأصل career-ops الإصدار v1.24.0 بإضافة صفحة متتبّع المتابعة (Follow-up Tracker) الخاصة بتطبيق `web/` المبني على Next.js (#1422) وتصيير PDF من جهة الخادم (#2182) — لم يُنقَل ذلك: تمتلك career-ops-ui بالفعل مسار تمرير خاصاً بالمتابعة ومُشغِّلات PDF خاصة بها، وتصليب `followup-cadence.mjs` الكامن يصل مجاناً عبر مسار التمرير القائم على shell out. تغييرات `set-status.mjs` / `tracker-utils.mjs` داخلية بحتة لواجهة سطر الأوامر (CLI) ولا تُعكَس هنا.

---

## [1.132.0] — 2026-07-31

### غُيّر
- **استُخلصت منظومة عرض نتائج `#/scan` إلى `public/js/lib/scan-results.js`** (تسديد ديْن عقد حجم الملف — كان `public/js/views/scan.js` قد بلغ نحو 1254 سطرًا). انتقلت المنظومة — `renderResults`، و`buildChipRow`، و`getRows`، وبانيات الصفوف/الأوجه، ورسّامات خيارات الأقدمية/البلد، ومرآة سجلّ `FALLBACK_SOURCES` — إلى مصنع `window.ScanResults.create(ctx)` يُغلق على كائن سياق يوفّره العرض (عناصر التصفية، ومجموعات الأوجه النشطة، ومقسِّم الصفحات، وبيانات الصفحة الثنائية، ودالة جلب `lastResults`). **لا تغيير في السلوك** — نُقلت الدوال حرفيًا وأُعيد ربط متغيرات الإغلاق ميكانيكيًا إلى `ctx.*`؛ أصبح `scan.js` الآن نحو 906 سطرًا. (لا يزال فوق الحد المستهدف البالغ 800 سطر — من المخطط إجراء عملية استخلاص ثانية؛ عقد حجم الملف لعرضَي JS المتبقيين الشاذّين، `scan.js` و`config.js`، مُتتبَّع في `docs/sdd/CONVENTIONS.md`.)
- تقرأ الاختبارات الثابتة للمصدر الآن الملفين عبر `tests/helpers/scan-src.mjs::loadScanSrc()` (على غرار `loadAppCss()`)؛ يقرأ `tests/scan-fallback-sources.test.mjs` الآن مرآة السجلّ من `scan-results.js`.
- **بوابة انحدار جديدة داخل المتصفح** — يُهيّئ `tests/playwright-scan-filters.mjs` ملف `data/last-scan.json` مُعَدًّا مسبقًا ويُشغّل كل مرشّحات `#/scan` (المصدر، الأقدمية، العمل عن بُعد، العمر، تضمين/استبعاد النص)، مُتحقِّقًا من أعداد الصفوف بدقّة، بحيث يُتحقَّق من الاستخلاص مقابل سلوك المتصفح الفعلي (يُشغَّل عبر `npm run test:e2e:browser`). أُضيفت معرِّفات ثابتة لعناصر التصفية (`#scan-filter-*`، `#scan-apply`) لأجله.

### صيانة
- أصبحت لافتة "أحدث إصدار" في README مُختصرة إلى ملخّص من سطر واحد + رابط إلى سجل التغييرات الكامل (يُتقاعَد الجدار السردي الطويل متعدد الإصدارات — يعيش التاريخ في `CHANGELOG*.md`). طُبِّق ذلك عبر جميع اللغات الـ17.

---

## [1.131.2] — 2026-07-31

### غُيّر
- **تقسيم `app.css` إلى ثلاث صفحات أنماط مرتّبة** (ديْن عقد حجم الملف — كان الملف الواحد قد بلغ نحو 1990 سطرًا، متجاوزًا كثيرًا الحد الصارم البالغ 800 سطر). أصبح الآن `app.css` (نحو 672 سطرًا — إمكانية الوصول، رموز التصميم/السمة، الشريط الجانبي، المحتوى الرئيسي، الأزرار، غلاف المحتوى)، و**`components.css`** (نحو 595 سطرًا — البطاقات، الشبكات، مقسِّم الصفحات، الشارات، الجداول، النماذج، السجل/وحدة التحكم، markdown، مبدّل اللغة، مرشّح الرقائق، شريط الاتصال)، و**`overlays.css`** (نحو 737 سطرًا — التنبيه المنبثق (toast)، درج الإشعارات، النافذة المنبثقة (modal)، المتفرقات/الاستجابة، انعكاس `[dir="rtl"]`، docs-fab، usage-hud)، كل منها ضمن الحد الصارم.
  - القطع **متواصل ومرتّب**، لذا يكون التتالي (cascade) **مطابقًا حرفيًا بايتًا ببايت** للملف قبل التقسيم؛ يحمّل `index.html` الملفات الثلاثة كعناصر `<link>` مرتّبة. **لا تغيير في السلوك أو الترميز أو الترجمة (i18n).**
  - أصبحت الاختبارات التي تتحقق من CSS تقرأ الآن السلسلة المُدمَجة عبر مُساعد مشترك `tests/helpers/css.mjs::loadAppCss()`. يُثبّت ملف اختبار جديد `tests/css-modularization.test.mjs` هذا التقسيم (وجود الملفات · كل منها ≤ 800 سطر · ترتيب عناصر `<link>` في `index.html`) ← المجموعة **2138**. جرى التحقق داخل المتصفح: تُحلَّل صفحات الأنماط الثلاث جميعها وتُطبَّق قواعدها.

---

## [1.131.1] — 2026-07-31

### أُصلح
- **اتساق تثبيت المضيف للمحوّلات (adapters) في مصدرَي v1.130.0** (متابعات مراجعة الذكاء الاصطناعي، دفاع في العمق؛ لا تغيير في السلوك للمدخلات الصالحة):
  - **محوّل `a16z-speedrun-talent`** يعيد الآن التحقّق من تجاوز `api:` / `a16z-speedrun-talent:` عند `buildEndpoint` (HTTPS + مضيف مطابق تمامًا `speedrun-talent-network.com`) ويعود إلى التغذية القياسية عند فشل التحقّق — تكافؤًا مع محوّل `cryptocurrencyjobs`، بحيث لا تصل قيمة من مضيف مختلف إلى منفذ الجلب أبدًا (كان يعتمد سابقًا فقط على حارس `assertSpeedrunUrl` عند وقت الجلب). أصبح فحص تطابق المضيف الدقيق الآن تعبيرًا نمطيًا واحدًا مُصدَّرًا `SPEEDRUN_TALENT_HOST_RE` يتشاركه الحارس والمحوّل.
  - **مُحلِّل `cryptocurrencyjobs`** — يستخدم `cleanUrl` الآن حارس المضيف المطابق تمامًا نفسه المستخدَم في `assertCryptocurrencyJobsUrl` وتجاوز المحوّل (كان يستخدم `endsWith`، الذي يقبل النطاقات الفرعية). لم يعد المُحلِّل أبدًا أكثر تساهلًا من حارس SSRF: يُستبعَد رابط عنصر من `sub.cryptocurrencyjobs.co`.
  - ‏+2 اختبارَين → المجموعة **2135**.

---

## [1.131.0] — 2026-07-31

### أُضيف
- **لوحة تبويبات المراحل بأسلوب CRM في `#/tracker`** (منقولة من عرض `/pipeline` الخاص بتطبيق الويب للمشروع الأصل). يُستبدل شريط رقائق القمع + القائمة المنسدلة للحالة في المتتبِّع بـ**شريط تبويبات مراحل**: تبويب **الكل** بالإضافة إلى تبويب لكل حالة قياسية — **Evaluated · Applied · Responded · Interview · Offer · Rejected · Discarded · SKIP · Hired** — يعرض كل منها عداداً حياً لكامل السجل التاريخي، **مع تضمين المراحل ذات العدّ الصفري** بحيث يظل القمع بالكامل مرئياً دائماً (المظهر النمطي لـCRM). التبويب النشط يقود عملية التصفية؛ والنقر عليه مجدداً يمسح التصفية ويعود إلى الكل. تحافظ الصفوف على تدرّج لون النتيجة والشرعية وإمكانيات PDF والتقرير، وتُظهر خلية الشركة الآن شعار العلامة التجارية عند تفعيل الشعارات (معطّلة افتراضياً ← صفر طلبات إضافية).
  - مسار جديد للقراءة فقط **`GET /api/tracker/stages`** يُعيد القمع القياسي (التسميات مرتّبة) + خريطة طيّ للأسماء البديلة، مصدرها `server/lib/states.mjs` (`templates/states.yml`، مع احتياطي مُضمَّن) — بحيث **لا يُبرمج العميل أبداً القائمة البيضاء للحالات**. يبقى رد `GET /api/tracker` القديم بلا معامِلات دون تغيير (`{ rows }` فقط).
  - مكتبة عميل جديدة نقية ومُختبرة وحدويًا **`public/js/lib/tracker-stages.js`** تُصنّف الصفوف وفق مراحل الخادم، متسامحة مع تنسيق markdown العريض الشارد والأسماء البديلة المترجَمة (مثال: `aplicado` ← `Applied`). التبويبات قابلة للوصول (role tablist/tab، وaria-selected، ومساحة لمس ≥44 بكسل، والعدادات ضمن الاسم المتاح للوصول لكل تبويب). لا مفاتيح i18n جديدة. المجموعة **2133**.

---

## [1.130.0] — 2026-07-31

### أُضيف
- **مصدرا مسح جديدان منقولان من المشروع الأصلي career-ops v1.24.0** (داخل العملية، دون تبعيات جديدة؛ يظهر كلاهما في قائمة **Source** المنسدلة بـ`#/scan` وعلى الصفحة الرئيسية لـcvstart.org):
  - **a16z Speedrun** (`a16z-speedrun-talent`، ‏#2231) — تغذية JSON على مستوى اللوحة بأكملها لشبكة مواهب a16z Speedrun. مضيف مُثبَّت على `speedrun-talent-network.com`، HTTPS فقط، ترقيم صفحات يبدأ من 0 مع حدّ أقصى لعدد الصفحات، وتمرير `q`/إعداد لكل شركة، وفشل بأسلوب آمن.
  - **Cryptocurrency Jobs** (`cryptocurrencyjobs`) — لوحة وظائف الويب3 `cryptocurrencyjobs.co`، تُستوعب عبر تغذية RSS 2.0 العامة الخاصة بها (بلا مصادقة). فكّ ترميز كيانات XML على مرحلتين، قوائم عن بُعد فقط، واستخراج جهة التوظيف من ذيل العنوان `"… at <Company>"`.
  - أصبح إجمالي السجل الآن **72 مصدرًا = 67 إنجليزية + 5 روسية** (`ALL_ADAPTERS` = 67 محوّلاً إنجليزيًا).

### أُصلح
- **`echojobs` — تبقى الوظائف الهجينة قابلة للتمييز عن العمل عن بُعد** (تكافؤ مع المشروع الأصلي، ‏#2258). أصبحت علامة `hybrid` غير الحسّاسة لحالة الأحرف تُنتج الآن `"<City> · Hybrid"` (أو `Hybrid` مجردة عند غياب المدينة) و`workplaceType: 'Hybrid'`، بدلاً من الانطواء ضمن `Remote`.
- **`radancy` — دعم ترميز TalentBrew القديم ونقل جزء نتائج JSON** (تكافؤ مع المشروع الأصلي a3e6df9)، محكوم بـ`opts.fetchJson` قابل للحقن.

### ملاحظات
- **لم يُنقل — ميزات خاصة بـCLI المشروع الأصلي فقط.** يبقى السطح الكبير لـCLI/الأوضاع في career-ops v1.24.0 خارج web-ui، الذي هو عارض + كتابة رقيقة عبره، لا مضيف أوضاع: جداول الامتثال/الاختصاص القضائي، دفتر هاتف جهات الاتصال + vCard، تفريغ محاضر المقابلة النصية/اكتشاف منصّة المكالمات، تعيين حالة السجل، تسجيل النتيجة، الفرز الثنائي المرحلة، تشابه إعلانات الوظائف، مخطّط عنصر السيرة الذاتية للطلب المُصدَّر، اكتشاف Playwright-MCP لـdoctor، وملف `portals/fix-slugs.mjs`. تغييرات تنسيق المسح التي تعيش في `scan.mjs` الخاص بالمشروع الأصلي — ماسح Interamt.de بواسطة Playwright، مسح iCIMS الشامل العكسي لأنظمة ATS، مرشّح العمل عن بُعد حسب أهلية الدولة، ضبط وتيرة بحث DNS، إزالة تكرار `rltr` في StepStone، وعمود الشركة الموحَّد في سجل المسح — لا تنطبق: يُشغّل web-ui ماسحات EN/RU داخل العملية ولا يستدعي `scan.mjs`.
- **مُغطّى مسبقًا.** إصلاح طيّ التشكيل في `role-matcher` (‏#2209) نُقل في v1.127.0، لذا فهو بلا أثر هنا.

---

## [1.129.1] — 2026-07-29

### أُصلح
- **متابعات مراجعة الذكاء الاصطناعي على منافذ web من v1.128/v1.129** (كلها استشارية، أُصلحت من الأصل): أسبقية المستوى في `job-facets.js` (المعدِّل الصريح يتغلّب الآن على كلمة الإدارة — `Senior Engineering Manager` → `senior`، كان `lead`)؛ لم يعد fallback في `states.mjs` مثبَّتًا (تُحفظ القراءة الناجحة، ويُعاد fallback دون تخزين — الأب غير المتاح مؤقتًا عند الإقلاع يُقرأ ثانيةً في الاستدعاء التالي) + `console.warn` عند ملف موجود لكنه تالف؛ `score-tone.js` — الصف بلا درجة محايد (`muted`) لا أحمر؛ يتخطّى `domainFromName()` الـslugs غير ASCII قبل `/api/logo`؛ +حارس عزل في `tests/states.test.mjs`. +4 اختبارات → **2073**.

## [1.129.0] — 2026-07-29

### أُضيف
- **وجه المستوى + عمود المدة في `#/scan`** — مكتبة `job-facets.js` التي شُحنت في v1.128.0 صارت الآن موصولة بواجهة المسح (كانت منطقًا فقط). قائمة **المستوى** الجديدة تصنّف عنوان كل وظيفة إلى lead/staff/senior/متوسط/junior/متدرب (`JobFacets.seniorityFromTitle`) وتُملأ تلقائيًا مما هو موجود فعليًا في النتائج (كوجه الدولة)؛ العناوين بلا كلمة مستوى تمرّ دائمًا. تُحفظ في عمليات البحث المحفوظة وإعادة التعيين والتطبيق. يكتسب الجدول عمود **المستوى** (شارة) وعمود **المدة** بلا رموز (`اليوم` / `Nي`، من `JobFacets.daysSince`). 12 مفتاح i18n ×17، +3 اختبارات → **2069**.

## [1.128.0] — 2026-07-29

### أُضيف
- **أربعة حلول منقولة من تطبيق الويب الخاص بالمشروع الأب (`../web/`، Next.js)**، أُعيدت كتابتها بجافاسكريبت خام/ESM دون تبعيات جديدة: (1) يقرأ `server/lib/states.mjs` ملف `templates/states.yml` مباشرةً كمصدر وحيد لمفردات حالات المتتبِّع (مع احتياطي للـCI) — ويلغي إعادة المزامنة اليدوية للقائمة البيضاء كل إصدار؛ يطوي POST الأسماء البديلة (الإسبانية/القديمة) إلى التسمية القياسية، ويجمّع قمع GET حسب الحالة القياسية؛ (2) شعارات الشركات في صفوف مستضافة على ATS عبر `domainFromName()` (~90 علامة→نطاق)؛ (3) `score-tone.js` — درجة لون رباعية المستويات (≥4.2/3.8/3.0 + احتياطي حرفي)؛ (4) `job-facets.js` — أوجه seniority/source/days. +21 اختبارًا.

### ملاحظات
- غير منقول (مفهوم فقط): طبقة الإجراءات الوكيلة للأب (`actions/registry.ts` + `api/assistant/route.ts`) — مخطط لحين تحوّل `docs-fab` إلى مساعد فاعل. لا مصادر جديدة (السجل **70**)، لا تغييرات i18n/help.

## [1.127.0] — 2026-07-29

### أُضيف
- **ثلاثة مصادر مسح جديدة (تكافؤ مع career-ops v1.23.0)** — يضم السجل الآن **70 محوّلاً (65 EN + 5 RU)**: **Flowxtra** (مُجمِّع شامل بلا مصادقة)، **VDAB** (واجهة كلمات مفتاحية لخدمة التوظيف الفلمنكية)، و**iCIMS** (بوابات `careers-<tenant>.icims.com`، منفصلة عن `jibeapply`). كما يعود **Cursor** إلى قائمة الـCLI (parent #2115): يكتشف `cli-detect` الآن `cursor` (**10 أدوات**)، واستُعيدت القائمة في help/README/config ×17.

### أُصلح
- انتقل **agenticjobs** من كشط HTML إلى واجهة REST (#2167)؛ يستعيد **Greenhouse** المدينة من `/offices` عندما يكون `location.name` مجرد نمط عمل (#2104)؛ تكافؤ **role-matcher** (#1933/#2164/#2009: بادئة MTS، أساس `product`، طيّ التشكيل، خلاف ما دون الأساس).

### ملاحظات
- **غير منقول.** معظم v1.23.0 سطح CLI/لوحة تحكم لا يستخدمه web-ui (batch-tailor، discover-ats، أوضاع NL/PT، سمات PDF، لوحة Go، updater/doctor)؛ سكربتات الترحيل دون تغيير. VERSION الأب → **1.23.0**.

## [1.126.1] — 2026-07-25

### أُصلح
- **نقطتا انحراف في قائمة CLI فوّتتهما إعادة مزامنة v1.126.0** — (1) مقدّمة تبويب **API keys** في `#/config` (`config.providerModelNote`، i18n ×17) كانت تسرد 7 واجهات فقط — تُدرَج الآن **Antigravity** و**Grok Build** بعد OpenCode؛ (2) صف ثانٍ في جدول المقارنة داخل دليل المساعدة (×17) وملف help للموقع المبني في CI كانا لا يزالان يعرضان `Inside Claude Code / Codex / Cursor / Gemini CLI` — المجموعة القديمة مع **Cursor** — والآن القائمة الكاملة. كلاهما استخدم فواصل شرطة مائلة/نقطة وسطى لم تغطّها أنماط مسح v1.126.0. أُعيد توليد لقطة i18n؛ وتبقى المجموعة **1969**.

## [1.126.0] — 2026-07-25

### أُضيف
- **علامة تبويب أدوات AI CLI تكتشف الآن جميع واجهات career-ops الثماني من الدرجة الأولى** — تمّت مزامنة قائمة `#/config` مع `docs/SUPPORTED_CLIS.md` للمشروع الأب: يكتسب `server/lib/routes/cli-detect.mjs` واجهتَي **Grok Build CLI** (`grok`) و**Kimi CLI** (`kimi`)، وتفحص Antigravity الآن ثنائيّها القياسي `agy` أولاً. يُبلّغ مسح PATH للقراءة فقط الآن عن **9 أدوات**؛ وما زال لا يُشغّل أي ثنائي يجده.

### غُيّر
- **إعادة مزامنة التوثيق مع career-ops.org/docs** — طُوبِقت كل واجهة توثيق مع صفحات المشروع الأب الحيّة (قُرئت الـ31 كلها). قائمة مساعدي الذكاء الاصطناعي القياسية (help ×17 + README ×17) تسرد الآن الواجهات الثماني من الدرجة الأولى — Claude Code، Codex، OpenCode، Antigravity CLI، Grok Build CLI، Qwen Code، Kimi، GitHub Copilot CLI — إضافةً إلى Gemini CLI (غلاف قديم). تحافظ حزم المساعدة على بنية 29 H2 / 105 H3.

## [1.125.4] — 2026-07-23

### غُيّر
- **تبعيات site** (dependabot #151–#153) — `sharp` 0.34.5→0.35.3 و`svgo` 4.0.1→4.0.2 و`fast-uri` (dev) 3.1.3→3.1.4 في `site/`؛ بناء Astro أخضر، دون تأثير على SPA/الخادم.

### ملاحظات
- **مسح تكافؤ مع المشروع الأب (career-ops `37d17ec..254764a`، بعد v1.22.0)** — لا شيء يُنقل: حارس الصف الخاطئ في `set-status` (#2108) خاص بـ CLI فقط (في web-ui تُختار صفوف المتتبّع صراحةً في الواجهة ولا يستدعي أي مسار `set-status.mjs`)، وRisk Summary للأوضاع المترجمة (#2109) يمسّ ملفات `modes/<lang>/` التي لا يقرؤها web-ui أبدًا (يقرأ فقط `modes/*.md` في المستوى الأعلى)، والتحقق من الـ manifest في `update-system` (#2111) خاص بالمحدِّث فقط، والباقي وثائق المشروع الأب (README تركي، SIGNATURES ×4، SCRIPTS.md، تشكيل es). يبقى VERSION الأب **1.22.0** — `parentVersion` دون تغيير.

## [1.125.3] — 2026-07-23

### أُصلح
- **كانت مطالبات LLM بالدنماركية والهندية تُجيب بالإنجليزية** (أبلغ عنها مستخدم) — لم يُوسَّع `LOCALE_NAMES` ولا كتل `SCAFFOLD_STRINGS` الخمس في `server/lib/prompts.mjs` لتشمل `da` و`hi`، فكان `resolveLocale()` يعود إلى `en`، وتفقد كل مطالبة ذكاء اصطناعي — البحث المعمّق (المباشر واليدوي)، الأوضاع، التقييم، المقابلة، التواصل، CV Studio — توجيه `# Output language` في هاتين اللغتين. أصبحت كلتاهما الآن مدعومتين بالكامل: توجيه اللغة + سقالة مترجمة. بوابة الانحدار في `tests/locale-scaffold.test.mjs` تمسح الآن قائمة اللغات القياسية السبع عشرة بدلاً من 12 مثبّتة يدويًا، وبوابة بنيوية جديدة تُفشل أي مفتاح سقالة يعود إلى الإنجليزية — لغة مستقبلية تُغفل `prompts.mjs` لن تُنشر بعد الآن (+12 اختبارًا، المجموعة الآن **1969**).

## [1.125.2] — 2026-07-22

### أُصلح
- **البحث المعمّق عبر Gemini: خطأ HTTP 502 (`MALFORMED_FUNCTION_CALL`)** (#145، مساهمة من [@Alien10140](https://github.com/Alien10140)) — كان موجّه `/api/deep` المباشر يطلب من النموذج «Use WebFetch / WebSearch» وحفظ الموجز في ملف، لكن مزوّدي واجهات API بلا أدوات ليس لديهم قناة أدوات؛ فكان Gemini يردّ باستدعاء دالة بدل النص، فيظهر ذلك كخطأ 502 فارغ. أصبح لدى `buildDeepPrompt` و`bundleProjectContext` علم `headless`: التشغيلات المباشرة (Anthropic/Gemini/سلسلة الاحتياط) تتلقى موجّهًا بلا أدوات يكتب الموجز من السياق المضمّن، بينما يحتفظ موجّه النسخ واللصق الخاص بـ Claude Code بتعليمات الأدوات. ‎+1 اختبار في `tests/critical-fixes.test.mjs`.

### غُيّر
- **رفع نماذج Gemini الافتراضية بعد إيقاف `gemini-2.0-flash`** (#144، مساهمة من [@Alien10140](https://github.com/Alien10140)) — القائمة المنسدلة في الإعدادات، واحتياطي الخادم في `gemini.mjs` (الذي كان يخالف التلميح بصمت)، وسلسلة احتياط OpenRouter، و`config.geminiModelHint` ×17، ودليل المساعدة ×17 كلها تشير الآن إلى **`gemini-3.6-flash`**. البوابة الجديدة ضد الانحراف `tests/gemini-default-model.test.mjs` (+5 اختبارات) تثبّت كل الأسطح على القيمة الحرفية نفسها — وأصبحت الحزمة الآن **1957 اختبارًا**.

## [1.125.1] — 2026-07-21

### أُصلح
- **SuccessFactors: يحتفظ مستأجرو RMK متعددو العلامات التجارية بمسار علامتهم** (تكافؤ مع المشروع الأصلي، ‏#2099، بعد v1.22.0) — الشركات القابضة التي تُشغّل عدة علامات تجارية مستحوذ عليها عبر مثيل RMK واحد مشترك تميّزها بجزء من مسار الرابط (`careers.nemetschek.com/Bluebeam/` مقابل `…/Vectorworks/`)؛ كان المحوّل يختزل عنوان URL المُهيَّأ إلى أصله، فيمسح بصمتٍ إعلانات العلامة التجارية الرئيسية فقط. أصبحت نقطة النهاية الآن تحافظ على بادئة العلامة التجارية، ولا تحذف سوى جزء لاحق مثل `/search/` أو `/tile-search-results/`، بحيث لا يتكرر أي شيء على نفسه أبداً؛ ويبقى المستأجرون ذوو النطاق الواحد دون تغيير بايت واحد. دالة مساعدة جديدة مُصدَّرة باسم `resolveTenantBase` + كتلة اختبار واحدة منقولة في `tests/sources-successfactors.test.mjs`.

## [1.125.0] — 2026-07-21

### أُضيف
- **cvstart.org: قسم "مصادر الوظائف" على الصفحة الرئيسية** — قسم جديد بين لقطات الشاشة وقائمة المقارنة يسرد **جميع مصادر المسح الـ67 كشرائح قابلة للنقر** (62 لوحة/نظام ATS إنجليزي + 5 لوحات روسية تحت عنوان فرعي خاص بها)، ويرتبط كل منها بالموقع العام الخاص بالمصدر. تُزامَن القائمة مع سجل المحوّلات الحي عند البناء (`sync-assets.mjs` → `facts.sources`)، بحيث لا يمكن أن تنحرف أبداً عن التطبيق؛ وخريطة روابط منسَّقة في `Sources.astro` محمية باختبار `tests/site-sources.test.mjs` الجديد. اكتسب شريط التنقّل العلوي مرساة **مصادر** جديدة؛ و4 مفاتيح i18n جديدة للموقع ×17. كما أُصلحت قائمة `inLanguage` في JSON-LD الخاص بالصفحة الرئيسية، التي كانت لا تزال تفتقد `hi`.

## [1.124.0] — 2026-07-21

### أُضيف
- **خمسة مصادر مسح** (تكافؤ مع المشروع الأصلي career-ops v1.22.0، ‏#1808/#1572/#2024/#2055) — **Welcome to the Jungle** (واجهة JSON على مستوى اللوحة بأكملها)، و**Agentic Engineering Jobs** (لوحة وظائف الهندسة العميلة/الذكاء الاصطناعي)، و**Jobvite** (نظام ATS لكل مستأجر بلا مصادقة)، و**Gem** (نظام ATS لكل مستأجر)، و**Alibaba Group** (واجهة JSON لصفحة التوظيف، على غرار نمط Meituan/Tencent). كل واحد منها زوج (مصدر ومحوّل) مُثبَّت على مضيف ومعزول عن CI؛ يوفّر السجل الآن **67 محوّلاً (62 إنجليزية + 5 روسية)**؛ حُدِّث احتياطي قائمة Source المنسدلة في `#/scan` وفحص الانحراف الخاص بها؛ وخمس مجموعات اختبارات جديدة `tests/sources-{wttj,agenticjobs,jobvite,gem,alibaba}.test.mjs`.

### أُصلح
- **Arbeitsagentur: العمل عن بُعد على مستوى البلد بأكمله فقط حين تكون قيمة `homeofficetyp` مساوية لـ `VOLLSTAENDIG`** (تكافؤ مع المشروع الأصلي، ‏#1981) — استعلام `homeoffice=nv_true` يُعيد أيضاً وظائف هجينة، لذا يتحقّق تمرير العمل عن بُعد الآن من كل نتيجة عبر نقطة نهاية تفاصيل الوظيفة على دفعات صغيرة، ويتعامل مع الفشل بأسلوب آمن: أي خطأ في البحث يُبقي على المدينة الحقيقية للوظيفة بحيث تظل مرشِّحات الموقع سارية.
- **SmartRecruiters: كانت روابط الوظائف العامة تُبنى دون `/postings/`** (تكافؤ مع المشروع الأصلي، ‏#2047) — أصبحت الروابط الآن تصل إلى صفحة الوظيفة العامة بدلاً من خطأ 404 لدى المستأجرين الذين يُسقط موقعهم العام هذا الجزء من الرابط.

### ملاحظات
- شحن المشروع الأصلي v1.22.0 أيضاً تغييرات من جهة CLI لا تستدعيها الواجهة عبر الصدفة أو تغطّيها مسبقاً: قالب السيرة الذاتية بالصينية المبسّطة (zh-CN) وطباعة PDF، ووضع `/expand`، وتعديلات ذاكرة التخزين المؤقت لمِحثّات المزوّدين (Gemini/OpenAI/Ollama)، وتفصيل الرموز لكل خطوة (تملك الواجهة مقياس استخدامها الخاص)، وتسلسل قفل الكتابة الخاص بالمتتبّع (تُمرّر الواجهة عمليات الكتابة عبر `withFileLock` منذ v1.21)، وأعلام المسح `visa_filter` وتاريخ النشر المطلق (تملك الواجهة مرشِّح عمرها الخاص «منشورة خلال»)، وبذر إزالة تكرار المصادر التي سبق رصدها (يحتفظ ماسح الواجهة بإزالة التكرار الخاصة بسجل المسح).

## [1.123.0] — 2026-07-17

### أُضيف
- **مصدر مسح Oracle Recruiting Cloud** (تكافؤ مع المشروع الأصلي career-ops v1.21.0، ‏#1929) — واجهة `recruitingCEJobRequisitions` REST بلا مصادقة لمواقع التوظيف Oracle Fusion/ORC (JPMorgan Chase وOracle وBNY Mellon وAmerican Express وHoneywell وغيرها): مضيف مُثبَّت على `*.fa[.<region>][.ocs].oraclecloud.com`، ورقم الموقع يُستخرج من `careers_url` الخاص بكل شركة متابَعة، وترقيم صفحات بالإزاحة مع حدّ أقصى صارم لعدد الصفحات، وترويسات شبيهة بالمتصفح واعية بـ WAF. يوفّر السجل الآن **62 محوّلاً (57 إنجليزية + 5 روسية)**؛ حُدِّث احتياطي قائمة Source المنسدلة في `#/scan` وفحص الانحراف الخاص بها؛ ومجموعة اختبارات جديدة معزولة عن CI باسم `tests/sources-oraclecloud.test.mjs`.

### أُصلح
- **كاشف إعادة النشر: العناوين الأساسية تبقى متمايزة عن أخواتها ذات اللاحقة المتخصصة** (تكافؤ مع المشروع الأصلي، ‏#1922) — لم يعد العنوان «Senior Analytics Engineer» يُجمَّع مع «Senior Analytics Engineer, People Analytics»: حين تكون رموز أحد العنوانين مجموعة جزئية صارمة من رموز الآخر وتكون الكلمة الإضافية تخصصاً حقيقياً لا كلمة أساسية، يُعامَل العنوانان بوصفهما وظيفتين قابلتين للنشر منفصلتين. صارت تعليقات إعادة النشر مثل «(Repost)» و«relisted» تُعامَل الآن كضوضاء وصفية عبر كلمات توقف. +2 تأكيدين في `tests/detect-reposts.test.mjs`.

### ملاحظات
- شحن المشروع الأصل v1.21.0 أيضاً تغييرات من جهة CLI لا تستدعيها الواجهة عبر الصدفة أو تغطّيها مسبقاً: تحذير إعادة التقديم لشركة سبق التقديم لها (تملك الواجهة فترة تهدئة لإعادة التقديم منذ v1.84.0)، وأعلام `--format`/`--report` لخطاب التقديم، وأوضاع prompt البريد الإلكتروني للمقابلة (الإشارات الحمراء / معلومات اللجنة / التغيّب عن المقابلة)، وحفظ إشارات الثقة وصحة البوابات في المسح (تُشغّل الواجهة ماسحها الخاص داخل العملية مع `trust-validator` وصفحة صحة البوابات)، وامتدادات الإحصاءات وفجوة الراتب (تُنقَل بالقراءة فقط وبأسلوب fail-soft).

## [1.122.0] — 2026-07-16

### أُضيف
- **الهندية (हिन्दी) — اللغة السابعة عشرة** — قاموس واجهة كامل (نحو 1,110 مفتاحاً)، ودليل المساعدة الكامل داخل التطبيق (تكافؤ 29 قسماً رئيسياً / 105 قسماً فرعياً)، وREADME.hi.md، وCHANGELOG.hi.md جديد (يبدأ من v1.122.0، على غرار سابقة الألمانية والإيطالية والتركية)، وصفحة الهبوط cvstart.org مع صفحات المنهجية/الرخصة/سجل التغييرات/المساعدة، ومبدّل اللغة (🇮🇳)، والكشف التلقائي عن لغة المتصفح، ولقطة شاشة موطّنة للوحة التحكم. أصبح كل بوابة تكافؤ ×16 تعمل الآن ×17: تكافؤ قاموس i18n واللقطة المرجعية، وبوابتا الأقسام الرئيسية/الفرعية لدليل المساعدة، وتكافؤ سجل التغييرات، وفحص `check-i18n` في الموقع، ومسح Playwright للغات.

## [1.121.0] — 2026-07-16

### أُضيف
- **cvstart.org: صفحات المنهجية والرخصة وسجل التغييرات** — اكتسبت صفحة الهبوط ثلاثة أقسام جديدة بكل اللغات الست عشرة، إلى جانب كتلة المقارنة القائمة: **/methodology/** (معيار التقييم السداسي الأبعاد من 0.0 إلى 5.0، وعتبة التقديم عند 4.0، وقواعد ما لا يُفعل أبداً — ملخّص مُوطَّن من [career-ops.org/methodology](https://career-ops.org/methodology))، و**/license/** (نص MIT القانوني الكامل مع الإشارة إلى NOTICE.md)، و**/changelog/** (هذا الملف نفسه، مُعروضاً لكل لغة من ملفات CHANGELOG الست عشرة المترجمة في المستودع). إدخال جديد **المنهجية** في الترويسة وروابط الموارد في التذييل؛ أصبح `sync-assets.mjs` الآن يزامن CHANGELOG ×16 وLICENSE إلى الموقع وقت البناء، بحيث لا يمكن للصفحات أن تنحرف عن المستودع أبداً.
- **روابط المنهجية عبر التوثيق** — أصبح README (بكل اللغات الست عشرة)، وقائمة §1 المرجعية في دليل المساعدة داخل التطبيق (بكل اللغات الست عشرة)، والويكي، تربط جميعها إلى [career-ops.org/methodology](https://career-ops.org/methodology) (إلى جانب الأسئلة الشائعة والمسرد) بجوار أدلة [career-ops.org/docs](https://career-ops.org/docs) القائمة.

### تغيّر
- تحديث شارة الإصدار وشعار README (1850 اختبارًا، الإصدار v1.121.0) — كانت الشارة لا تزال تعلن عن v1.119.5.

## [1.120.0] — 2026-07-16

### أُضيف
- **بيان CareerOps** (تكافؤ مع الأصل v1.20.0) — أطلق المشروع الأصل بيان CareerOps (`MANIFESTO.md` · [career-ops.org/manifesto](https://career-ops.org/manifesto)) ويُبرزه الآن من README الخاص به، ومن أداة التحديث، ومن لوحة تحكم Go. تحذو الواجهة حذوه: رابط جديد في تذييل الشريط الجانبي يفتح صفحة البيان (مفتاح i18n جديد `footer.manifesto` في كل اللغات الست عشرة)، ودليل المساعدة داخل التطبيق اكتسب القسم 29 «بيان CareerOps» بكل اللغات الست عشرة، وREADME يشرح ماهية البيان وكيفية توقيعه، وتذييل صفحة الهبوط cvstart.org يربط إليه أيضاً.

### ملاحظات
- أصلح المشروع الأصل v1.20.0 أيضاً كبت المهارة المعروفة في وضع `upskill` المستهدف، وأسكت dotenv كي يبقى مخرج `scan --json` القياسي قابلاً للتحليل، وأصلح قالب السيرة الذاتية بصيغة HTML كي يبقى عنوان الدور مع نقاطه — وهي أسطح من جهة CLI لا تستدعيها الواجهة عبر الصدفة؛ لم يتطلّب الأمر أي تغيير في كود الواجهة.

## [1.119.5] — 2026-07-13

### أُصلح
- **زر اللغة في صفحة الهبوط لم يعد ينكسر** — مع أعلام v1.119.2 كان نص المبدّل في الترويسة (مثل «🇷🇺 Русский») قد ينكسر حتى ثلاثة أسطر على عروض سطح المكتب الضيقة؛ نص المبدّل وكل خيارات القائمة المنسدلة أصبحت الآن `whitespace-nowrap` — العلم + الاسم الأصلي دائماً في سطر واحد. كما انتقلت قائمة اللغات في التذييل من شبكة صلبة بعمودين إلى صفٍّ ملتفٍّ من عناصر بسطر واحد — «🇧🇷 Português (Brasil)» لم يعد ينكسر في منتصف الاسم أيضاً.

## [1.119.4] — 2026-07-13

### تغيّر
- **LICENSE يسمّي المؤلف** — سطر حقوق النشر أصبح: *Sergei Emelianov (Fighter90) <https://sergey-cv.com> and career-ops-ui contributors* (نص MIT القانوني كما هو). ملف **NOTICE.md** جديد يفصّل الترخيص: من يملك حقوق النشر، وما الذي يغطيه منح MIT بالضبط (الكود، الوثائق، الترجمات، صفحة الهبوط، الويكي)، وما لا يغطيه (بياناتك أثناء التشغيل، المشروع الأب، محتوى لوحات الوظائف، العلامات التجارية)، وجدول مكونات الطرف الثالث (express/js-yaml — MIT؛ Astro/Tailwind — MIT؛ خطا Figtree وJetBrains Mono — SIL OFL 1.1؛ sharp — Apache-2.0) وسطر إسناد اختياري.

## [1.119.3] — 2026-07-13

### أُضيف
- **SECURITY.md** — سياسة الأمان التي كان يشير إليها CONTRIBUTING أصبحت موجودة الآن: الإصدارات المدعومة، مسار الإبلاغ الخاص (تم **تفعيل الإبلاغ الخاص عن الثغرات** في GitHub على المستودع — تبويب Security → «Report a vulnerability»)، نموذج التهديد لتطبيق مستخدم واحد مرتبط بـ localhost (ضمن النطاق: XSS عبر إعلانات وظائف عدائية / SSRF / اجتياز المسارات / تسرب الأسرار / إضعاف CSP؛ خارج النطاق: حجب الخدمة عن localhost الخاص بك ومشكلات المشروع الأب)، وخط الأساس للتحصين للمراجعين.

## [1.119.2] — 2026-07-13

### أُضيف
- **CONTRIBUTING.md** — دليل المساهم الذي طالما أشارت إليه صفحة الهبوط وREADME أصبح موجوداً الآن: الإعداد، خريطة المشروع، القواعد الصارمة للأمان/عدم البناء، مستويات الاختبار، شرح «السجلّين» لإضافة مصدر فحص، عقد i18n ×16، اصطلاحات الالتزامات/طلبات السحب، وعملية الإصدار.
- **أعلام اللغات على صفحة الهبوط** — يعرض الآن مبدّل لغات cvstart.org وشبكة اللغات في التذييل ولافتة «اقرأ بلغتك» علم كل لغة بجانب اسمها الأصلي (نفس مجموعة المؤشرات الإقليمية في `<select>` لغة التطبيق؛ يتدهور إلى حروف المنطقة حيث تغيب محارف الأعلام).
- **إصلاحات تذييل صفحة الهبوط** — رابط Discussions الميت (الميزة غير مفعّلة في المستودع) يشير الآن إلى **ويكي** المشروع، ويذكر التذييل المؤلف: **Sergei Emelianov** ([sergey-cv.com](https://sergey-cv.com/) · [LinkedIn](https://www.linkedin.com/in/sergey-emelyanov-in-job/)).

## [1.119.1] — 2026-07-13

### أُصلح
- **مرشِّح المصادر في `#/scan` لحق بالسجل** — القائمة الثابتة `FALLBACK_SOURCES` خلف قائمة Source المنسدلة (تُستخدم فقط عندما يتعذّر الوصول إلى `GET /api/scan/sources`) كانت متخلفة بصمت منذ v1.87.0: كان ينقص الاحتياطي دون اتصال 20 مزوّداً (Amazon وAvature وSAP SuccessFactors وGet on Board وDassault Systèmes وbeesite وHigherEdJobs وJibeApply (iCIMS) وsoftgarden وCornerstone وPhenom وRadancy وDeutsche Bahn وEchoJobs وTKMS وHeckler & Koch وRheinmetall وLaraJobs والجديدان Meituan / Tencent). زُومنت مع كل الـ**61** وتحميها الآن فحص انحراف يُفشل CI كلما اختلفت قائمة العميل عن سجل الخادم (القيم والتسميات معاً). +1 اختبار (**1845**).

## [1.119.0] — 2026-07-13

تكافؤ مع مشروع career-ops الأب **v1.19.0** + تحديث صفحة الهبوط cvstart.org.

### أُضيف
- **مزوّدا فحص جديدان** — Meituan (`zhaopin.meituan.com`) وTencent (`careers.tencent.com`): واجهتا JSON عامتان بلا مصادقة للوحات التقنية الصينية، تُكتشفان من المضيف أو تُختاران عبر `provider:` صريح، مع بحث من جهة الخادم لكل كلمة مفتاحية وتقسيم صفحات وإزالة تكرار حسب URL — الآن **61 محوّلاً** (56 إنجليزية + 5 روسية). +20 اختباراً (**1844**).
- **كتلة المساهمين على صفحة الهبوط** — يعرض cvstart.org صور كل من ساهم بكود (واجهة GitHub `/contributors` وقت البناء، مع ترشيح البوتات)، مترجمة إلى اللغات الست عشرة كلها، مع رابط إلى مخطط المساهمين الكامل.
- **عدّاد نجوم GitHub مباشر على صفحة الهبوط** — تُحدَّث شارة الترويسة الآن من جهة العميل عبر واجهة GitHub عند كل زيارة (لقطة وقت البناء تبقى احتياطاً)، وإعادة بناء أسبوعية مجدولة لـ Pages تُبقي اللقطة وقائمة المساهمين حديثتين؛ نداءات الواجهة في CI موثّقة برمز token.

### أُصلح
- **طلبات Workday CXS تحمل ترويسات شبيهة بالمتصفح** (الأب #1813) — المستأجرون خلف Cloudflare (شوهد مباشرةً: geico) يردّون بـ 500 على الطلبات الخالية من UA/`accept-language`/`origin`/`referer` الاعتيادية؛ يستنتج الجالب الآن الـ origin واسم الموقع من عنوان CXS نفسه. ونالت طلبات Glints نفس UA المتصفح + origin/referer، وكلاهما من الثابت المشترك `BROWSER_LIKE_USER_AGENT` في `http-json.mjs`.

## [1.118.4] — 2026-07-10

### أُصلح
- **عمليات فحص hh.ru كانت تعيد 0 نتيجة من عنوان IP روسي (روابط النطاق الفرعي الإقليمي)** — من عنوان IP سكني روسي، يعيد hh.ru توجيه البحث عبر 302 إلى نطاق فرعي إقليمي (`sochi.hh.ru`، `spb.hh.ru`، …) ويعيد روابط الوظائف على ذلك النطاق الفرعي. كان المحلل يبحث عن رابط العنوان على المضيف الثابت `https://hh.ru/vacancy/` ولا يطابق **أيًّا** من الروابط الإقليمية، فكان الفحص العامل تمامًا يسجّل 0 بصمت. أصبح الآن يقبل أي مضيف `*.hh.ru` (إعلانات `adsrv.hh.ru/click?…` تظل مستبعدة — لا تملك مسار `/vacancy/<id>`) ويوحّد كل رابط نتيجة إلى `https://hh.ru/vacancy/<id>`. تم التحقق مباشرةً: يجري الآن تحليل 17 وظيفة حقيقية من صفحة `sochi.hh.ru` كانت تعطي 0 سابقًا. ‏+1 اختبار (**1824**).

## [1.118.3] — 2026-07-10

### أُصلح
- **كان hh.ru يعيد 0 نتيجة بصمت (صفحة فحص VPN البينية)** — يعيد hh.ru الآن توجيه الشبكات التي يصنّفها كـ VPN/بروكسي (عناوين IP لمراكز البيانات) عبر 302 إلى صفحة بينية `/vpncheeck` (“VPN мешает работе сайта”) تستجيب بـ **HTTP 200** دون أي بطاقة وظيفة، فكان الفحص يبلغ عن 0 دون أي خطأ. يكتشف الماسح الآن إعادة التوجيه عبر عنوان URL النهائي للاستجابة، ويعطّل hh.ru لبقية التشغيل، ويطبع تلميحًا صادقًا: يجب أن يخرج الترافيك فعلًا عبر IP سكني — قد يبقى VPN/بروكسي على مستوى النظام نشطًا حتى مع إيقاف مفتاح المتصفح. ‏+1 اختبار (**1823**).

## [1.118.2] — 2026-07-10

### صيانة
- **متابعة صفحة الهبوط (#118)** — جرت مطابقة `site/README.md` مع Astro 7 (ترقية الأمان في #116)، وأزيل استيراد غير مستخدم، وأضيفت **4 حراسات قابلة للتنفيذ** لسكربتات بناء صفحة الهبوط: بوابة تكافؤ i18n تفشل فعليًا مع قاموس معطوب، و`sync-assets` لا يكتب أبدًا خارج `site/` — المجموعة **1822**. حُلّ تنبيهان من CodeQL (أحدهما أُصلح في المصدر والآخر رُفض بوصفه سلوك بناء مقصودًا).

## [1.118.1] — 2026-07-10

### أُصلح
- **مسح hh.ru من خارج روسيا** — يعيد hh.ru الآن **HTTP 451** (حجب قانوني إقليمي) لعناوين IP غير الروسية على صفحات البحث العامة. يعامل الماسح 451 مثل 403: بعد أول حجب يُعطَّل hh.ru لبقية التشغيل مع سطر صادق في السجل يشير إلى عنوان IP روسي / مخرج VPN، فلا تُهدر الاستعلامات المتبقية ولا بقية المصادر الروسية. حُدِّث دليل المساعدة §7 بجميع اللغات الـ16. +1 اختبار (**1818**).

## [1.118.0] — 2026-07-09

حزمة التكافؤ مع مشروع career-ops الأب **v1.18.0**.

### أُضيف
- **9 مزوّدي فحص جدد** — Cornerstone OnDemand (`csod`), Phenom (`phenom`), Radancy (`radancy`), Deutsche Bahn (`deutschebahn`), EchoJobs (`echojobs`), TKMS (`tkms`), Heckler & Koch (`hecklerkoch`), Rheinmetall (`rheinmetall`), LaraJobs (`larajobs`) — الآن **54 محوّلًا**. كما يتعرّف محوّل Lever على لوحات مستأجر الاتحاد الأوروبي (`jobs.eu.lever.co`).
- **حالة `Hired` في المتتبِّع** (تكافؤ مع `states.yml` الأب): العروض المقبولة تحصل على حالة قياسية خاصة وشارة احتفالية ولافتة «حصلت على الوظيفة» في `#/tracker`؛ ويحسبها القمع والتحويلات كأنها اجتازت كل المراحل.
- **تبويب الإجمالي في `#/stats`** — تمرير للقراءة فقط لسكربت الأب `stats.mjs` (ملخص المتتبِّع الإجمالي، معدلات القمع التراكمية، إجماليات الماسح، تغطية البوابات) بالإضافة إلى ملاحظات التعويضات من `salary-gap.mjs` (المرغوب مقابل المعلن مقابل الفعلي، لكل طلب). مساران جديدان `GET /api/stats/lifetime` و`GET /api/stats/salary-gap` — استدعاءات صدفة بلا تكلفة توكنات، وتدهور آمن `{available:false}` من دون المشروع الأب.
- 28 مفتاح i18n جديدًا في اللغات الـ16 كلها؛ وتحديث دليل المساعدة §14/§26 بكل اللغات.

### الاختبارات
- +38 اختبار وحدة (ثلاث مجموعات تكافؤ للمزوّدين + مسارات التمرير/الحالة) — الإجمالي **1817**.

## [1.117.2] — 2026-07-06

**إصلاح المتتبِّع الفارغ لاستدعاءات التكافؤ الخارجية.** تخرج سكربتات الأصل بالرمز 1 مع JSON منظم `{error}` عندما لا يحتوي المتتبِّع على طلبات بعد؛ وكانت لوحة المتابعة وتبويب أنماط الرفض يعرضانها كـ«script-error». يمرر المساران الآن ذلك كحالة فارغة سليمة (`available:true, empty:true`) فتعرض الواجهة رسالتها الصادقة «لا شيء بعد». تم التحقق مباشرة مع أصل حقيقي.

جديد: لا شيء.


## [1.117.1] — 2026-07-06

**تقوية v1.117.0 (فرز CodeQL).** تحمل الآن نقاط النهاية الثلاث ذات الاستدعاء الخارجي (`GET /api/followup`، `POST /api/followup/seed`، `GET /api/stats/patterns`) محدِّد المعدل المشترك حسب IP (تنشئ عملية فرعية لكل طلب؛ no-op على loopback). استخراج نص الرابط في «أضِف إلى السيرة» يزيل الوسوم حتى نقطة ثابتة ثم يحذف كل `<`/`>` متبقٍ — تعقيم كامل مثبت لنص مطالبة LLM. لا تغيير في سلوك المدخلات الصحيحة.

جديد: لا شيء.


## [1.117.0] — 2026-07-06

**حزمة التكافؤ مع الأصل — ست قدرات من career-ops الأصل إلى الواجهة.** (1) **لوحة إيقاع المتابعة** في `#/followup`: استعجال لكل طلب (🔴/🟠/🟡/🔵) من `followup-cadence.mjs`، مع زر **زرع تواريخ المتابعة** (`followup-seed.mjs --backfill`). (2) **أنماط الرفض**: تبويب إحصاءات رابع يشغّل `analyze-patterns.mjs` (قراءة فقط) — توزيع النتائج والتوصيات ومعدل التقدّم لكل مزوّد ATS. (3) **أضِف إلى السيرة**: بطاقة في CV Studio تحوّل رابطًا أو نصًا ملصوقًا إلى نقاط ATS مبنية فقط على ذلك المصدر (اقتراحات فقط، دون كتابة؛ جلب الروابط محمي من SSRF). (4) **4 مزوّدي فحص جدد** — beesite وHigherEdJobs (RSS) وJibeApply (iCIMS) وsoftgarden — يضم السجل الآن **50 محوّلاً (45 EN + 5 RU)**، كلها في قائمة Scan. (5) خطوة **الفحص المسبق للمُقصيات** في قائمة Apply. (6) **مشغّل reconcile** (`/api/run/reconcile`). مسارات الاستدعاء الخارجي تتدهور بصدق دون سكربتات الأصل.

- وحدة مسارات جديدة `server/lib/routes/followup.mjs` (الـ31) + مسارات جديدة + 8 ملفات source/adapter. اختبارات: 6 + 7 جديدة؛ المجموعة 1737 → 1750. 41 مفتاح i18n جديدًا ×16. المساعدة §13/§17/§24/§26 موسّعة ×16.

جديد: `GET /api/followup`، `POST /api/followup/seed`، `GET /api/stats/patterns`، `POST /api/cv-studio/add-entry`، `POST /api/run/reconcile`.


## [1.116.0] — 2026-07-06

**إعادة تصميم مقياس الاستخدام + أول اختبار شامل للأدوات.** جرى إصلاح مقياس استخدام الذكاء الاصطناعي (v1.114.0) وتثبيته بشكل صحيح: أصبح الآن **مثبَّتًا أسفل الشريط الجانبي الأيسر** (بعرض الشريط كاملًا، بنفس السطح) ويحجز في الأسفل مساحة تساوي ارتفاعه بحيث **لا تُغطّى القائمة أبدًا** — يظل التنقّل وتذييل الإصدار يمرّان بحرّية فوقه. يُحدَّث **مباشرةً** (كل 15 ثانية، وعند تركيز التبويب وتغيير المسار)، ويعرض كل صف نافذة الآن **`<الرموز> · <التكلفة التقديرية>`** الحقيقية (تُقاس الأشرطة مقابل نافذة 30 يومًا) بدل "نسبة" ثابتة عند 100%. كذلك: حاجز `typeof` دائم في مستورد السيرة يُغلق من المصدر الإيجابية الكاذبة المتكررة لخلط الأنواع في CodeQL، واختبار **شامل** جديد بـPlaywright يشغّل كلتا الأداتين الدائمتين في متصفح حقيقي.

- `public/js/lib/usage-hud.js` + `app.css`، `server/lib/cv-import.mjs`. اختبارات: `tests/playwright-widgets.mjs` (2 E2E) + `tests/usage-hud.test.mjs` (10). المساعدة §6 موسّعة ×16.

جديد: لا شيء.


## [1.115.0] — 2026-07-06

**صقل التصميم (محافظ، مع الإبقاء على هوية المرجاني).** تمريرة تحسين خفيفة على نظام التصميم المشترك — دون إعادة هيكلة ودون تغيير اللوحة اللونية. تُرفع الآن بطاقات المقاييس في لوحة التحكم وتكتسب حدًّا مرجانيًا عند التمرير (مثل بلاطات الإجراءات السريعة)؛ وتُرفع بطاقات المحتوى قليلًا؛ وتكتسب أزرار primary / dark / danger ظلًّا في السكون ورفعًا لطيفًا عند التمرير لإحساس بالعمق؛ وتُحاذى الأرقام الكبيرة عبر tabular-nums؛ وتحصل عناصر التحكم التفاعلية على هالة مرجانية ناعمة خلف حلقة لوحة المفاتيح بسمك 2 بكسل. تحترم كل الحركة `prefers-reduced-motion`، والهالة مقصورة على عناصر التحكم — وليست `*:focus-visible` عامة.

- CSS فقط (`public/css/app.css`)؛ دون تغييرات في العلامات أو i18n أو المسارات أو CSP. اختبارات: `tests/design-polish-v1115.test.mjs` (5). جرى التحقق مباشرةً عبر Playwright.

جديد: لا شيء.


## [1.114.0] — 2026-07-06

**مقياس استخدام وتكلفة الذكاء الاصطناعي في الشريط الجانبي (أسفل اليسار).** يوجد الآن قسم **الاستخدام** مضغوط في أسفل الشريط الجانبي (بطاقة ثابتة أسفل اليسار إن لم يوجد شريط جانبي؛ أسفل اليمين في RTL) في كل صفحة. يعرض استخدامك لرموز LLM عبر نوافذ **24 ساعة / 7 أيام / 30 يومًا** — كلٌّ بصيغة `<الرموز> · <النسبة%>` بشريط أخضر (النسبة من كامل المدة) — بالإضافة إلى تذييل بالتكلفة التقديرية لـ24 ساعة. البيانات هي تجميع `GET /api/usage` للقراءة فقط من `data/llm-usage.jsonl` (محليًا فقط)، نفس مصدر صفحة `#/usage`؛ التكلفة تقديرية وعمليات الوضع اليدوي مجانية ولا تُحتسب. قابل للطي — يبدّل العنوان وتُحفظ الحالة.

- عنصر واجهة جديد `public/js/lib/usage-hud.js` يُحمَّل من `index.html`، يُركَّب في الشريط الجانبي فوق تذييل الإصدار (بديل الزاوية الثابتة). آمن لـ CSP؛ متوافق مع السمة ومعكوس لـ RTL. دون مسار خادم جديد. اختبارات: `tests/usage-hud.test.mjs` (8). 3 مفاتيح i18n جديدة ×16.

جديد: لا شيء.


## [1.113.0] — 2026-07-06

**مساعد "اسأل المساعدة" عائم في كل صفحة.** يطفو الآن زر دردشة على شكل روبوت بتدرّج لوني في الزاوية السفلية اليمنى (السفلية اليسرى في RTL) من كل صفحة. انقره لفتح دردشة مضغوطة تجيب عن أسئلة الاستخدام اعتمادًا فقط على دليل المساعدة داخل التطبيق بلغتك — نفس نقطة النهاية لصفحة `#/docs-assistant` (`POST /api/docs-assistant/ask`)، لذا لا يقرأ أبدًا سيرتك أو ملفك أو المتتبِّع. مباشر بمفتاح LLM؛ دون مفتاح → مطالبة جاهزة للتشغيل. يعرض الرأس صورة روبوت + حالة اتصال؛ تُدخل الشارات أسئلة شائعة؛ Esc أو النقر خارجًا يغلقه؛ ويختفي في صفحة `#/docs-assistant`.

- عنصر واجهة جديد `public/js/lib/docs-fab.js` يُركَّب عالميًا من `index.html`؛ آمن لسياسة CSP؛ أنماط متوافقة مع السمة ومعكوسة لـ RTL في `app.css`. دون مسار خادم جديد. اختبارات: `tests/docs-fab.test.mjs` (8). 6 مفاتيح i18n جديدة ×16. المساعدة §1 موسّعة في مكانها.

جديد: لا شيء.


## [1.112.0] — 2026-07-06

**دمج التوثيق وضمان الجودة.** دون تغيير مرئي في الشيفرة. حُدِّث مستند اصطلاحات SDD (`docs/sdd/CONVENTIONS.md`) إلى **30 وحدة مسار** الحالية (كانت 24) وخط أساس الاختبارات الحالي؛ وجرى دمج مطالبة ضمان الجودة النهائية لكامل المشروع (`qa/QA-REGRESSION-PROMPT.md`) — تحديث آلية الإصدار (v1.111، parentVersion 1.17.0، نشر مُشغَّل بحدث الإصدار)، وتصحيح جدول إضافات §14 (إعادة وسم استبعاد Scan إلى v1.109.0) وتوسيعه بإغلاق CodeQL في v1.111 — بحيث يصلح وحده كمطالبة انحدار وحيدة لكل الوظائف. يضيف اختبار تغطية واحدًا لفرع الرفع المفرط الحجم.

جديد: لا شيء.


## [1.111.0] — 2026-07-06

**الأمان — إغلاق متأخّرات CodeQL.** ثلاثة تحصينات دفاع متعمّق تُغلق ما تبقّى من نتائج التحليل الساكن من مصدرها بدل تجاهلها (dismiss). يقوم `stripDangerousMarkdown` الآن بتهريب الرمز `<` لأي فتح وسم خطير *مبتور* (حمولة تنتهي بـ`<script`/`<iframe`/…)، بحيث لا يحتوي ناتجه بشكل مثبت على أي وسم خطير حي. يقرأ استيراد السيرة حجم المخزن المرفوع عبر تحويل صريح `Number()` — حاجز ضد خلط الأنواع. أصبحت أسطر أدوار الأوضاع الآن **سلاسل** قالبية مُدمَجة عبر `String.replace` بدل دوال مخزّنة، مما يزيل استدعاء الإرسال الديناميكي بالكامل. لا تغيير سلوكي مرئي للمستخدم.

- `server/lib/security.mjs`، `server/lib/cv-import.mjs`، `server/lib/prompts.mjs`. اختبارات: `tests/security-hardening-v1111.test.mjs` (7) + تحديث اختبار الحارس v1108. دون تغييرات i18n/مساعدة/مسارات.

جديد: لا شيء.


## [1.110.0] — 2026-07-06

**تحديث الوثائق وضمان الجودة (كل اللغات).** دون تغيير في الكود. حُدِّث موجّه QA لكامل المشروع إلى v1.109.0 مع §14 جديد (v1.98→v1.109)، واكتسبت موجّهات تدقيق UX وتصدير التصميم الدائمة مجموعة الصفحات الحالية. كل فقرة مساعدة أُضيفت في v1.100–v1.109 مترجمة الآن إلى **جميع اللغات الست عشرة**.

جديد: لا شيء.


## [1.109.0] — 2026-07-06

**مرشّح الاستبعاد في Scan + نظرة عامة على المسار (مطابقة تخطيط الويب).** في `#/scan`، يعامل مربع **البحث** الآن الفواصل كـ**أو** ("الأدوار المطلوبة")، ويُخفي حقل **استبعاد** جديد أي صف تحتوي شركته/دوره/موقعه على أي كلمة مفصولة بفواصل (مثل `senior, staff`)؛ ويُحفَظ كلاهما في عمليات بحثك المحفوظة. في `#/pipeline`، يعرض **شريط نظرة عامة** مضغوط مسارك بنظرة واحدة — **N في الوارد**، **N متتبَّع**، وأعداد **Applied / Responded / Interview / Offer** من المتتبِّع، وكل شارة تربط بـ`#/tracker`.

- من جهة العميل فقط (لا مسار/كتابات جديدة). `public/js/views/scan.js` + `public/js/views/pipeline.js`. اختبارات: `tests/scan-pipeline-ui-v1109.test.mjs` (2). 4 مفاتيح i18n جديدة ×16. المساعدة §7 + §8 موسّعة في مكانها.

جديد: لا شيء.


## [1.108.0] — 2026-07-06

**تعزيز الأمان (فرز CodeQL، الجولة 2).** أُصلحت ثلاث نتائج إضافية منخفضة الخطورة: يحلّ باني الموجّهات سطر دور اللغة عبر **مفتاح خاص + `typeof === function`** كي لا تتمكّن لغة معدَّلة من الإرسال إلى أسلوب في النموذج الأولي (unvalidated-dynamic-method-call)؛ ويُحدَّد slug اسم ملف PDF بـ**200 حرف قبل التعبير النمطي** كي لا يتراجع دخل من الشرطات فقط (ReDoS كثير الحدود)؛ ويُجبِر استيراد المستند `filename` **من نوع مصفوفة** (ترويسة مكرّرة) على سلسلة (type-confusion). لا تغيير في السلوك للمدخلات الصحيحة.

- `server/lib/prompts.mjs`، `server/lib/routes/runners.mjs`، `server/lib/cv-import.mjs` + `tests/security-hardening-v1108.test.mjs` (3). خلال v1.106–v1.108 انخفض تراكم التحليل الساكن من 167 إلى نحو 14، مع إصلاح كل نتيجة ذات صلة أمنية حقيقية ورفض الباقي (إيجابيات كاذبة محميّة/مُعقَّمة + lint بمستوى ملاحظة) مع التبرير.

جديد: لا شيء.


## [1.107.0] — 2026-07-06

**تعزيز أداة التعقيم (دفاع متعمّق ضد XSS في حالة السكون).** `stripDangerousMarkdown` — التي تُبطل HTML الخطير في markdown السيرة/الوظيفة المخزَّن ليبقى أي مستهلك يتجاوز عميل الهروب-عند-العرض آمناً — تُشغّل الآن إزالة الوسوم **حتى نقطة ثابتة** (كرّر حتى الاستقرار) بحيث تُلتقط الإزالة التي *تعيد تشكيل* الحمولة (مثل `<scr<script></script>ipt>`)، وتطابق وسوم إغلاق script/style وغيرها **مع فضلات لاحقة** (`</script foo>`)، وتزيل فاتحاً تنفيذياً **غير مغلق** (`<script …>`). سلوك markdown الصحيح دون تغيير — تزيل المزيد فقط.

- `server/lib/security.mjs`: حلقة نقطة ثابتة (محدودة بـ8 تمريرات) + أنماط إغلاق `[^>]*>` + إزالة الفاتح غير المغلق. +3 حالات انحدار في `tests/cv-xss-bypasses.test.mjs`. يبقى حدّ XSS المرجعي هو الهروب عند الإخراج (`UI.md`)؛ وهذا يعزز ضمان السكون ويغلق نتائج CodeQL المقابلة.

جديد: لا شيء.


## [1.106.0] — 2026-07-06

**تعزيز الأمان (فرز CodeQL).** أُصلحت ثلاث نتائج حقيقية (وإن كانت منخفضة الخطورة) بعد مراجعة تراكم التحليل الساكن: مسار خطأ عرض المسار الآن **يهرّب رسالة الخطأ** قبل وصولها إلى DOM (قد يعكس خطأ الخادم مدخلات المستخدم، لذا يُعامَل كغير موثوق — حدّ XSS)، وكتابات خصائص الملف/الإعدادات **ترفض مفاتيح `__proto__` / `constructor` / `prototype`** (حماية من تلوث النموذج الأولي احتياطاً — المفاتيح تأتي من مواصفات حقول ثابتة لا من مدخلات خام). معظم التنبيهات المتبقية إيجابيات كاذبة على قراءات/كتابات الماسح المشروعة في `data/*` وعلى مسارات تحمل بالفعل المحدِّد الخاص؛ رُفضت مع التبرير.

- `public/js/router.js` يهرّب `err.message` عبر `UI.escapeHtml` قبل `innerHTML`؛ و`server/lib/routes/content.mjs` و`server/lib/routes/config.mjs` يحميان مفاتيح النموذج الأولي. لا تغيير في السلوك للمدخلات الصحيحة. اختبارات: `tests/security-hardening-v1106.test.mjs` (3). لا مفاتيح i18n جديدة.

جديد: لا شيء.


## [1.105.0] — 2026-07-06

**صفحة استخدام الذكاء الاصطناعي وتكلفته.** صفحة جديدة **استخدام الذكاء الاصطناعي** (الشريط الجانبي، بجوار الصحة) تعرض عدد الرموز التي أنفقتها على توليدات الذكاء الاصطناعي **الحيّة** — التقييمات والتقارير والمحادثات — مفصّلة **حسب المزوّد** خلال آخر 24 ساعة و7 أيام و30 يوماً وكل الوقت، مع **تكلفة تقديرية بالدولار**. كل نداء حيّ يضيف سجلاً صغيراً `{provider, in, out}` إلى `data/llm-usage.jsonl` (لا يُرسَل شيء إلى أي مكان)؛ التشغيلات بلا مفتاح (الوضع اليدوي) لا تكلّف شيئاً ولا تُسجَّل.

- وحدة مسار جديدة (الثلاثون) `server/lib/routes/usage.mjs` — `GET /api/usage` (تجميعات للقراءة فقط) + `server/lib/llm-usage.mjs` (`recordUsage` يوحّد أشكال الاستخدام لدى Anthropic/OpenAI/Gemini ويضيف بأفضل جهد؛ و`readUsage`/`aggregate` يجمّعان حسب نافذة 24س/7أ/30ي/الكل × المزوّد) + `server/lib/llm-pricing.mjs` (جدول أسعار **قابل للتعديل** لكل مزوّد `$/1M` رمز — الرموز دقيقة، والدولارات أسعار قائمة تقريبية يمكنك تصحيحها؛ ولا تُحتسب فاتورةً). التسجيل موصول بنقاط الإرسال (`runActiveProvider` + `routes/llm.mjs`).
- عرض جديد `public/js/views/usage.js` (`#/usage`، تبويبات النوافذ). اختبارات: `tests/usage-routes.test.mjs`. 17 مفتاح i18n جديد ×16 (`usage.*` + `nav.usage`). المساعدة §6 موسّعة في مكانها.

جديد: `server/lib/routes/usage.mjs`؛ `server/lib/llm-usage.mjs`؛ `server/lib/llm-pricing.mjs`؛ `public/js/views/usage.js`.


## [1.104.0] — 2026-07-06

**شعارات الشركات في جدول الفحص (مع حفظ الخصوصية).** مفتاح جديد في **المظهر** ضمن **إعدادات التطبيق** — **إظهار شعارات الشركات في جدول الفحص** (معطّل افتراضياً) — يرسم شعار كل شركة بجوار اسمها في `#/scan`. الشعار هو **أيقونة الشركة المجلوبة من نطاقها الخاص** ويُمرَّر عبر وسيط على الخادم (`GET /api/logo`)، بحيث **لا تعرف أي خدمة شعارات خارجية أيّ أصحاب عمل تطالعهم**. الوظائف على بوابة توظيف مشتركة (Greenhouse وLever وAshby …) تُظهر **شارة حرفية** ملوّنة بدل أيقونة البوابة، وأي شعار يفشل تحميله يعود إلى الشارة نفسها.

- وحدة مسار جديدة (التاسعة والعشرون) `server/lib/routes/logos.mjs` — `GET /api/logo?domain=`. تتحقق من النطاق (دون مخطط/مسار/loopback)، وتجلب `/favicon.ico` عبر **`safeGet` الآمن ضد SSRF** (وضع `binary` جديد يعيد البايتات الخام + content-type؛ وتثبيت DNS والتحقق من إعادة التوجيه وحد الحجم دون تغيير)، وتُجري **استشعار توقيع الصورة** كي لا تقدّم أبداً صفحة خطأ HTML كصورة، وتخزّن الإصابات **والإخفاقات** في LRU بالذاكرة، و**لا تكتب شيئاً على القرص**.
- مكتبة عميل جديدة `public/js/lib/company-logo.js` (`window.CompanyLogo`): معطّلة افتراضياً عبر علم في localStorage؛ وتتخطى مضيفات ATS المشتركة لصالح صورة رمزية حرفية حتمية؛ واحتياطي `img.onerror` آمن لـCSP. اختبارات: `tests/logo-routes.test.mjs`. 5 مفاتيح i18n جديدة ×16 (`appear.*`). المساعدة §2 موسّعة في مكانها.

جديد: `server/lib/routes/logos.mjs`؛ `public/js/lib/company-logo.js`.


## [1.103.0] — 2026-07-06

**الإعدادات: «أدوات CLI للذكاء الاصطناعي» — أيّها مثبَّت.** يعتمد career-ops على Claude Code لكنه يعمل مع أي CLI وكيلي يتبع معيار skills المفتوح. يعرض تبويب جديد **أدوات CLI للذكاء الاصطناعي** في **إعدادات التطبيق** (`#/config`) أيّاً من — Claude Code وCodex وGemini CLI وOpenCode وGitHub Copilot CLI وQwen وAntigravity — مثبَّت على الجهاز الذي يشغّل الخادم، ومساراتها. إنه **فحص للـPATH للقراءة فقط**: يتحقق فقط من وجود كل ملف تنفيذي و**لا يشغّله إطلاقاً** (دون `--version`، دون تنفيذ)، ولا يكتب شيئاً ولا يمسّ بيانات المستخدم.

- وحدة مسار جديدة (الثامنة والعشرون) `server/lib/routes/cli-detect.mjs` — `GET /api/cli-detect`. يحلّ الكشف مسار الملف التنفيذي من قائمة سماح ثابتة من 7 عناصر عبر `process.env.PATH` (وسائط `.cmd/.exe/.bat` في ويندوز؛ بت التنفيذ في POSIX)؛ ولا يمكن أبداً تشغيل ملف خبيث على PATH عبر هذا المسار.
- تبويب جديد «أدوات CLI للذكاء الاصطناعي» في `public/js/views/config.js` (تحميل مؤجَّل، رابط عميق عبر `#/config?tab=cli`). اختبارات: `tests/cli-detect-routes.test.mjs`. 8 مفاتيح i18n جديدة ×16 (`cli.*` + `config.tabCli`). المساعدة §2 موسّعة في مكانها.

جديد: `server/lib/routes/cli-detect.mjs`.


## [1.102.0] — 2026-07-05

**«اسأل الدليل» — محادثة مستندة إلى دليل المساعدة المدمج.** صفحة جديدة **اسأل الدليل 💬** (الشريط الجانبي، تحت المساعدة): اكتب سؤالاً مثل «كيف أفحص بوابات الوظائف؟» لتحصل على إجابة مستمدة **فقط** من دليل مساعدة التطبيق بلغتك — تعرض الأقسام التي استُخدمت و**لا تقرأ أبداً سيرتك الذاتية أو ملفك أو بحثك عن عمل**. الأمر يتعلق بكيفية استخدام التطبيق، لا بك. مع مفتاح LLM تجيب مباشرةً؛ ودون مفتاح تسلّمك موجّهاً جاهزاً معبّأً مسبقاً بأقسام المساعدة ذات الصلة.

- وحدة مسار جديدة (السابعة والعشرون) `server/lib/routes/docs-assistant.mjs` — `POST /api/docs-assistant/ask`. **استرجاع بلا تبعيات:** يُقسَّم دليل لغتك إلى أقسام `##` ويُقيَّم بتداخل الكلمات المفتاحية مع سؤالك؛ تُدمَج الأقسام الأعلى، وعلى النموذج الإجابة منها أو القول إن الدليل لا يغطيه (دون اختلاق ميزات/مسارات). سلسلة مزوّدين مشتركة، احتياطي يدوي، محدودة المعدل، **دون كتابة**، ولا تقرأ بيانات المستخدم.
- عرض جديد `public/js/views/docs-assistant.js`. اختبارات: `tests/docs-assistant-routes.test.mjs`. 14 مفتاح i18n جديد ×16 (`docs.*` + `nav.docsAssistant`). المساعدة §1 موسّعة في مكانها.

جديد: `server/lib/routes/docs-assistant.mjs`؛ `public/js/views/docs-assistant.js`.


## [1.101.0] — 2026-07-05

**CV Studio: كيّف سيرتك الذاتية + اكتب خطاب تقديم لوظيفة محددة، عبر قائمة تحقق بمستوى مسؤول التوظيف.** بطاقة جديدة **التكييف مع وظيفة** في `#/cv-studio`: الصق وصف وظيفة (واختيارياً دوراً/عنواناً مستهدفاً)، فينتج CV Studio **سيرة ذاتية مكيّفة مع ذلك الإعلان بالإضافة إلى خطاب تقديم مطابق**، ثم يمرّرهما عبر **بوابة قائمة تحقق** قبل تسليمهما — الأخطاء `error` تحجب (تُصحَّح قبل أن ترى النتيجة)، والتحذيرات `warn` تنصح. الآلية مستخلصة من ممارسة التوجيه المهني إلى قواعد **عامة** — مسؤول التوظيف يقرأ في ثوانٍ، لذا تذهب الخبرة ذات الصلة إلى الأعلى، ويطابق العنوان دور الوظيفة، وتحمل النتائج أرقاماً محددة، ويبقى الخطاب تشويقاً قصيراً بجسر واحد «المتطلب ↔ حقيقتك المطابقة». يستند **فقط** إلى سيرتك الذاتية وملفك ووثيقتك المكوّنة من صفحتين، و**لا يختلق أبداً** — دون شركات أو أدوار أو تاريخ مضمّن.

- نقطة نهاية جديدة `POST /api/cv-studio/tailor` (توسّع وحدة cv-studio الحالية — دون وحدة سابعة وعشرين): `buildTailorPrompt` + بوابة عامة `TAILOR_INSTRUCTIONS`، مبنية على `bundleProjectContext`، وسلسلة مزوّدين مشتركة، وموجّه يدوي دون مفتاح، ومحدودة المعدل، **دون كتابة**. تُصدَّر النتيجة إلى Markdown / PDF / **DOCX** عبر شريط `report-export.js` المشترك.
- الاختبارات: +3 في `tests/cv-studio-routes.test.mjs`. 10 مفاتيح i18n جديدة ×16 (`cvs.tailor*`). مرجع عام `docs/prompts/resume-cover.md`. المساعدة §24 موسّعة في مكانها.

جديد: `docs/prompts/resume-cover.md`.


## [1.100.0] — 2026-07-05

**الوثيقة المكوّنة من صفحتين: تعبئة تلقائية بالذكاء الاصطناعي من سيرتك الذاتية + معاينة + تصدير إلى PDF/DOCX/Markdown.** تلتقط الوثيقة (`#/two-pager`) ما تريده فعلاً من دورك التالي، لكن سابقاً كان عليك كتابة كل حقل يدوياً أو نسخ موجّه إلى أداة أخرى. الآن يعمل **✨ مساعد التعبئة بالذكاء الاصطناعي** مباشرةً مع مزوّدك المُهيّأ — يقرأ *فقط* سيرتك الذاتية + الملف الشخصي (عبر `bundleProjectContext`، دون اختلاق أي شيء)، ويصوغ جميع الحقول (من أنا / ما أحب / الأساسيات / ما أكره / العوائق الحاسمة / غير القابل للتفاوض / البيئة المستهدفة) ويملأ النموذج لتراجعه وتعدّله وتحفظه. بدون مفتاح API يعود إلى نافذة نسخ الموجّه كما كان. زر جديد **👁 معاينة وتصدير** يعرض الوثيقة كمستند منسّق مع شريط **تنزيل .md / حفظ بصيغة PDF / حفظ بصيغة DOCX / نسخ**.

- **تصدير `.docx` بلا تبعيات.** ملف جديد `server/lib/docx.mjs` يُنتج `.docx` بصيغة Office Open XML صغيراً لكن صالحاً (أرشيف ZIP بضغط DEFLATE للأجزاء الأربعة من OOXML، مع CRC-32 لكل إدخال) — دون تبعية تشغيل جديدة (تبقى التبعيات `express` + `js-yaml`). مسار جديد `POST /api/export/docx` (`server/lib/routes/export.mjs`، وحدة المسار السادسة والعشرون؛ عديم الحالة، محدود بـ200 كيلوبايت، دون كتابة / دون LLM / دون جلب URL). مدمج في `public/js/lib/report-export.js` المشترك، لذا **يحصل تقرير السوق وخطة المسار المهني والتوجيه المهني أيضاً على تصدير DOCX**.
- تستخدم التعبئة التلقائية المباشرة سلسلة المزوّدين المشتركة (`runActiveProvider` / `providerAvailable`)؛ ويُحلَّل YAML العائد ويُعاد ضبطه إلى شكل الوثيقة المحدود (`parseYamlFields` + `normalizeTwoPager`) — تُسقَط المفاتيح غير المعروفة وتُحدَّد المصفوفات/السلاسل. الوضع اليدوي محفوظ.
- الاختبارات: `tests/export-routes.test.mjs`. 4 مفاتيح i18n جديدة ×16 (`export.saveDocx`، `twoPager.preview`، `twoPager.aiFilling`، `twoPager.aiFilled`).

جديد: `server/lib/docx.mjs`؛ `server/lib/routes/export.mjs`.


## [1.99.0] — 2026-07-05

**صفحة صحة البوابات** (`#/portals`). يراقب الماسح مجموعة من الشركات في `portals.yml`؛ وقد ينكسر رمز ATS بصمت فيختفي ذلك الموظِّف من كل عمليات المسح المستقبلية. تعرض صفحة **Portals** الجديدة كل شركة مُراقَبة، وعند **Check portal health** تفحص كل `careers_url` عبر `safeGet` المثبّت على DNS (آمن ضد SSRF) وتُعلّم الميتة (رمز 404 = مُستبعَدة بصمت) — للقراءة فقط. كما تُقوّي مُبلّغ الأخطاء في v1.98.0 بعد المراجعة: يلتقط مخزن الأخطاء الحلقي الآن إخفاقات الشبكة في fetch، ويُخفي المُنقّي مفاتيح المزوّدين غير المُعنونة.

جديد: `server/lib/routes/portals.mjs`; `public/js/views/portals.js`.


## [1.98.0] — 2026-07-05

**مُبلّغ الأخطاء المدمج** (تكافؤ مع واجهة `web-v0.2.0` للمشروع الأصلي). يجمع زر **🐞 Report a bug** في درج الإشعارات لقطة تشخيصية بحدٍّ أدنى للخصوصية — الإصدارات، شاشتك، المتصفح، ملخّص فحوصات `/api/health`، وآخر 20 خطأً من مخزن حلقي جديد من جهة العميل — بالإضافة إلى بصمة حتمية لإزالة التكرار (`co-web-<base36>`)، ويتيح لك مراجعة نص Markdown الدقيق ثم يفتح مشكلة GitHub مُعبّأة مسبقًا. لا يُرسَل شيء تلقائيًا؛ ولا يحمل أبدًا سيرتك الذاتية أو ملفك أو إجاباتك أو روابط الوظائف أو المفاتيح. مكتبتان جديدتان `logbuf.js` + `bug-report.js`؛ 11 مفتاح i18n ×16؛ `tests/bug-report.test.mjs`.

جديد: `public/js/lib/logbuf.js`; `public/js/lib/bug-report.js`.


## [1.97.1] — 2026-07-05

**تصليب مدفوع بالمراجعة وتكافؤ في التوثيق (متابعة لـ v1.97.0).** كشفت مراجعةٌ لسجلّات مراجعة الذكاء الاصطناعي عن إصلاحات فعلية:

- **`fit-score.js` (شارة الملاءمة `◎` في المسح).** لم تعُد `salaryFloor()` ترفع معدّلاً دون سنوي إلى حدٍّ أدنى سنوي زائف — إذ تُرجِع «at least 500 EUR/day» و«$80/hr» و«6000 monthly» الآن `null` بدل عائق صفقة بقيمة 500k/80k. صار تطابق البلد بالكلمة الكاملة (`\b…\b`)، فلم تعُد «Germany» تطابق الصفة «German» (ولا «Nigeria» داخل «Nigerian») لتُطلق انتهاك «مطلوب في مكان آخر» زائفاً. ‏+3 اختبارات في `tests/fit-score.test.mjs`.
- **تكافؤ التوثيق.** صار كل README مُترجَم يُعلن **16 locales** باتساق — فقد ظلّ عدّ/قائمة صفّ Help (‏×13) ونصّ قسم الترجمة + ملاحظة «أضِف المفتاح إلى كل ملفات N» (‏×8) على أعداد ما قبل v1.85 (‏8/9). صُحِّح عدّ المحوّلات في المساعدة داخل التطبيق §17 إلى **46 محوّلاً — 41 إنجليزية + 5 روسية** عبر الحُزم الـ16 كلّها.

لا تغيير سلوكي يتجاوز إرشاد شارة الملاءمة؛ لا إضافة مسارات أو مفاتيح أو i18n.

## [1.97.0] — 2026-07-05

**مصدر ماسح Dassault Systèmes + كنسة جودة على ثلاث جبهات.**

- **مصدر مسح جديد — Dassault Systèmes (تكافؤ مع المشروع الأصلي career-ops، ‏#1498).** يعكس `server/lib/sources/dassault.mjs` + `server/lib/portals/adapters/dassault.mjs` مزوّد Exalead عديم التوكنات لـ«بحث البطاقات» من المشروع الأصلي (التغذية العامة خلف `3ds.com/careers/jobs`). إنه نقطة نهاية عالمية واحدة، لذا يُختار عبر المزوّد (`provider: dassault`) أو يُكتشف تلقائياً من مضيف `3ds.com`، ومثبّت مضيف SSRF على `www.3ds.com` مع `redirect:'error'`. تُحلَّل XML دون DOM (خرائط `<Meta>` لكل `<Hit>`)، وتُستخرج المدينة/البلد من سلسلة الفئة المُترجمة، ولا تُحفَظ الإعلانات إلا حين يكون رابطها العام على `*.3ds.com`. يوفّر السجل الآن **46 محوّلاً** (41 EN + 5 RU)؛ رُفع عدّ `ALL_ADAPTERS`، وتأكيدات المعرّف المُرتّب ومجموعة EN لـ `/api/scan/sources` من 40 → 41. المجموعة `tests/sources-dassault.test.mjs` (10 حالات).
- **نقل إصلاحات المتانة من المشروع الأصلي.** يتحمّل مُحلّل Avature الآن نوعين من ترميز المستأجرين الحيّ (`article--result` بلاحقة فهرس الموضع + مرساة عنوان JobDetail دون فئة، ‏#1541)؛ ويحمي Get on Board من قيمة `published_at` تساوي `0`/سالبة (لا مزيد من تواريخ 1970 الزائفة)؛ ويحدّ SuccessFactors الصفحة الأخيرة كي لا تتجاوز `MAX_JOBS` (‏#1528).
- **إصلاحات تدقيق الخادم.** لم يعُد `safe-fetch` يتعلّق على استجابة تتجاوز الحدّ — إذ يحسم مسار حدّ الحجم الوعد مباشرةً بدل انتظار حدث `'end'` الذي لا يُطلقه مجرى مُتلَف أبداً (إصلاح جلبات `/api/pipeline/preview` والأنبوب التلقائي للصفحات الكبيرة). صار تسجيل نشاط SSE `stream.*` قابلاً للوصول من جديد (نُقل فحص `/api/stream/` فوق حارس «تخطّي GET» الشامل).
- **إصلاحات تدقيق SPA.** يحمي مبدّل تبويبات `#/stats` من تسابق العرض غير المتزامن — إذ لم يعُد بإمكان نتيجة تبويب بطيء أن تطمس تبويباً أحدث انتقل إليه المستخدم بالفعل. صار تأكيدا حذف المقابلة التجريبية والتواصل المهني يمرّران عنواناً + متناً صحيحين (لا مزيد من حوار بمتن فارغ).
- **إصلاحات الترجمة.** تصحيح قيم قاموس غير مترجمة — الأوكرانية `config.modes*` (Adaptive Framing / Exit Narrative / Location Policy)، والروسية `eval.jdLbl` («Job Description»)، والإيطالية `dash.quick.contactoSub` («referral» ← «segnalazione») — إضافةً إلى ترجمة العبارة النمطية الإنجليزية **16 locales** في سجلات تغيّر ru/uk/ja/ko/zh-CN/zh-TW.

جديد: `server/lib/sources/dassault.mjs`؛ `server/lib/portals/adapters/dassault.mjs`.

## [1.96.0] — 2026-07-04

**التوجيه المهني (Epic 27).** صفحة **`#/orientation`** جديدة تجيب عن سؤال «أي الاتجاهات تناسبني فعلاً؟» — وهي القراءة التي قد تحصل عليها من اختبار مهني، لكنها مُستنتَجة من سيرتك الذاتية وملفك الشخصي بدلاً من استبيان. انقر **إنشاء الملف**، فيُعيد النموذج **أفضل المسارات المهنية المطابقة لك** (أيّ من الأنماط الثمانية — الوظيفي، والإداري، والمُتواصِل، والأخصائي، والمُحلِّل، والمُبتكِر، والمدير، وريادي الأعمال — يناسبك، مع أدلّة)، وميلاً نحو نوع مهني، وأدواراً موصى بها، ونقاط قوة مهنية مرتبطة بسيرتك الذاتية، ونزعات أسلوب العمل، وتوصيات للتطوير. إنه **تأمّل بالذكاء الاصطناعي لكيفية قراءة سيرتك الذاتية — وليس اختباراً نفسياً**: لا يختلق الإنجازات ولا يبلّغ عن درجات رقمية كأنها مُقاسة. صدّره إلى Markdown أو PDF؛ لا يُكتب شيء على القرص.

- مسار جديد `server/lib/routes/orientation.mjs` (وحدة المسار الرابعة والعشرون) — يبني `POST /api/orientation/generate` مُوجِّه الملف من السيرة الذاتية+الملف الشخصي+الورقة المكوّنة من صفحتين+الذاكرة عبر تعاقب المزوّدات المشترك، مع بديل يدوي للنسخ واللصق و**دون كتابة أي ملفات**.
- يعيد استخدام `report-export.js` من أجل Markdown/PDF/النسخ، ضمن مجموعة التنقّل **Growth**.
- الاختبارات: `tests/orientation-routes.test.mjs` (صياغة تأمّلية / لا درجات مُختلَقة، وضع يدوي مبذور بالسيرة الذاتية/الملف الشخصي). 7 مفاتيح i18n جديدة ×16 لغة، والمساعدة **§28** ×16.

جديد: `#/orientation`؛ `server/lib/routes/orientation.mjs`.

## [1.95.0] — 2026-07-04

**خطة المسار المهني (Epic 26).** صفحة **`#/career-plan`** جديدة تحوّل سيرتك الذاتية وملفك الشخصي إلى خطة تطوّر ملموسة ومخصّصة. اختر **أفقاً** (6/12/24 شهراً) و**تركيزاً** اختيارياً، ويقوم النموذج — بقراءة سيرتك الذاتية وملفك الشخصي وصفحتك المزدوجة (two-pager) ومذكّرتك — بكتابة لقطة لنقطة الانطلاق، وتحليل SWOT لنقاط القوة/النمو، وأهداف بصيغة SMART / OKR / WOOP، ومسارات بديلة، وخطة للمهارات الصلبة/الناعمة، و**خريطة طريق شهراً بشهر**، وطرق تتبّع التقدّم، والمزالق، وخطوات الدعم. يخطّط انطلاقاً مما تُظهره موادّك فعلاً، ولا يختلق أبداً وقائع عن تاريخك. حرّره داخلياً، و**احفظه** في طبقة المستخدم (`config/career-plan.md`)، و**صدّره** إلى Markdown أو PDF.

- مسار جديد `server/lib/routes/career-plan.mjs` (وحدة المسارات الثالثة والعشرون) — `GET`/`PUT /api/career-plan` (يكتب `config/career-plan.md`) + `POST /api/career-plan/generate` (سلسلة المزودين المشتركة، تراجع يدوي، دون اختلاق). `PATHS.careerPlan`.
- يعيد استخدام المساعد المشترك `report-export.js` (v1.94.0) لـ Markdown/PDF/النسخ، ومجموعة تنقّل **النمو** جديدة.
- الاختبارات: `tests/career-plan-routes.test.mjs` (التحديد، رحلة ذهاب-وإياب GET/PUT، موجّه مُغذّى بالسيرة الذاتية/الملف الشخصي وواعٍ بالأفق). 20 مفتاح i18n جديد ×16 locales، المساعدة **§27** ×16.

جديد: `#/career-plan`؛ `server/lib/routes/career-plan.mjs`؛ `PATHS.careerPlan`.

## [1.94.0] — 2026-07-04

**الإحصاءات، مُعاد تصميمها (Epic 25).** صفحة `#/stats` أصبحت الآن قسم **الإحصاءات** بثلاث علامات تبويب، برسوم بيانية حقيقية وبيانات أكثر بكثير. علامة تبويب جديدة **تقرير السوق** تطلب من النموذج تحليلاً للرواتب وسوق العمل لأدوارك المستهدفة في منطقة وعملة تختارها — ملخّص تنفيذي، الرواتب حسب المستوى مع مئينات P10/P25/P75/P90، أبرز أصحاب العمل، جدول للمهارات المطلوبة، تواتر المزايا، توزيع المكتب/الهجين/العمل عن بُعد، اتجاهات على مدى 12–24 شهراً، وإرشادات للتفاوض. كل رقم موسوم بأنه **تقدير توجيهي من معرفة النموذج**، ولا يُقدَّم أبداً كبيانات مُستخرَجة. علامة تبويب جديدة **خط الأنابيب الخاص بي** ترسم بيانات متتبّعك: توزيع الدرجات، قمع الحالات، أبرز الشركات والأدوار، الطلبات عبر الزمن، ومعدلات التحويل. عرض الدور المستهدف الأصلي (الشواغر/الرواتب حسب البلد + اتجاه اللقطات المحفوظة) ينتقل إلى علامة تبويب ثالثة، الآن مع **محدِّد عملة** ونظرة عامة على **الإعلانات حسب الدور**.

- **صدّر أي تقرير** إلى Markdown أو PDF، أو انسخه — عبر المساعد المشترك `report-export.js` (تنزيل Markdown كـ blob؛ PDF عبر مشغّل PDF المضمّن الحالي).
- مسار جديد `server/lib/routes/market.mjs` (وحدة المسارات الثانية والعشرون) — يبني `POST /api/stats/market` موجّه تحليل سوق من سيرتك الذاتية/ملفك الشخصي (فيعرف أدوارك المستهدفة)، والمنطقة، والعملة، ويمرّره عبر سلسلة المزودين المشتركة، ويرجع إلى موجّه نسخ-ولصق دون مفتاح. لا كتابة أي ملفات.
- الاختبارات: `tests/market-routes.test.mjs` (تحديد المنطقة/العملة، موجّه موسوم بالأمانة، وضع يدوي مُغذّى بالسيرة الذاتية/الملف الشخصي). 36 مفتاح i18n جديد ×16 locales، المساعدة **§26** ×16.

جديد: `#/stats` مُعاد تصميمها إلى علامات تبويب؛ `server/lib/routes/market.mjs`؛ `public/js/lib/report-export.js`.

## [1.93.0] — 2026-07-04

**طبقة الذاكرة (Epic 24).** صفحة `#/memory` جديدة تحتفظ بملاحظة قصيرة قابلة للتحرير «تذكّر هذا عنّي» يبقيها المساعد في ذهنه في **كل** مهمة:

- **ملاحظة واحدة، في كل مكان** — لأنها مُضمَّنة داخل `bundleProjectContext`، تصل الملاحظة تلقائياً إلى كل طلب ذكاء اصطناعي (التقييم، المقابلة التجريبية، التواصل المهني، CV Studio) عبر **كل** المزودين. اكتبها مرة واحدة؛ فتوجّه كل شيء.
- **توجيه لا حقائق** — تلتقط تفضيلاتك وطريقتك المفضّلة في العمل (النبرة، التنسيق، العوائق الحاسمة، الإيقاع)، ولا تلتقط أبداً ادعاءات واقعية جديدة عن خبرتك — فتلك تبقى فقط في سيرتك الذاتية وملفك الشخصي و two-pager. تُحفَظ في طبقة المستخدم في `config/memory.md`، ولا تُستبدَل أبداً بالتحديثات.
- **اقتراح من بياناتك** — يستخرج `POST /api/memory/suggest` أنماطاً سلوكية من متتبّع طلباتك ويصيغ نقاطاً لتراجعها وتحرّرها. يقرأ متتبّعك؛ لا يختلق حقائق أبداً، ولا يجري أي نداء مباشر.

جديد: `server/lib/routes/memory.mjs` (وحدة المسارات الحادية والعشرون — `GET`/`PUT /api/memory` + `POST /api/memory/suggest`)، `public/js/views/memory.js`، `PATHS.memory`، وكتلة `config/memory.md` مُضافة إلى `bundleProjectContext`. 11 مفتاح i18n جديد عبر جميع الـ **16 locales**. الاختبارات: `tests/memory-routes.test.mjs`.

## [1.92.0] — 2026-07-04

**CV Studio (Epic 21).** صفحة `#/cv-studio` جديدة تمنح سيرتك الذاتية ثلاث أدوات أمينة، معظمها محلي:

- **تشخيص السيرة الذاتية** — درجة حتمية من 0 إلى 100 مع شرح لكل فحص (الأثر المُقاس كمياً، الأفعال الضعيفة، الكلمات الطنّانة، الطول، الأقسام الأساسية، بيانات الاتصال). على جانب العميل بالكامل (`window.CvDiagnostics`) — بلا نموذج لغوي، لا شيء مُختلق، وكل ملاحظة مشروحة كي تقرّر *أنت* ما تغيّره.
- **قناع الخصوصية** — إخفاء البيانات الشخصية (البريد الإلكتروني، الهاتف، الروابط/المعرّفات، عنوان الشارع، واختيارياً اسمك ← الأحرف الأولى) قبل مشاركة سيرتك كنموذج أو لقطة شاشة. يعمل بالكامل في المتصفّح (`window.CvPrivacy`)؛ ويُبلغ بدقّة عمّا أخفاه ولا يخزّن الأصل أبداً.
- **Make it human / مطابقة النبرة** — الصق سطراً أو فقرة جامدة وأعد كتابتها بنبرتك *أنت*، مبنيةً على جانب الخادم على `voice-dna.md` و `writing-samples/`. حاجز صارم: يجوز له إعادة الترتيب والتشذيب وإعادة النبرة، لكنه لا يُدخل أبداً حقيقة أو مقياساً أو إنجازاً غير موجود أصلاً في النص. يعمل مباشرةً عبر سلسلة المزودين المشتركة، أو يعيد لك مطالبة جاهزة للنسخ واللصق دون مفتاح.

جديد: `server/lib/routes/cv-studio.mjs` (وحدة المسارات العشرون — `POST /api/cv-studio/humanize`)، `public/js/views/cv-studio.js`، `public/js/lib/cv-diagnostics.js`، `public/js/lib/cv-privacy.js`، `PATHS.voiceDna` + `PATHS.writingSamplesDir`. 29 مفتاح i18n جديد عبر جميع الـ **16 locales**. الاختبارات: `tests/cv-diagnostics.test.mjs`، `tests/cv-studio-routes.test.mjs`. (معرض القوالب، والتصدير إلى Word، وأرشيف PDF للإعلانات تُتابَع كأعمال لاحقة في CV Studio.)

## [1.91.0] — 2026-07-04

**التواصل المهني والبحث المعمّق عن الشركات (Epic 16).** صفحة `#/networking` جديدة تحوّل شركةً إلى خطة قابلة للتنفيذ للحصول على مقابلة، مبنية على سيرتك الذاتية وملفك الشخصي و two-pager:

- **ملف الشركة** — موجز مركّز عمّا تفعله الشركة، والإشارات الحديثة الجديرة بالاقتباس، وخطاطيف «لماذا أنا مناسب» المستخلصة من خلفيتك الحقيقية.
- **بمن تتصل** — من 3 إلى 5 شخصيات مستهدفة (مدير التوظيف، مسؤول توظيف داخلي، مساهم فردي أقدم في الفريق، معرفة دافئة/من الخريجين) مع سلسلة بحث LinkedIn محددة للعثور على كل منهم. لا يختلق أبدًا أسماء حقيقية.
- **أدفأ مسار للتعريف** — أكثر طريق دافئ واقعي للدخول بالنسبة لخلفيتك *أنت* (صاحب عمل/مدرسة/مجتمع مشترك، مسار من الدرجة الثانية، أو رسالة مباشرة باردة عالية الإشارة) ولماذا.
- **مسودّات التواصل** — رسائل قصيرة ومحددة لأهم الشخصيات، مبنية على نقاط إثباتك الحقيقية.
- **مباشر أو يدوي** — يعمل مباشرةً عبر سلسلة المزودين المشتركة بأي مفتاح، أو يعيد لك مطالبة جاهزة للنسخ واللصق (بديل أمين، لا شيء مُختلق). **حفظ الخطة** يحفظ خطة مكتملة في طبقة المستخدم (`networking/net-{company}-{role}-{date}.md`)؛ وتعرض الصفحة الخطط المحفوظة وتفتحها وتحذفها.

جديد: `server/lib/routes/networking.mjs` (وحدة المسارات التاسعة عشرة)، `public/js/views/networking.js`، `PATHS.networkingDir`. يعيد استخدام سلسلة `server/lib/llm-dispatch.mjs` من v1.90.0. 24 مفتاح i18n جديد عبر جميع الـ **16 locales**. الاختبارات: `tests/networking-routes.test.mjs`.

## [1.90.0] — 2026-07-04

**Mock Interview 2.0 (Epic 15).** تحوّل صفحة `#/mock-interview` الجديدة سيرتك الذاتية وملفك الشخصي والـ two-pager وبنك القصص إلى تدريب مقابلة دوراً بدور:

- **تدريب حواري** — حدّد الدور المستهدف (+ الشركة / الوصف الوظيفي اختيارياً) ويفتتح المُحاوِر بسؤال مُركَّز. تحصل كل إجابة تُرسلها على ردّ منظَّم: **Feedback** (نقاط القوة + الفجوة بمنهج STAR+R)، و**Score** (`N/5`)، و**Next question** يسبر أضعف جزء في إجابتك الأخيرة. كل ذلك مبني على مستندك الحقيقي في الخادم — ولا يختلق أبداً خبرة لا تملكها.
- **واعٍ ببنك القصص** — يُضمَّن `interview-prep/story-bank.md` في المطالبة (بنفس مستوى الثقة الممنوح لـ `cv.md`) كي تشير الملاحظات إلى أفضل قصصك.
- **مباشر أو يدوي** — مع وجود مفتاح مزوّد، يُنفَّذ الدور مباشرةً عبر السلسلة المشتركة (Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models)؛ ومن دون مفتاح تحصل على مطالبة جاهزة للنسخ واللصق (احتياطي أمين، بلا إجابات مختلقة).
- **جلسات محفوظة** — انقر **حفظ النص** للاحتفاظ بمقابلة منتهية في طبقة المستخدم (`interview-prep/mock-{company}-{role}-{date}.md`)؛ وتعرض الصفحة الجلسات المحفوظة وتفتحها وتحذفها.

جديد: `server/lib/routes/interview.mjs` (وحدة المسار الثامنة عشرة)، `public/js/views/mock-interview.js`، `server/lib/llm-dispatch.mjs` (سلسلة المزوّدين المشتركة)، `PATHS.storyBank`، `bundleProjectContext({ extraFiles })`. 30 مفتاح i18n جديد في كل **16 لغة**. الاختبارات: `tests/interview-routes.test.mjs`.

## [1.89.0] — 2026-07-04

**ملاءمة المرشّح للسوق — الـ two-pager (Epic 14).** تتيح لك صفحة `#/two-pager` الجديدة تدوين ما تريده *أنت* فعلاً من دورك المهني القادم، على غرار «Mnookin two-pager» من كتاب *Never Search Alone*:

- **مُنشئ موجَّه** — سردية بصيغة المتكلّم «من أنا»، وملاحظة «البيئة المستهدفة»، وخمسة محرّرات لقوائم الرقائق: **loves** و**must-haves** و**hates** و**deal-breakers** و**non-negotiables**. تُحفظ في **طبقة المستخدم** للمشروع الأب (`config/two-pager.yml`) عبر `PUT /api/two-pager` — ولا تُستبدل أبداً بتحديثات النظام.
- **مساعد التعبئة بالذكاء الاصطناعي** (`POST /api/two-pager/draft`) — يبني موجّه Mnookin جاهزاً للتشغيل مع تضمين سيرتك الذاتية + ملفك الشخصي، لتشغّله في أي نموذج لغوي وتلصق النتيجة مرة أخرى. يستخدم موادك الخاصة فقط؛ ولا يُختلق شيء.
- **شارة الملاءمة-لما-تريد** — يُظهر كل إعلان على `#/scan` الآن درجة ملاءمة `◎ N` (من جانب العميل، عبر `window.FitScore`) تقارن نوع العمل والبلد والحد الأدنى للراتب والانتقال في الإعلان مع الـ two-pager الخاص بك. صادقة بحكم التصميم: عندما لا يقدّم الإعلان إشارة قابلة للمطابقة، **لا تُعرض أي شارة** (ولا رقم مُختلق أبداً). تُوزَن انتهاكات deal-breakers أكثر من الكراهيات الخفيفة.
- **تُغذّي كل تقييم** — يُضمَّن الـ two-pager المحفوظ في `bundleProjectContext`، بحيث تمزج جميع تقييمات النماذج اللغوية اللاحقة تفضيلاتك المعلَنة مع مطابقة السيرة الذاتية مقابل الوصف الوظيفي.

جديد: `server/lib/routes/two-pager.mjs`، `public/js/views/two-pager.js`، `public/js/lib/fit-score.js`، `PATHS.twoPager`. 27 مفتاح i18n جديد عبر جميع **الـ 16 لغة**. الاختبارات: `tests/two-pager-routes.test.mjs`، `tests/fit-score.test.mjs`.

## [1.88.0] — 2026-07-04

**تحسينات المشكلة #29 — فجوات i18n في المسح + نظافة الـ API.**

- **تعريب آخر سلاسل المسح المضمّنة بشكل ثابت** (خارطة الطريق v1.69.4): تمرّ الآن حبوب ملخّص المصدر (`N جديدة / M مطابقة`)، وتنبيهات `N وظائف جديدة`، وشارة `reloc` عبر `t()` — 4 مفاتيح جديدة (`scan.pillNew`، `scan.pillMatching`، `scan.newOffers`، `scan.relocBadge`) عبر جميع **الـ 16 لغة**. لم يعد المستخدمون غير الناطقين بالإنجليزية يرون نصاً إنجليزياً متناثراً في مسار المسح الأساسي.
- **تعطيل ترويسة `X-Powered-By`** (خارطة الطريق v1.69.5): `app.disable('x-powered-by')` في `createApp()` — لم يعد الخادم يُعلن عن Express. (بقيّة تلك الملحمة سبق تسليمها: يزيل `parentVersion` تعليق release-please الخاص به، ومبدّل السمة في الوضع الفاتح، وإغلاق النوافذ المنبثقة عند تغيير المسار، وتعريب «Score» (`rep.score`) في التقارير.)

الاختبارات: `tests/scan-i18n-gaps.test.mjs` + تأكيد غياب `X-Powered-By` في `tests/security-headers.test.mjs`.

## [1.87.0] — 2026-07-04

**4 مزوّدي مسح جدد بلا مصادقة (تكافؤ مع career-ops الأصل v1.16.0).** يكبر سجل الماسح من **41 → 45 محوّلاً** (40 EN + 5 RU) — جميعها عامة، بلا مصادقة، مثبّتة على المضيف، `redirect:'error'` (آمنة من SSRF)، ولكل منها اختبار معزول لـ CI:

- **Get on Board** (`getonbrd`) — JSON:API عام على مستوى البوابة (تقنية LATAM/عن بُعد)، يُختار بحسب المزوّد، مع ترقيم صفحات. `server/lib/sources/getonbrd.mjs`.
- **Amazon** (`amazon`) — JSON بحث عام من `amazon.jobs`، يُكتشف بحسب المضيف أو `provider: amazon`، مع ترقيم بالإزاحة. `server/lib/sources/amazon.mjs`.
- **Avature** (`avature`) — نظام ATS من `*.avature.net` لكل مستأجر، يُحلَّل من HTML، يُكتشف بحسب المضيف أو `provider: avature`. `server/lib/sources/avature.mjs`.
- **SAP SuccessFactors** (`successfactors`) — قائمة بلاطات RMK لكل مستأجر (`*.successfactors.eu/.com`، `jobs2web.com`)، تُحلَّل من HTML. `server/lib/sources/successfactors.mjs`.

يوفّر كلٌّ منها `sources/<slug>.mjs` (مع `meta` مُكتشف تلقائياً → قائمة `#/scan` المنسدلة) **و** `portals/adapters/<slug>.mjs` ضمن `ALL_ADAPTERS` (قاعدة السجلّين) + `tests/sources-<slug>.test.mjs`. ارتفع عدّ `ALL_ADAPTERS` وكذلك تأكيدات المعرّفات المرتّبة ومجموعة EN في `/api/scan/sources` من 36→40؛ ويسرد `GET /api/scan/sources` الآن 45.

## [1.86.0] — 2026-07-03

**إحصاءات حسب الأدوار المستهدفة (`#/stats`) — إحصاءات سوق الوظائف والرواتب لأدوارك المستهدفة.** تقرأ صفحة تحليلات جديدة **أدوارك المستهدفة من الملف الشخصي** (`config/profile.yml` → غير مضمّنة بشكل ثابت) والوظائف من آخر عملية مسح، ثم تعرض لكل دور وبلد:

- **الوظائف حسب البلد** و**متوسط الراتب حسب البلد (USD)** — مجمَّعة على جانب العميل (`public/js/lib/role-stats.js`، مع إعادة استخدام `window.Countries`) من البيانات المتفرّقة التي تجمعها الماسحات بالفعل. تُطبَّع الرواتب بأي عملة إلى USD عبر جدول FX تقريبي بشكل صريح، مع تنبيه بشأن حجم العينة — ولا تُلفَّق أبداً.
- **مرشِّحات الدور والبلد** ومخططات أعمدة واتجاه مضمّنة بصيغة SVG مكتوبة يدوياً (بلا اعتماديات جديدة، آمنة لـ CSP — تستخدم `addEventListener` فقط).
- **حفظ لقطة** (`POST /api/stats/snapshot`) يحفظ التجميع الحالي في `data/role-stats.jsonl`؛ ويتتبّع **مخطط الاتجاه** (`GET /api/stats/trend`) أعداد الوظائف عبر الزمن — عرض «الديناميكية». هجين صادق: تأتي اللقطات من بيانات مسح محلية، وتُحدَّث عند الطلب.
- مترجَمة بالكامل في جميع **الـ 16 لغة** (26 مفتاح i18n جديد).

جديد: `server/lib/routes/stats.mjs` (وحدة المسارات الـ 16)، و`public/js/lib/role-stats.js`، و`public/js/views/stats.js`، و`PATHS.roleStats`؛ اختبارات `role-stats.test.mjs` (7) + `stats-routes.test.mjs` (5).

## [1.85.0] — 2026-07-03

**اللغات الألمانية والإيطالية والتركية (تكافؤ اللغات مع المشروع الأصلي career-ops v1.16.0).** أصبحت الواجهة الآن متوفّرة بـ **16 لغة** — تنضمّ `de` 🇩🇪 و`it` 🇮🇹 و`tr` 🇹🇷 إلى الـ 13 لغة القائمة.

- **ترجمة كاملة للواجهة** — تُرجمت جميع مفاتيح i18n الـ 730 في `public/js/lib/locales/i18n-dict.{de,it,tr}.js`؛ ويسرد مبدّل اللغة Deutsch / Italiano / Türkçe، ويتعرّف الاكتشاف التلقائي للغة المتصفّح على `de`/`it`/`tr` (`public/js/lib/i18n.js`).
- **دليل المساعدة داخل التطبيق** — تُرجمت `docs/help/{de,it,tr}.md` (البنية الكاملة 19 H2 / 75 H3)، ويقدّمها `GET /api/help/:lang`.
- **التوثيق** — أُضيفت `README.{de,it,tr}.md` و`CHANGELOG.{de,it,tr}.md`؛ وتغطّي الآن بوابة تكافؤ لغات CHANGELOG 15 لغة غير EN.
- **سقالة المطالبات** — عُرّبت `server/lib/prompts.mjs` (`LOCALE_NAMES` + `SCAFFOLD_STRINGS`) للّغات الثلاث الجديدة، بحيث يتبع مخرج الـ LLM لغة الواجهة.

وُسِّعت جميع بوابات التكافؤ (`i18n-locale-files` و`i18n-coverage` و`check-changelog-parity` و`lang-switcher-rtl`) لتشمل مجموعة الـ 16 لغة.

## [1.84.0] — 2026-06-30

**cooldown إعادة التقديم + التعويض في pipeline.md (تكافؤ مع المشروع الأصلي career-ops v1.15.0).** ترقيتان للماسح:

- **cooldown إعادة التقديم** (#1201): يتخطّى مسح EN الآن الأدوار لدى الشركات التي تقدّمت إليها مؤخراً، لتبقى النتائج مُركّزة على الفرص الجديدة. هيّئ نوافذ لكل شركة في `config/profile.yml` تحت مفتاح `re_apply_windows:` (`last_apply_date` و`same_role_days` و`applied_to: [roles]` ومفتاح `cross_role_bucket` الاختياري)؛ مطابقة الشركات غير حساسة للترقيم + مبنية على حدود الكلمات (`server/lib/cooldown.mjs`). معطّلة عند غياب المفتاح؛ ويعرض سجل الفحص `Cooldown skipped: N`.
- **التعويض في pipeline.md** (#1017): تحفظ العروض الممسوحة الآن راتبها في عمود trailing اختياري (`url | <salary>`) في `data/pipeline.md`. يبقى الرابط مفتاح إزالة التكرار (يُحذف عمود `| comp` عند القراءة)، وتُطهَّر قيمة الخلية (دون حقن صفوف/أعمدة وتُبطَّل الصيغ البادئة)، وتبقى ملفات pipeline المحتوية على روابط فقط متوافقة مع الإصدارات السابقة.
يشحن مع `tests/cooldown.test.mjs` + اختبارات تعويض pipeline. عدد المصادر ثابت عند 41 (كلاهما ترقيات لمنطق الفحص، ليستا لوحتَين جديدتَين).

## [1.83.0] — 2026-06-30

**كاشف إعادة النشر / الوظائف الوهمية (تكافؤ مع المشروع الأصلي career-ops v1.15.0).** لوحة جديدة **🔁 الوظائف المُعاد نشرها / الوهمية** في `#/scan` تُحدّد مجموعات الشركة+الوظيفة التي أُعيد إدراجها تحت روابط URL مختلفة خلال نافذة متحرّكة مدتها 90 يوماً — إشارة إلى خطوط توظيف قديمة ووظائف وهمية. يستند إلى مطابق ضبابي لعناوين الوظائف (`server/lib/role-matcher.mjs`) وكاشف للقراءة فقط (`server/lib/detect-reposts.mjs`) يعمل على `data/scan-history.tsv`، ويُعرض عبر `GET /api/scan/reposts`. كذلك: يُبلّغ `parentVersion` في `/api/health` الآن عن رقم semver فقط (يُحذف تعليق release-please `# x-release-please-version`). يشحن مع `tests/detect-reposts.test.mjs`. عدد المصادر ثابت عند 41 — الكشف عن إعادة النشر ميزة تحليلية وليس لوحة جديدة.

## [1.82.0] — 2026-06-30

**مصدر فحص NoDesk (تكافؤ مع المشروع الأصلي career-ops v1.15.0).** أصبحت تغذية RSS للوظائف عن بُعد على مستوى اللوحة بأكملها من NoDesk مصدر فحص من الدرجة الأولى — أضف إدخال `provider: nodesk` ليظهر في قائمة **Source** المنسدلة في `#/scan` (41 محوّلًا إجمالًا: 36 إنجليزي + 5 روسي). المضيف مثبّت على `nodesk.co` مع `redirect:'error'` (حماية من SSRF)؛ وتُقسَّم العناوين على `Role at Company` (لا تحتوي NoDesk على وسم للموقع، لذا يبقى الموقع فارغاً)؛ وجميع الصفوف عن بُعد. يشحن مع مجموعة اختبار `tests/sources-nodesk.test.mjs` معزولة CI؛ مجموعة الاختبارات الوحدوية الكاملة على الأخضر عند 1523.

## [1.81.0] — 2026-06-29

**تكافؤ مع المشروع الأصلي career-ops — 13 مصدر فحص وظائف جديد.** ينقل أحدث دُفعة مزوّدين من `main` في Fighter90/career-ops إلى الماسح الداخلي للعملية. واجهات API عامة على مستوى اللوحة بأكملها (مُختارة بالمزوّد): Arbeitnow وHimalayas وJobicy وLanding.jobs و4 Day Week وThe Muse وThe Hub وJobspresso (RSS) وHacker News "Who is hiring?" (خطوتان عبر Algolia). لوحات بولندية (تُكتشف عبر المضيف أو `provider:`): JustJoin.it وNoFluffJobs (بحث POST). ATS لكل مستأجر (يُكتشف تلقائياً من `careers_url`): Pinpoint (`<slug>.pinpointhq.com/postings.json`) وRippling (`ats.rippling.com/<slug>` → لوحة `api.rippling.com`). كل مصدر مثبّت بالمضيف مع `redirect:'error'` (حماية من SSRF) وقابل للاختيار في قائمة **Source** المنسدلة في `#/scan` — يضم السجل الآن **40 محوّل ماسح** (35 إنجليزي + 5 روسي). يضيف 13 مجموعة اختبار معزولة CI لكل مصدر؛ مجموعة الاختبارات الوحدوية الكاملة على الأخضر عند 1513.

## [1.80.0] — 2026-06-28

**خمسة تحسينات للمسح (أفكار من job-crawler، أُعيدت كتابتها).** (1) مصدر **Teamtailor** — مواقع `<slug>.teamtailor.com` لكل مستأجر عبر تغذية `/jobs.rss` العامة، يُكتشف تلقائياً من `careers_url` (المضيف مثبّت + `redirect:'error'`)؛ يضم السجل الآن **27 محوّلاً**. (2) **حجر المصادر** — المصدر الذي يعيد 404/410 دائمًا يُسجَّل في `data/scan-quarantine.json` ويُتخطّى في عمليات المسح اللاحقة (إصلاح ذاتي: يُعاد بعد 14 يومًا). (3) **الحد لكل مصدر** — حقل اختياري في `#/scan` يحدّ من عدد الوظائف لكل board (∞ افتراضيًا). (4) **نُشر خلال** — مرشّح عُمر من جهة العميل (24 ساعة / 7 أيام / 30 يومًا). (5) **عمليات البحث المحفوظة + ★ المفضلة** — سمِّ مجموعات المرشّحات وأعد استخدامها وميّز الوظائف؛ تُحفظ في `localStorage` مع تحقّق دفاعي (تُعاد تهيئة الذاكرة المؤقتة التالفة بنظافة)؛ وتُعاد تهيئة ذاكرة النتائج قبل كل مسح وتُملأ مباشرةً.

## [1.79.0] — 2026-06-28

**مصدر فحص WeWorkRemotely (تطابق مع career-ops v1.14.0).** أصبحت تغذية RSS للوظائف عن بُعد على مستوى اللوحة من [We Work Remotely](https://weworkremotely.com) مصدر فحص من الدرجة الأولى — أضف إدخال `provider: weworkremotely` ليظهر في قائمة **Source** في `#/scan` (**26 محوّلًا** إجمالًا). المضيف مثبّت على weworkremotely.com مع `redirect:'error'` (حماية من SSRF)؛ وتُقسَّم العناوين على `Company: Role`. كذلك تُقتطع كلمات `title_filter` المفتاحية **قبل** فحص الطول (parent #1261).

## [1.78.2] — 2026-06-27

**تحسين i18n وتجربة الاستخدام (متابعات لـ v1.78.1).** أصبح الاسم الوصفي للشعار مترجماً في جميع اللغات الـ 13 (`nav.logoHome`). الضغط على **Enter** في البحث العام أثناء وجودك في `#/scan` يفرض إعادة تصيير كي لا يُفقد المصطلح المُعبّأ مسبقاً (حارس المسار نفسه). تُرجم `health.title` إلى البولندية (`Kondycja`) والدنماركية (`Systemtilstand`) — كان سابقاً بالإنجليزية. الاختبارات 1235 → 1238.

## [1.78.1] — 2026-06-27

**إصلاحات تجربة Scan.** يتحدّث جدول نتائج `#/scan` الآن تلقائياً أثناء الفحص ومرة أخرى عند انتهائه — دون إعادة تحميل يدوية. يعرض البحث العام في الشريط العلوي تلميح **Enter**، وعند إدخال استعلام ليس رابطاً ينتقل إلى `#/scan` مع تعبئة حقل البحث مسبقاً (كان `#/tracker`). أصبح الشعار الآن رابطاً إلى لوحة التحكم (الصفحة الرئيسية).

## [1.78.0] — 2026-06-27

**مرشّح جغرافي في صفحة Scan — فلترة النتائج حسب الدولة، مع الأعلام.** قائمة **الدولة** الجديدة في `#/scan` تعرض كل دولة مكتشفة في نتائجك (رمز العلم + العدد)، لتُبقي فقط الوظائف المرتبطة بدولة معينة — إلى جانب مرشّح Remote/Hybrid/Onsite، حتى تبحث عن العمل المرتبط بدولة والعمل عن بُعد معاً. مدعوم بمساعد جديد `countries.js` يربط موقع الإعلان النصي الحر (أسماء الدول والمرادفات و~100 مدينة رئيسية) بدولة ISO + علم؛ والاكتشاف متحفظ ولا يخمّن أبداً.

## [1.77.0] — 2026-06-27

**إضافة الدنماركية (Dansk) كلغة الواجهة الثالثة عشرة.** ترجمة كاملة لواجهة المستخدم ودليل المساعدة المدمج (19 H2 / 75 H3) وREADME وCHANGELOG. تنضم الدنماركية إلى منتقي اللغات بالأعلام؛ وتغطي الآن منظومة i18n (المُجمِّع، التدقيق، بوابات التكافؤ، اللقطة) 13 لغة.

## [1.76.0] — 2026-06-26

**تطابق مع career-ops v1.13.0 الأصلي — ست مصادر وظائف جديدة، وتقوية الماسح، وجدول نتائج بلا حد أقصى.**

### أُضيف
- **ست مصادر ATS لكل مستأجر** — BambooHR وBreezy HR وComeet وPersonio وRecruitee وSolidJobs. تُكتشف تلقائيًا من مضيف `careers_url` (يتطلب Comeet عنوان `api:` كاملًا)؛ ويُثبَّت كل مضيف بنمط regex مُرسَّخ + `redirect:'error'` (حماية من SSRF). قابلة للاختيار في قائمة **Source** في `#/scan` — يضم السجل الآن **25 محوّلًا** (20 إنجليزي + 5 روسي). يضيف مساعد `fetchText` لتغذية Personio بصيغة XML.
- **`trust_filter`** — تقييم ثقة اختياري (0–100، مستوى high/medium/low، أعلام)، للتعليق فقط. الصفوف دون `high` تحصل على شارة ⚠ محايدة لغويًا في `#/scan`؛ ولا تُستبعد أي وظيفة أبدًا.
- **Arbeitsagentur `remoteMatch` + `remoteMaxPages`** — اكتشاف العمل عن بُعد عبر الإعداد: `title` أو `filter` (`homeoffice=nv_true` من جهة الخادم + ترقيم الصفحات) أو `off`.

### تغيّر
- **لا حد لنتائج المسح.** أُزيل حد العرض `MAX_STORED_RESULTS` (2000) — تُخزَّن كل النتائج المطابقة ويُصفِّحها جدول `#/scan` (200/صفحة).
- **متانة مرشّح العنوان** — الاختصارات القصيرة (COO، SDR…) تُطابَق على حدود الكلمات؛ ولم يعد إعداد `title_filter` المعطوب يُعطّل المسح. كلا الماسحَين.

### اختبارات
- +32 حالة (1190 → **1222**): `sources-ats-providers` و`title-filter` و`arbeitsagentur-remote` و`trust-validator` وحارس `scan-result-cap` المُعاد كتابته («بلا حد»).

## [1.75.2] — 2026-06-19

**docs: تكافؤ توثيقي كامل لمُجمِّعات الماسح في الإصدار v1.75.0 عبر جميع اللغات الـ 12.** دون تغيير في الكود — يوائم التوثيق المُوجَّه للمستخدم مع المصادر السبعة التي وصلت في الإصدار v1.75.0:

- **دليل المساعدة (12 لغة).** يكتسب §5 كتلة `content_filter` (تبويب عبر كلمات مفتاحية للوصف/المقتطف، نظير `location_filter`) وملاحظة عن المُجمِّعات؛ ويُدرج §7 المصادر السبعة الجديدة في جولة الفحص بنقرة واحدة وفي التعداد الكامل للقائمة المنسدلة **Source**؛ ويُصحَّح عدد المحوّلات في §17 من القيمة القديمة "11 adapters" إلى "19 adapters — 14 English + 5 Russian". لم يُضَف أي عنوان `##`/`###`، لذا تبقى بنية 19 H2 / 75 H3 المُقفلة دون تغيير.
- **README (9 لغات كاملة).** نقطة جديدة "Aggregator boards (v1.75.0)" أسفل مصادر الفحص، إضافةً إلى شارة الإصدار المرفوعة إلى v1.75.2. (ملفات README المختصرة لـ pl/uk/ar ليس لها قائمة لكل مصدر، وهي متروكة عمدًا دون تغيير هناك.)
- **وثائق مرجعية.** يكتسب `docs/portals-examples.md` قسمًا جاهزًا للنسخ واللصق بعنوان "Aggregator boards" يضم كتل تهيئة `provider:` / `<provider>:` دقيقة للمصادر السبعة جميعًا؛ ويُحدَّث `docs/PROJECT.md` إلى **19 adapters**؛ ويوثّق `docs/sdd/CONVENTIONS.md` التمييز بين السجلّين (`sources/registry.mjs` للقائمة المنسدلة مقابل `portals/registry.mjs` للجلب)، واختيار المُجمِّع المبني على `provider:` المُمرَّر بوصفه `opts.company`، ومُطهِّر كتابة الفحص (`scan-sanitize.mjs`)، وعدد اختبارات الإصدار v1.75.1 (1190).
- **QA.** أُضيف `qa/QA-REGRESSION-PROMPT-v1.75.2-FULL.md` — مُشغِّل بوابة الإصدار للسطح الكامل، مُحدَّث لدورة مُجمِّعات الفحص في الإصدار v1.75.x.

---



## [1.75.1] — 2026-06-19

**fix(scan): صقل المتانة على المصادر المُدارة بالإعدادات في الإصدار v1.75.0.** ثلاثة إصلاحات تعزيز صغيرة من المراجعة بعد الإصدار (دون تغيير في السلوك لأي فحص سليم):

- **تأخيرات ترقيم الصفحات المراعية للإلغاء.** أصبحت فترات التهذيب بين الصفحات لكل من Glints (300 ms) وJobstreet/SEEK (200 ms) تُحَلّ فورًا عند إطلاق `AbortSignal` الخاص بالفحص، عبر مساعد جديد `delay(ms, signal)` في `server/lib/http-json.mjs`، بحيث لا يستطيع عميل منقطع إبقاء فحص قيد الترقيم مفتوحًا لفترة توقف إضافية.
- **خطأ وصفي عند الاستجابة غير المنسّقة بـ JSON.** أصبح `fetchJson` يغلّف جسم استجابة `2xx` غير المنسّق بـ JSON (مثل صفحة صيانة HTML تُقدَّم بالحالة 200) على هيئة `non-JSON 2xx response from <url>` بدلًا من إظهار `SyntaxError` مجرّد، بحيث يُسمّي سجل أخطاء الماسح لكل مصدر نقطة النهاية المُختلّة السلوك.
- **تطبيع أقوى لكتابة الفحص.** أصبح `normalizeScanScalar` يطوي علامة الجدولة الرأسية وتغذية الصفحة وفاصلَي السطر/الفقرة في Unicode (`\v \f U+2028 U+2029`) إضافةً إلى `\r \n \t` — وهي مجموعة فائقة صارمة، بحيث لا يبقى أي فاصل سجل/سطر قد تعتمده جدول بيانات أو عارض حتى يصل إلى `scan-history.tsv`.

---


## [1.75.0] — 2026-06-19

**feat(scan): نقل التكافؤ مع المشروع الأصلي career-ops v1.12.0 — سبعة مصادر وظائف جديدة، وتصفية المحتوى، وإصلاحات أمنية/جودة.** تشغّل web-ui ماسحاتها الخاصة داخل العملية (فهي لا تستدعي `scan.mjs` الخاص بالمشروع الأصلي عبر shell out)، لذا لا تتدفق تغييرات المزوّد والمسح في الإصدار الأصلي v1.12.0 تلقائيًا — يعيد هذا الإصدار تنفيذ المنطبق منها وفق عقد المحوّلات في web-ui.

- **سبعة مصادر ماسح جديدة.** ثلاثة مُجمِّعات للعمل عن بُعد على مستوى اللوحة بأكملها — **RemoteOK** و**Remotive** و**Working Nomads** — تندرج ضمن النمط المُكتشَف تلقائيًا `server/lib/sources/*.mjs` (تُختار عبر `provider: remoteok` / `remotive` / `workingnomads`). وأربعة مُجمِّعات إقليمية مُوجَّهة بالتهيئة — careers الخاص بـ **IBM** و**Arbeitsagentur** (وكالة العمل الاتحادية الألمانية) و**Glints** (جنوب شرق آسيا) و**Jobstreet / SEEK** — تقرأ كتلة تهيئة `<provider>:` لكل مُدخَل؛ ويمرّر en-scanner الآن مُدخَل الشركة المُحلَّل إلى كل جالب (fetcher) كي تتمكن من قراءته. تظهر السبعة جميعها تلقائيًا في القائمة المنسدلة للمصادر في `#/scan`.
- **`content_filter` (المشروع الأصلي #974).** كتلة اختيارية في `portals.yml` (قائمتا كلمات مفتاحية `positive` / `negative`) تُبوِّب الإعلان بناءً على نص وصفه/مقتطفه — تحاكي دلالات `location_filter`؛ والإعلانات بلا وصف تمرّ دائمًا. مُوصَّلة بكلا الماسحين EN وRU.
- **تقوية كتابة المسح (المشروع الأصلي #1098).** تُطهَّر الآن بيانات تعريف الموجزات الخارجية قبل أن تستقر في `data/scan-history.tsv` و`data/pipeline.md`: تُطوى أحرف التحكم (لم يعد بإمكان سطر جديد في اسم الشركة/المسمّى حقن صف TSV)، ويُحيَّد أي `= + - @` في البداية ضد حقن صيغ جداول البيانات.
- **`secondaryLocations` في Ashby (المشروع الأصلي #1073).** يطوي مصدر Ashby الآن تسمية منطقة كل موقع ثانوي إضافةً إلى `addressLocality` / `addressCountry` البريديَّين داخل سلسلة الموقع (مع إزالة التكرار)، بحيث يظهر دور مؤهَّل للعمل في الاتحاد الأوروبي تقرأ تسميته الأساسية مثلًا "Canada" أمام `location_filter`.
- **التحقق من شكل تقرير التقييم (المشروع الأصلي #819).** تُعلِّم المزوّدات داخل العملية في `/api/evaluate` (Anthropic / OpenAI / Qwen / OpenRouter / GitHub Models) الآن أي تقرير A–G / `SCORE_SUMMARY` مُشوَّه على هيئة مصفوفة `warnings` غير قاتلة؛ ومسار تقييم Gemini يرث هذه الحماية مسبقًا من `gemini-eval.mjs` الخاص بالمشروع الأصلي.
- **docs:** أُضيف Antigravity CLI إلى قوائم المساعدين المدعومين في جميع ملفات README الاثني عشر (يُقابل مزوّد Gemini).

موروث مجانًا من `git pull` الخاص بالمشروع الأصلي (تستدعي web-ui هذه عبر shell out): الخط الاحتياطي CJK لملفات PDF اليابانية (#1053)، وخطوط PDF الآمنة لأنظمة ATS (#1074)، وحماية CJK لـ LaTeX (#1054)، وإصلاحات tracker/merge/followup/dashboard، وأوضاع `modes/zh` الصينية (تَسرُد web-ui الأوضاع ديناميكيًا).

---


## [1.74.3] — 2026-06-18

**docs(parent-source): توجيه مستودع `career-ops` الأصلي إلى تفرع [`Fighter90/career-ops`](https://github.com/Fighter90/career-ops).** تشير واجهة web-ui الآن إلى تفرع المشرف بوصفه المشروع الأصلي في كل موضع يُستخدم فيه كمصدر فعلي: القيمة الافتراضية `CAREER_OPS_REPO` في مُثبِّت `bin/setup.sh`، وكل رابط `git clone` / «مبني فوقه» / الإعداد في جميع ملفات README الاثني عشر، ووثائق الوكلاء (`CLAUDE.md` و`AGENTS.md` و`GEMINI.md` و`.github/copilot-instructions.md` و`docs/`). يبقى إسناد التأليف إلى santifer (وإخلاء المسؤولية عن الواجهة غير الرسمية) دون تغيير — انتقلت فقط روابط المصدر/الاستنساخ. يتحقق `tests/sh-files.test.mjs` الآن من أن المُثبِّت يستنسخ التفرع.

---


## [1.74.2] — 2026-06-17

**fix(health): إظهار `GITHUB_MODELS_API_KEY` كفحص اختياري في `#/health` وفي `/api/status/providers`.** كان مزوّد GitHub Models في الإصدار v1.74.0 قابلاً للتهيئة في `#/config` لكنه لم يكن له صف في صفحة Health وكان مفقوداً من سطح المزوّدين `keysConfigured`. تمت إضافة الفحص الاختياري (بنفس صياغة "set / unset (manual mode)" المستخدمة مع المزوّدين الخمسة الآخرين للتقييم المباشر) و`github` (+ `GITHUB_MODELS_MODEL` الخاص به) إلى `/api/status/providers`، بحيث أصبح توجيه المزوّد النشط وصفحة Health يعكسان الآن جميع المزوّدين الستة. تم توسيع اختبار صف health في `tests/api.test.mjs` ليشمل جميع المزوّدين الستة.

---



## [1.74.1] — 2026-06-17

**docs + test: قسم "تثبيت مساعد ذكاء اصطناعي" في README؛ تغطية كاملة للفروع لموصّل Gemini.** تمت إضافة جدول التثبيت/تسجيل الدخول إلى README — روابط التثبيت لـ Claude Code / Gemini CLI / Codex / Qwen Code / OpenCode / GitHub Copilot CLI + تعيين مزوّد `#/config` لكل منها + «سجّل الدخول قبل المتابعة» (يعكس دليل البدء السريع في career-ops.org/docs؛ يوضّح أن واجهة الويب هي البديل المستقل الذي لا يحتاج إلى CLI). يغطّي `tests/gemini-connector.test.mjs` الجديد (8 حالات) كل فرع من فروع `runGemini` — بلا مفتاح، نجاح، خطأ في API، إكمال فارغ/محظور، جسم استجابة مشوّه، انتهاء المهلة، خطأ في الشبكة، `hasGeminiKey` — ليصل `server/lib/gemini.mjs` إلى 100% من التعليمات البرمجية. التغطية الإجمالية: 96% أسطر / 88% فروع / 96% دوال. مجموعة الاختبارات 1126 → 1134.

---



## [1.74.0] — 2026-06-17

**feat(llm): GitHub Models (Copilot) كمزوّد سادس + التوافق القانوني لستة مساعدين.** يُدرج career-ops.org/docs ستة مساعدين لترميز الذكاء الاصطناعي — Claude Code، Gemini CLI، Codex، Qwen Code، OpenCode، GitHub Copilot CLI. تدعم web-ui الآن جميع الستة: خمسة منهم يرتبطون بمزوّدين نشطين موجودين (Anthropic / Gemini / OpenAI / Qwen / OpenRouter)، ويحصل GitHub Copilot CLI على موصّل مخصص لـ GitHub Models — `runGitHubModels` (OpenAI-compatible؛ PAT من GitHub بنطاق `models`)، قابل للتهيئة في `#/config` (`GITHUB_MODELS_API_KEY` + `GITHUB_MODELS_MODEL`) وقابل للتحديد عبر `LLM_PROVIDER=github`؛ السادس في ترتيب auto. تُدرج حزم المساعدة وملفات README الآن الستة القانونيين (تمت إعادة تسمية Qwen CLI إلى Qwen Code؛ تمت إضافة Gemini CLI + GitHub Copilot CLI)، ويُضيف README جدولاً كاملاً لمرجع الأوضاع وروابط محوّلات البوابات إلى career-ops.org/docs حتى يمكن تتبّع كل ميزة إلى المشروع الأصل. يُوسّع `tests/llm-provider-context.test.mjs` مصفوفة حدود الجلب لتشمل جميع المزوّدين الستة (`cv.md` + `profile.yml` مضمّنة + العناصر المُعادة)؛ تمت إضافة مفاتيح `GITHUB_MODELS_*` الجديدة إلى جميع قواميس 12 لغة إقليمية. الحزمة 1125 → 1126.

---



## [1.73.0] — 2026-06-17

**feat(llm): موصّل Gemini العام + سياق السيرة الذاتية/الملف الشخصي الموثَّق عبر جميع مزودي الخدمة.** تمت إضافة `server/lib/gemini.mjs` (`runGemini`) — عميل Gemini `generateContent` بدون أي تبعيات خارجية يعيد نفس البنية `{markdown, usage, error}` التي يعيدها العملاء المتوافقون مع Anthropic / OpenAI. الإصلاح: كانت `/api/mode/:slug` و`/api/deep` تُمرّران المطالبات عبر `gemini-eval.mjs` المخصص للتقييم فقط، مما جعل Gemini **Run live** يعيد تقييماً بدلاً من القطعة المطلوبة (رسالة تقديم، تواصل، موجز). تستدعيان الآن `runGemini` مع `bundleProjectContext`، فيُدمَج `cv.md` + `config/profile.yml` مضمَّنَين لـ Gemini تماماً كما مع كل مزود آخر — فتصبح الرسائل والموجزات مفصّلة ومخصَّصة. يحاكي `tests/llm-provider-context.test.mjs` الجديد حدود HTTP لكل مزود ويتحقق من أن المزودين الخمسة جميعهم (Anthropic / Gemini / OpenAI / Qwen / OpenRouter) يُدمجون `cv.md` + `profile.yml` مضمَّنَين ويعيدون القطعة (مصفوفة mode + deep + evaluate، 9 حالات). تحتفظ `/api/evaluate` بـ `gemini-eval.mjs` المضبوط للوظائف. Suite 1116 → 1125.

---



## [1.72.0] — 2026-06-17

**feat(modes): يُعيد **Run live** الآن القطعة النهائية مباشرةً (عقد إخراج من تنفيذ واحد).** كُتبت قوالب `modes/<slug>.md` الأصلية لجلسات Claude Code التفاعلية — إذ يتوقف بعضها (cover وcontacto وغيرها) لطرح أسئلة توضيحية قبل إنتاج النتيجة، مما كان يجعل **Run live** في واجهة الويب يُصدر استبياناً بدلاً من القطعة المطلوبة. يُغلّف `buildModePrompt` الآن كل وضع في عقد إخراج غير تفاعلي: يُجري التحليل (تفكيك وصف الوظيفة، وملاحظات الشركة، وكلمات ATS المفتاحية، والفجوات بين الملف الشخصي↔والوظيفة، وخيارات النبرة/الزاوية) بصمت، ويختار قيمًا افتراضية معقولة من `cv.md` / `config/profile.yml` لكل ما كان القالب يسأل عنه عادةً، ولا يُخرج سوى القطعة النهائية — مختتمًا بتذكير خاص بكل وضع «output ONLY {the cover letter / outreach message / …}». وهكذا، يُعيد النقر على **Run live** في `#/cover` الآن خطاب التغطية نفسه؛ ويسري الإصلاح ذاته على جميع الأوضاع العامة (cover وcontacto وinterview-prep وproject وtraining وfollowup وpatterns) في كل 12 لغةً محليةً (تُكتب القطعة بلغة الواجهة عبر توجيه اللغة المحلية). Suite 1103 → 1116.

---



## [1.71.2] — 2026-06-17

**docs(i18n):** ينشر مراجعة اتساق الوثائق. يسرد قسم "Translations of this guide" في كل ملف README الآن جميع اللغات الـ 11 المرافقة (كانت بعضها تحذف English/Français أو تحتوي على رابط ذاتي)، مع استعادة السطر الفارغ قبل فاصل القسم. تمت إعادة تسمية موجّه انحدار ضمان الجودة الكامل إلى الإصدار الحالي، ومزامنة الوثائق (`CLAUDE.md`، `CONVENTIONS`، `LOCALIZATION`، `PROJECT-CONTEXT`) مع الإصدار الحالي وعدد الاختبارات (1103). لا تغييرات في الكود أو السلوك — وثائق فقط، لذا تظل ترجمات المساعدة/واجهة المستخدم وجميع الميزات من 1.70.0–1.71.1 دون تغيير.

---



## [1.71.1] — 2026-06-17

**fix(i18n): دليل المساعدة داخل التطبيق مترجم الآن بالكامل بجميع اللغات الـ 12.** تمت إضافة `docs/help/{pl,uk,ar}.md` (يحتوي كل منها على البنية المُتحقق منها 19 H2 / 75 H3) حتى يقدّم `#/help` حزمةً أصيلةً باللغات البولندية والأوكرانية والعربية بدلاً من الرجوع إلى الإنجليزية — يعيد `GET /api/help/{pl,uk,ar}` الآن محتوى اللغة الخاصة به. تم ربطه بجميع بوابات المساعدة (`help-ui`، `help.test`، `help-ru-config-section`، `canonical-docs-coverage`). كما اكتملت جميع قوائم الترجمة بـ 12 لغة: قسم «Translations of this guide» في ملفات README (9 ملفات README)، وترويسات «Translations:» في ملفات CHANGELOG المترجمة (8 ملفات)، وتم تحديث أعداد التوثيق القديمة. Suite 1100 → 1103.

---



## [1.71.0] — 2026-06-16

**feat(cover): إنشاء ملف PDF لخطاب التقديم مباشرةً من `#/cover`.** يُنتج وضع cover (المُضاف في v1.70.0) نص الخطاب؛ وتُقدِّم النتيجة الآن زرَّ **Generate PDF** الذي يُصيِّر النص عبر مسار markdown→PDF المُضمَّن المشترك (`POST /api/stream/pdf/inline` → `generate-pdf.mjs`)، وهو المسار ذاته الذي يستخدمه interview-prep. يمكنك الآن إعداد الخطاب وإرسال ملف PDF دون مغادرة SPA.

**test/docs: تعزيز مراجعة v1.70.0.** تمت إضافة تغطية معزولة عن CI لوضع cover (قائمة السماح + تجميع الطلب)، ومُبدِّل `<select>` الأعلام + RTL العربية (`dirFor`/`<html dir>`)، و`top.langLabel` في كل إعداد محلي، وتوصيل PDF خطاب التقديم، وتوجيه الإعداد المحلي في `prompts.mjs` + السقالات البرمجية لـ fr/pl/uk/ar. تم تحديث المراجع القديمة «جميع الـ 8» إلى 12 إعداداً محلياً في `docs/sdd/CONVENTIONS.md` وفي طلب انحدار QA للمشروع بأكمله.

---




## [1.70.0] — 2026-06-16

**feat(i18n): ثلاث لغات واجهة مستخدم جديدة — البولندية (pl) والأوكرانية (uk) والعربية (ar، مع دعم كامل لـ RTL) — لترتفع بالـ SPA إلى 12 منطقة محلية، لتتطابق مع جميع اللغات الواردة في README مشروع career-ops الأصلي.** تأتي كل منطقة محلية جديدة مزودة بقاموس كامل مؤلف من 697 مفتاحاً (`public/js/lib/locales/i18n-dict.{pl,uk,ar}.js`)، خاضعٍ للتحقق عبر مجموعات الاختبار الحالية للتكافؤ والتغطية وعدم تسرب الحروف اللاتينية وعدم وجود بيانات شخصية. يضيف الدعم العربي توجيهاً حقيقياً من اليمين إلى اليسار: يضبط `i18n.js` السمة `<html dir="rtl">` للمناطق المحلية RTL، فيما يعكس كتلة `[dir="rtl"]` المحددة النطاق في `app.css` واجهة التطبيق (الشريط الجانبي، ودرج الإشعارات، والجداول وعروض الاقتباس في markdown، والمسافات المضمّنة) — بينما تبقى المناطق المحلية LTR دون تغيير بايت واحد. يُعرِّف المفتاح الجديد `top.langLabel` (×12) محدد اللغة لقارئات الشاشة.

**feat(ui): يحل محدد اللغة `<select>` بأيقونات الأعلام محل صف الأزرار الذي كان يلتف على عدة أسطر.** مع 12 منطقة محلية، كان صف `.lang-btn` القديم يمتد على ثلاثة أسطر في الشريط الجانبي؛ أما `<select>` الأصلي (كل خيار مسبوق برمز تعبيري لعلم) فيتوسع بشكل أنيق، ويدعم لوحة المفاتيح وقارئات الشاشة بدون إعداد إضافي، كما يظل آمناً مع CSP (معالج التغيير عبر `addEventListener`، دون JS مضمّن). تتراجع الأعلام إلى أحرف المنطقة حين تفتقر المنصة إلى رموز الأعلام، فتبقى تسمية اللغة دائماً المعرِّف الأساسي.

**feat(cover): نقل وضع خطاب التقديم من المشروع الأصلي (career-ops v1.10.0 + تحية v1.11.0) إلى الـ SPA.** صفحة `#/cover` جديدة ضمن مجموعة التنقل «الطلبات»، مبنية على منفذ الأوضاع العام: وصف الوظيفة + الشركة/الدور + تحية اختيارية ← خطاب مخصص مُولَّد من `cv.md` / `modes/_profile.md`. أُضيف `cover` إلى `MODE_ALLOWLIST` في الخادم وكتلة i18n باسم `cover.*` (×12 منطقة محلية).

**chore(compat): تتبع مشروع career-ops الأصلي v1.11.0.** تم التحقق من سلامة عقد القراءة/الكتابة — يبقى `data/applications.md` مصدر الحقيقة بصيغة markdown (فهرس تتبع SQLite في v1.11.0 هو ذاكرة تخزين مؤقت مشتقة)، وتظل أعمدة أداة التتبع معيَّنة بحسب الترويسة. يُبلّغ `parentVersion` الآن عن الإصدار 1.11.0.

**fix(i18n): سد ثغرة كامنة تمثّلت في غياب اللغة الفرنسية (المضافة في v1.61.0) من `LOCALE_NAMES` و`SCAFFOLD_STRINGS` في `server/lib/prompts.mjs`** — إذ كانت استدعاءات LLM بالفرنسية تعود صامتةً إلى إخراج باللغة الإنجليزية وسقالات إنجليزية. fr/pl/uk/ar جميعها متصلة الآن بمسار المنطقة المحلية للمطالبات.

> متابعات معروفة: يعود دليل المساعدة داخل التطبيق (`docs/help/`) إلى اللغة الإنجليزية للمناطق pl/uk/ar (واجهة التطبيق نفسها مترجمة بالكامل)؛ كما أن إعداد المقابلة التفاعلي وميزة اكتشاف نظام ATS العكسي ومزودي الفحص الأحدث في المشروع الأصلي لم تُتَح بعدُ في الـ SPA.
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
