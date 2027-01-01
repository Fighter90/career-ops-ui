# Telegram job channels

Source: `telegram-каналы-вакансии.xlsx` (148 entries), verified 2026-12-31 against the public `https://t.me/s/<channel>` web preview.

`telegram_channels:` in `portals.yml` reads the public `t.me/s/<channel>` preview. Public **channels** return HTTP 200 with a post feed; public **chats** (and a few channels) answer HTTP 302 to the login-only page and expose no feed, so they cannot be read by the scanner.

- **Configured and working:** 107 live channels from the sheet (plus 7 pre-existing channels already in `portals.yml` = **114** configured entries on production and locally).
- **Not configurable via `t.me/s/`:** 41 entries — 38 chats + 3 channels (`vagasphp`, `itmarket_uz`, `spain_it_jobs`) that answered HTTP 302.
- Verified with the production scanner code: 114/114 configured channels parsed, 2253 posts on the first preview page.

## Working channels (107)

| # | Channel | Name | Type | Specialty | Region |
|---|---|---|---|---|---|
| 1 | [@runello_rus_php](https://t.me/runello_rus_php) | PHP / Laravel / Bitrix Job Offers | Канал | PHP | Россия / СНГ |
| 2 | [@phpdevjob](https://t.me/phpdevjob) | PHP jobs — вакансии по PHP, Symfony, Laravel | Канал | PHP | Россия / СНГ |
| 3 | [@jobforphp](https://t.me/jobforphp) | Job for PHP | Канал | PHP | Россия / СНГ |
| 4 | [@wordpress_jobs](https://t.me/wordpress_jobs) | WordPress Jobs | Канал | PHP | Россия / СНГ |
| 5 | [@rabotaphp](https://t.me/rabotaphp) | PHP вакансии | Канал | PHP | Россия / СНГ |
| 6 | [@yii_jobs](https://t.me/yii_jobs) | Yii Вакансии и резюме | Канал | PHP | Россия / СНГ |
| 7 | [@vagas_php](https://t.me/vagas_php) | Vagas PHP — Laravel, Symfony, WordPress | Канал | PHP | Бразилия |
| 8 | [@godevjob](https://t.me/godevjob) | Go jobs — вакансии по Go | Канал | Go | Россия / СНГ |
| 9 | [@runello_rus_goland](https://t.me/runello_rus_goland) | Go / Golang Job Offers | Канал | Go | Россия / СНГ |
| 10 | [@forgoandrust](https://t.me/forgoandrust) | Job for Go, Rust Developers | Канал | Go | Россия / СНГ |
| 11 | [@golang_job](https://t.me/golang_job) | Golang Jobs / Jooby.dev | Канал | Go | Россия / СНГ |
| 12 | [@forchiefs](https://t.me/forchiefs) | Job for Chiefs (TOP vacancies) | Канал | Тимлид / руководитель | Россия / СНГ |
| 13 | [@jobinspb](https://t.me/jobinspb) | Топовые вакансии / Пётр Липов | Канал | Тимлид / руководитель | Россия / СНГ |
| 14 | [@jobfortm](https://t.me/jobfortm) | Job for IT-TOP (Technical Managers) | Канал | Тимлид / руководитель | Россия / СНГ |
| 15 | [@top_proit](https://t.me/top_proit) | ПРО+ИТ / PRO&IT СОЮЗ | Канал | Тимлид / руководитель | Россия / СНГ |
| 16 | [@teamlead_job_it](https://t.me/teamlead_job_it) | Вакансии для Lead разработчиков, аналитиков, дизайнеров | Канал | Тимлид / руководитель | Россия / СНГ |
| 17 | [@TeamLeadsJob](https://t.me/TeamLeadsJob) | TeamLeadsJob | Канал | Тимлид / руководитель | Россия / СНГ |
| 18 | [@Networkat20](https://t.me/Networkat20) | Networkat | Канал | Сети / админы / DevOps | Египет |
| 19 | [@devops_jobs_feed](https://t.me/devops_jobs_feed) | Devops Jobs — вакансии и резюме | Канал | Сети / админы / DevOps | Россия / СНГ |
| 20 | [@nwopenings](https://t.me/nwopenings) | Network Engineer Job Openings | Канал | Сети / админы / DevOps | Индия |
| 21 | [@infosec_work](https://t.me/infosec_work) | Вакансии в ИБ / infosec | Канал | Сети / админы / DevOps | Россия / СНГ |
| 22 | [@fordevops](https://t.me/fordevops) | Job for Sysadmin & DevOps | Канал | Сети / админы / DevOps | Россия / СНГ |
| 23 | [@devopssjob](https://t.me/devopssjob) | Вакансии по DevOps & SRE | Канал | Сети / админы / DevOps | Россия / СНГ |
| 24 | [@sysadmin_jobs](https://t.me/sysadmin_jobs) | sysadmin_jobs | Канал | Сети / админы / DevOps | Россия / СНГ |
| 25 | [@DevOpsSRE_Jobs](https://t.me/DevOpsSRE_Jobs) | DevOps/SRE_Jobs | Канал | Сети / админы / DevOps | Россия / СНГ |
| 26 | [@imeditaplacements](https://t.me/imeditaplacements) | Jobs & Placements — I-MEDITA | Канал | Сети / админы / DevOps | Индия |
| 27 | [@dou_jobs](https://t.me/dou_jobs) | DOU Jobs: DevOps / SysAdmin | Канал | Сети / админы / DevOps | Украина |
| 28 | [@forproducts](https://t.me/forproducts) | Job for Products and Projects | Канал | Продакт-менеджмент | Россия / СНГ |
| 29 | [@product_jobs](https://t.me/product_jobs) | Вакансии для продактов и проджектов | Канал | Продакт-менеджмент | Россия / СНГ |
| 30 | [@hireproproduct](https://t.me/hireproproduct) | Hire ProProduct — Продуктовые вакансии | Канал | Продакт-менеджмент | Россия / СНГ |
| 31 | [@productjobgo](https://t.me/productjobgo) | Вакансии для продакт-менеджеров | Канал | Продакт-менеджмент | Россия / СНГ |
| 32 | [@projects_jobs_feed](https://t.me/projects_jobs_feed) | Management Jobs — вакансии и резюме | Канал | Продакт-менеджмент | Россия / СНГ |
| 33 | [@jobstobefound](https://t.me/jobstobefound) | Jobs To Be Found | Канал | Продакт-менеджмент | Россия / СНГ |
| 34 | [@products_jobs_projects](https://t.me/products_jobs_projects) | Вакансии для продактов / проджектов | Канал | Продакт-менеджмент | Россия / СНГ |
| 35 | [@wantapply_managers](https://t.me/wantapply_managers) | PM за границей | Канал | Продакт-менеджмент | Зарубежные компании |
| 36 | [@cpo_job](https://t.me/cpo_job) | WorkNet Вакансии для CPO, продактов | Канал | Продакт-менеджмент | Россия / СНГ |
| 37 | [@hh_vacancy_product_project](https://t.me/hh_vacancy_product_project) | Работа для продактов и проджектов | Канал | Продакт-менеджмент | Россия / СНГ |
| 38 | [@freelance_ethio](https://t.me/freelance_ethio) | Afriwork (Freelance Ethiopia) | Канал | Общие IT | Эфиопия |
| 39 | [@theyseeku](https://t.me/theyseeku) | Finder.work: работа и вакансии | Канал | Общие IT | Россия / СНГ |
| 40 | [@careerspace](https://t.me/careerspace) | careerspace | Канал | Общие IT | Россия / СНГ |
| 41 | [@remotejobss](https://t.me/remotejobss) | Remote Jobs | Канал | Общие IT | Весь мир |
| 42 | [@hahujobs](https://t.me/hahujobs) | HaHuJobs | Канал | Общие IT | Эфиопия |
| 43 | [@evacuatejobs](https://t.me/evacuatejobs) | Remocate: релокация, удалёнка | Канал | Общие IT | Зарубежные компании |
| 44 | [@zarubezhom_jobs](https://t.me/zarubezhom_jobs) | Connectable Jobs | Канал | Общие IT | Зарубежные компании |
| 45 | [@it_vakansii_jobs](https://t.me/it_vakansii_jobs) | СЕТИ — IT & Digital вакансии | Канал | Общие IT | Россия / СНГ |
| 46 | [@offcampusjobs4u](https://t.me/offcampusjobs4u) | OffCampusJobs4u | Канал | Общие IT | Индия |
| 47 | [@cryptojobslist](https://t.me/cryptojobslist) | CryptoJobsList / Web3 Jobs | Канал | Общие IT | Весь мир |
| 48 | [@web3hiring](https://t.me/web3hiring) | Web3 Jobs | Канал | Общие IT | Весь мир |
| 49 | [@yojob](https://t.me/yojob) | Dream Job — Вакансии | Канал | Общие IT | Россия / СНГ |
| 50 | [@young_relocate](https://t.me/young_relocate) | Relocate — зарубежные вакансии | Канал | Общие IT | Зарубежные компании |
| 51 | [@alfadigital_jobs](https://t.me/alfadigital_jobs) | Alfa Digital | Канал | Общие IT | Россия / СНГ |
| 52 | [@Remoteit](https://t.me/Remoteit) | Remote IT (Inflow) | Канал | Общие IT | Россия / СНГ |
| 53 | [@geekjobs](https://t.me/geekjobs) | Job in IT&Digital | Канал | Общие IT | Россия / СНГ |
| 54 | [@jobs_uae](https://t.me/jobs_uae) | وظائف الإمارات (вакансии ОАЭ) | Канал | Общие IT | ОАЭ |
| 55 | [@youritjob](https://t.me/youritjob) | IT Работа: Сербия и удалёнка LENKEP | Канал | Общие IT | Сербия |
| 56 | [@workitkz](https://t.me/workitkz) | IT Вакансии Казахстан | Канал | Общие IT | Казахстан |
| 57 | [@jobscoupe](https://t.me/jobscoupe) | Jobscoupe | Канал | Общие IT | Индия |
| 58 | [@relocateme](https://t.me/relocateme) | Relocate.Me: Jobs & Moving Abroad | Канал | Общие IT | Весь мир |
| 59 | [@Relocats](https://t.me/Relocats) | IT Relocation (Inflow) | Канал | Общие IT | Зарубежные компании |
| 60 | [@remotejobshg](https://t.me/remotejobshg) | Remote Crypto Jobs | Канал | Общие IT | Весь мир |
| 61 | [@itfreelancers](https://t.me/itfreelancers) | IT freelance and remote | Канал | Общие IT | Весь мир |
| 62 | [@uzdev_jobs](https://t.me/uzdev_jobs) | UzDev Jobs | Канал | Общие IT | Узбекистан |
| 63 | [@remotegeekjob](https://t.me/remotegeekjob) | RemoteGeekjob | Канал | Общие IT | Россия / СНГ |
| 64 | [@devkz_jobs](https://t.me/devkz_jobs) | Dev KZ / Vacancy | Канал | Общие IT | Казахстан |
| 65 | [@runello_rus_webdevelopment](https://t.me/runello_rus_webdevelopment) | Fullstack / Software Job Offers | Канал | Общие IT | Россия / СНГ |
| 66 | [@remotojob](https://t.me/remotojob) | Empleo Remoto — Trabajo desde Casa | Канал | Общие IT | Испания / Латинская Америка |
| 67 | [@sgcareers](https://t.me/sgcareers) | Singapore Careers | Канал | Общие IT | Сингапур |
| 68 | [@devkg](https://t.me/devkg) | DevKG — IT в Кыргызстане | Канал | Общие IT | Кыргызстан |
| 69 | [@getitrussia](https://t.me/getitrussia) | Get IT | Канал | Общие IT | Россия / СНГ |
| 70 | [@cyithr](https://t.me/cyithr) | CY IT HR Vacancy | Канал | Общие IT | Кипр |
| 71 | [@techhiringo](https://t.me/techhiringo) | TECH HIRING | Канал | Общие IT | Индия |
| 72 | [@it_vacancy_relocation](https://t.me/it_vacancy_relocation) | IT Digital вакансии РФ, Казахстан и релокация | Канал | Общие IT | Россия / СНГ |
| 73 | [@germantechjobs](https://t.me/germantechjobs) | GermanTechJobs.de | Канал | Общие IT | Германия |
| 74 | [@progjob](https://t.me/progjob) | Работа для программистов | Канал | Общие IT | Россия / СНГ |
| 75 | [@runello_rus_backend](https://t.me/runello_rus_backend) | Backend Job Offers | Канал | Общие IT | Россия / СНГ |
| 76 | [@devitjobs](https://t.me/devitjobs) | DevITJobs.uk | Канал | Общие IT | Великобритания |
| 77 | [@JobOfferInside](https://t.me/JobOfferInside) | Offer Inside | Канал | Общие IT | Зарубежные компании |
| 78 | [@remoteok](https://t.me/remoteok) | Remote Jobs by Remote OK | Канал | Общие IT | Весь мир |
| 79 | [@opento_dev](https://t.me/opento_dev) | Dev Jobs — вакансии за рубежом | Канал | Общие IT | Зарубежные компании |
| 80 | [@ml_jobs_kz](https://t.me/ml_jobs_kz) | AIMoLdin Jobs (DSML.KZ) | Канал | Общие IT | Казахстан |
| 81 | [@jobs404](https://t.me/jobs404) | 404 jobs. Валютная удалёнка | Канал | Общие IT | Зарубежные компании |
| 82 | [@backend_frontend_jobs](https://t.me/backend_frontend_jobs) | Вакансии для разработчиков | Канал | Общие IT | Россия / СНГ |
| 83 | [@it_jobs_kz](https://t.me/it_jobs_kz) | IT Jobs (DSML.KZ) | Канал | Общие IT | Казахстан |
| 84 | [@proglib_jobs](https://t.me/proglib_jobs) | IT Job Hub | Канал | Общие IT | Россия / СНГ |
| 85 | [@click_jobs](https://t.me/click_jobs) | Click Jobs | Канал | Общие IT | Узбекистан |
| 86 | [@newhr](https://t.me/newhr) | NEWHR | Канал | Общие IT | Россия / СНГ |
| 87 | [@remotejobs](https://t.me/remotejobs) | Remote Jobs | Канал | Общие IT | Весь мир |
| 88 | [@program_job](https://t.me/program_job) | Работа для программиста / IT вакансии | Канал | Общие IT | Россия / СНГ |
| 89 | [@sgTechCareers](https://t.me/sgTechCareers) | Tech Careers & Internships | Канал | Общие IT | Сингапур |
| 90 | [@montenegro_it_jobs](https://t.me/montenegro_it_jobs) | Montenegro IT Jobs | Канал | Общие IT | Черногория |
| 91 | [@workewco](https://t.me/workewco) | Remote Jobs / Workew | Канал | Общие IT | Весь мир |
| 92 | [@techjobsdaily](https://t.me/techjobsdaily) | Global Jobs | Канал | Общие IT | Весь мир |
| 93 | [@over100](https://t.me/over100) | Работа в Digital от 100 000 рублей | Канал | Общие IT | Россия / СНГ |
| 94 | [@devitjobs_us](https://t.me/devitjobs_us) | DevITjobs.com — Tech Jobs in the USA | Канал | Общие IT | США |
| 95 | [@good_workers](https://t.me/good_workers) | Good Workers — Германия: работа и релокация | Канал | Общие IT | Германия |
| 96 | [@devitjobs_nl](https://t.me/devitjobs_nl) | DevITjobs.nl | Канал | Общие IT | Нидерланды |
| 97 | [@jobscode_infull](https://t.me/jobscode_infull) | Jobs Code / In full | Канал | Общие IT | Россия / СНГ |
| 98 | [@itmoscow](https://t.me/itmoscow) | Job Moscow it (Inflow) | Канал | Общие IT | Россия / СНГ |
| 99 | [@digitalitvacancy](https://t.me/digitalitvacancy) | Digital.edu IT Career | Канал | Общие IT | Узбекистан |
| 100 | [@RemoteJobSignals](https://t.me/RemoteJobSignals) | Remote Job Signals | Канал | Общие IT | Весь мир |
| 101 | [@Alexstaffagency](https://t.me/Alexstaffagency) | Alex Staff: вакансии в IT & Digital | Канал | Общие IT | Россия / СНГ |
| 102 | [@vagas_dev](https://t.me/vagas_dev) | Vagas Dev | Канал | Общие IT | Бразилия |
| 103 | [@superjob_it](https://t.me/superjob_it) | Работа / IT / Вакансии | Канал | Общие IT | Россия / СНГ |
| 104 | [@itjobsgeorgia](https://t.me/itjobsgeorgia) | Tech Jobs Georgia | Канал | Общие IT | Грузия |
| 105 | [@remotejobsworldwide](https://t.me/remotejobsworldwide) | Remote Work Hub | Канал | Общие IT | Весь мир |
| 106 | [@devitjobs_fr](https://t.me/devitjobs_fr) | DevITJobs France | Канал | Общие IT | Франция |
| 107 | [@talentsiftdejobs](https://t.me/talentsiftdejobs) | Talentsift DE | Канал | Общие IT | Германия |

## Not readable via the public preview (41)

| Channel | Name | Type | Specialty | Reason |
|---|---|---|---|---|
| [@php_jobs](https://t.me/php_jobs) | PHP — вакансии, поиск работы и аналитика | Чат | PHP | chat — Telegram shows no public message feed |
| [@bitrix_work](https://t.me/bitrix_work) | Битрикс УС и Б24 работа | Чат | PHP | chat — Telegram shows no public message feed |
| [@phpbrasil](https://t.me/phpbrasil) | PHP Brasil | Чат | PHP | chat — Telegram shows no public message feed |
| [@laraveljob](https://t.me/laraveljob) | Laravel — вакансии, работа, фриланс | Чат | PHP | chat — Telegram shows no public message feed |
| [@yiijobs](https://t.me/yiijobs) | Yii — вакансии, работа, фриланс | Чат | PHP | chat — Telegram shows no public message feed |
| [@vagasphp](https://t.me/vagasphp) | Vagas PHP | Канал | PHP | HTTP 302 — no public web feed |
| [@golang_jobsgo](https://t.me/golang_jobsgo) | Golang Jobs | Чат | Go | chat — Telegram shows no public message feed |
| [@gogetajob](https://t.me/gogetajob) | Go Get A Job | Чат | Go | chat — Telegram shows no public message feed |
| [@golang_jobs](https://t.me/golang_jobs) | Golang — вакансии и аналитика | Чат | Go | chat — Telegram shows no public message feed |
| [@itarchitect_jobs](https://t.me/itarchitect_jobs) | Работа для ИТ-архитекторов | Чат | Тимлид / руководитель | chat — Telegram shows no public message feed |
| [@executive_jobs](https://t.me/executive_jobs) | Executive & C-Level вакансії | Чат | Тимлид / руководитель | chat — Telegram shows no public message feed |
| [@teamleadjobs](https://t.me/teamleadjobs) | TeamLeadJobs | Чат | Тимлид / руководитель | chat — Telegram shows no public message feed |
| [@devops_jobs](https://t.me/devops_jobs) | DevOps Jobs — работа и аналитика | Чат | Сети / админы / DevOps | chat — Telegram shows no public message feed |
| [@sysadmin_rabota](https://t.me/sysadmin_rabota) | Вакансии Системный Администратор, DevOps | Чат | Сети / админы / DevOps | chat — Telegram shows no public message feed |
| [@cctv_work](https://t.me/cctv_work) | Работа монтаж/проектирование СВН, СКУД, ОПС, ЛВС | Чат | Сети / админы / DevOps | chat — Telegram shows no public message feed |
| [@sysadm_in_job](https://t.me/sysadm_in_job) | Sys-Admin Job | Чат | Сети / админы / DevOps | chat — Telegram shows no public message feed |
| [@clubcomjob](https://t.me/clubcomjob) | ClubcomJob | Чат | Сети / админы / DevOps | chat — Telegram shows no public message feed |
| [@networksecurityjobs](https://t.me/networksecurityjobs) | Network Security JOBS | Чат | Сети / админы / DevOps | chat — Telegram shows no public message feed |
| [@products_jobs](https://t.me/products_jobs) | Products Jobs — вакансии и аналитика | Чат | Продакт-менеджмент | chat — Telegram shows no public message feed |
| [@projects_jobs](https://t.me/projects_jobs) | Projects Jobs — вакансии и аналитика | Чат | Продакт-менеджмент | chat — Telegram shows no public message feed |
| [@agile_jobs](https://t.me/agile_jobs) | Agile Jobs — вакансии | Чат | Продакт-менеджмент | chat — Telegram shows no public message feed |
| [@mindset_jobs](https://t.me/mindset_jobs) | Jobs To Be Found / Поиск сотрудников и работы | Чат | Продакт-менеджмент | chat — Telegram shows no public message feed |
| [@vagastibr](https://t.me/vagastibr) | Vagas de TI para Todos | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@jobGeeks](https://t.me/jobGeeks) | Топ IT Вакансии (Разработка, DevOps, QA, Management) | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@myjobit](https://t.me/myjobit) | Telegram IT Job | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@fordev](https://t.me/fordev) | Вакансии Backend/Frontend | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@relocaty_jobs](https://t.me/relocaty_jobs) | Релокейти — Вакансии | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@serbia_jobs](https://t.me/serbia_jobs) | Serbia IT Jobs | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@itmarket_uz](https://t.me/itmarket_uz) | IT MARKET | Канал | Общие IT | HTTP 302 — no public web feed |
| [@jobs_it](https://t.me/jobs_it) | Jobs_IT | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@bcn_ithub](https://t.me/bcn_ithub) | BCN IT HUB | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@spain_it_jobs](https://t.me/spain_it_jobs) | SPAIN IT JOBS | Канал | Общие IT | HTTP 302 — no public web feed |
| [@hightechjobs](https://t.me/hightechjobs) | משרות הייטק ופיתוח תוכנה | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@tajikit](https://t.me/tajikit) | IT-сообщество Таджикистана | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@web3jobs](https://t.me/web3jobs) | Web3 Crypto Jobs — Remote | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@vagas_backend](https://t.me/vagas_backend) | Mural de Vagas Desenvolvedor Backend | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@it_jobs_uk](https://t.me/it_jobs_uk) | IT jobs United Kingdom / London | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@it_jobs_philippines](https://t.me/it_jobs_philippines) | IT jobs Philippines | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@vagas_tech](https://t.me/vagas_tech) | Vagas Tech | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@developer_jobs](https://t.me/developer_jobs) | Developer Jobs (EN) | Чат | Общие IT | chat — Telegram shows no public message feed |
| [@usa_it_jobs](https://t.me/usa_it_jobs) | IT Jobs / USA | Чат | Общие IT | chat — Telegram shows no public message feed |

## Adding to `portals.yml`

```yaml
telegram_channels:
  enabled: true
  max_posts: 100
  channels:
    - { name: "PHP вакансии", channel: rabotaphp }
```
