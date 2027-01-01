/**
 * Adapter registry (v1.13.0).
 *
 * Single source of truth for which ATS adapters the scanner knows
 * about. Each adapter file in `./adapters/` exports an object with:
 *
 *   {
 *     id:        'greenhouse' | 'ashby' | 'lever' | …
 *     label:     'Greenhouse' | 'Ashby' | 'Lever' | …
 *     matches(company)         → boolean
 *     buildEndpoint(company)   → string | null
 *     fetch(endpoint, opts)    → Promise<job[]>
 *   }
 *
 * To add a new ATS:
 *   1. Add `server/lib/portals/adapters/<id>.mjs` with the contract above.
 *   2. Add it to ALL_ADAPTERS below.
 *   3. Done — en-scanner picks it up via resolveAdapter().
 *
 * The full PR-1 phase (14 new portals — Workable / SmartRecruiters /
 * Workday / GitLab / HashiCorp / Cloudflare / Datadog / Stripe / Notion /
 * Linear / Posthog / Hugging Face / Replicate / Modal Labs) appends to
 * ALL_ADAPTERS one entry at a time without touching the scanner.
 */
import { greenhouseAdapter } from './adapters/greenhouse.mjs';
import { ashbyAdapter } from './adapters/ashby.mjs';
// v1.253.0 — parent parity: Atlassian (single public JSON feed, whole board,
// provider-selected).
import { atlassianAdapter } from './adapters/atlassian.mjs';
// CAR-306 (parent #7337) — Bolt: one fixed Next.js careers page, provider-selected only.
import { boltAdapter } from './adapters/bolt.mjs';
import { leverAdapter } from './adapters/lever.mjs';
import { workableAdapter } from './adapters/workable.mjs';
import { smartRecruitersAdapter } from './adapters/smartrecruiters.mjs';
import { workdayAdapter } from './adapters/workday.mjs';
import { rssAdapter } from './adapters/rss.mjs';
// v1.75.0 — board-wide remote aggregators.
import { remoteokAdapter } from './adapters/remoteok.mjs';
import { remotiveAdapter } from './adapters/remotive.mjs';
import { workingNomadsAdapter } from './adapters/workingnomads.mjs';
// v1.75.0 — config-driven regional aggregators.
// These read per-entry config (the `<provider>:` block) from `opts.company`,
// which en-scanner now threads through to every fetcher.
import { ibmAdapter } from './adapters/ibm.mjs';
import { arbeitsagenturAdapter } from './adapters/arbeitsagentur.mjs';
import { glintsAdapter } from './adapters/glints.mjs';
import { jobstreetAdapter } from './adapters/jobstreet.mjs';
// v1.76.0 — per-tenant ATS providers.
import { bamboohrAdapter } from './adapters/bamboohr.mjs';
import { breezyAdapter } from './adapters/breezy.mjs';
// CAR-308 (parent #7276) — InHire per-tenant Brazilian ATS.
import { inhireAdapter } from './adapters/inhire.mjs';
import { comeetAdapter } from './adapters/comeet.mjs';
import { personioAdapter } from './adapters/personio.mjs';
import { recruiteeAdapter } from './adapters/recruitee.mjs';
import { rexxAdapter } from './adapters/rexx.mjs';
import { solidjobsAdapter } from './adapters/solidjobs.mjs';
// v1.79.0 — WeWorkRemotely board-wide RSS feed.
import { weworkremotelyAdapter } from './adapters/weworkremotely.mjs';
// v1.80.0 — Teamtailor per-tenant ATS (public /jobs.rss feed).
import { teamtailorAdapter } from './adapters/teamtailor.mjs';
// CAR-307 (parent #7060) — Taleez per-tenant French ATS.
import { taleezAdapter } from './adapters/taleez.mjs';
// CAR-309 (parent #7687) — ITJobs Portuguese board-wide RSS feed, explicit provider only.
import { itjobsAdapter } from './adapters/itjobs.mjs';
import { tesAdapter } from './adapters/tes.mjs';
// CAR-258 (parent parity, upstream PR #6790) — Lumesse TalentLink career sites.
import { talentlinkAdapter } from './adapters/talentlink.mjs';
// v1.81.0 — 13 new job-board providers.
// Board-wide public APIs (provider-selected, fixed endpoint):
import { thehubAdapter } from './adapters/thehub.mjs';
import { thejobsapiAdapter } from './adapters/thejobsapi.mjs';
import { arbeitnowAdapter } from './adapters/arbeitnow.mjs';
import { himalayasAdapter } from './adapters/himalayas.mjs';
import { jobicyAdapter } from './adapters/jobicy.mjs';
import { landingjobsAdapter } from './adapters/landingjobs.mjs';
import { fourDayWeekAdapter } from './adapters/4dayweek.mjs';
import { themuseAdapter } from './adapters/themuse.mjs';
import { jobspressoAdapter } from './adapters/jobspresso.mjs';
import { hackernewsAdapter } from './adapters/hackernews.mjs';
// Poland boards — detected by host (justjoin.it / nofluffjobs.com) OR provider:
import { justjoinAdapter } from './adapters/justjoin.mjs';
import { nofluffjobsAdapter } from './adapters/nofluffjobs.mjs';
// Per-tenant ATS — host-detected from careers_url:
import { pinpointAdapter } from './adapters/pinpoint.mjs';
import { ripplingAdapter } from './adapters/rippling.mjs';
// v1.82.0 — NoDesk board-wide remote RSS feed.
import { nodeskAdapter } from './adapters/nodesk.mjs';
// v1.87.0 — 4 new zero-auth providers.
import { getonbrdAdapter } from './adapters/getonbrd.mjs';
import { amazonAdapter } from './adapters/amazon.mjs';
import { avatureAdapter } from './adapters/avature.mjs';
import { successfactorsAdapter } from './adapters/successfactors.mjs';
// v1.271.21 — SAP SuccessFactors *classic* career sites
// (`career<N>.successfactors.(eu|com)/career?company=<ID>`) are a separate
// source from the RMK site above; its adapter must be tried first so the RMK
// one never claims those URLs.
import { successfactorsClassicAdapter } from './adapters/successfactors-classic.mjs';
// v1.97.0 — Dassault Systèmes zero-token
// provider (Exalead card-search XML), single-company, provider-selected.
import { dassaultAdapter } from './adapters/dassault.mjs';
import { beesiteAdapter } from './adapters/beesite.mjs';
import { higheredjobsAdapter } from './adapters/higheredjobs.mjs';
import { jibeapplyAdapter } from './adapters/jibeapply.mjs';
import { softgardenAdapter } from './adapters/softgarden.mjs';
// v1.118.0 — 9 new providers.
import { csodAdapter } from './adapters/csod.mjs';
import { phenomAdapter } from './adapters/phenom.mjs';
import { radancyAdapter } from './adapters/radancy.mjs';
import { deutschebahnAdapter } from './adapters/deutschebahn.mjs';
// v1.253.0 — parent parity: Dover (paginated DRF envelope, single-company ATS,
// `provider: dover` + a `https://app.dover.com/<Company>/careers/<uuid>` URL).
import { doverAdapter } from './adapters/dover.mjs';
// v1.253.0 — parent parity: Magneto365 (Colombia board, search-URL-driven),
// Computrabajo (LATAM country hosts, search-URL-driven) and BWI (single-company
// German careers site) — server-rendered HTML scrapers.
import { magnetoAdapter } from './adapters/magneto.mjs';
import { computrabajoAdapter } from './adapters/computrabajo.mjs';
import { bwiAdapter } from './adapters/bwi.mjs';
// v1.253.0 — parent parity: Google (server-rendered careers results, phrase
// queries, robots.txt-bounded first page), Kalibrr (SEA board aggregator,
// limit/offset JSON search) and Zoho Recruit (per-tenant ATS, hidden-input
// JSON board).
import { googleAdapter } from './adapters/google.mjs';
import { kalibrrAdapter } from './adapters/kalibrr.mjs';
import { zohoRecruitAdapter } from './adapters/zoho-recruit.mjs';
// v1.253.2 — parent parity: Paylocity (single-company ATS, `provider: paylocity`
// or a recruiting.paylocity.com /Recruiting/Jobs/All/<guid> board URL — the
// whole board arrives in one server-rendered window.pageData blob).
import { paylocityAdapter } from './adapters/paylocity.mjs';
import { tkmsAdapter } from './adapters/tkms.mjs';
import { hecklerkochAdapter } from './adapters/hecklerkoch.mjs';
import { rheinmetallAdapter } from './adapters/rheinmetall.mjs';
import { larajobsAdapter } from './adapters/larajobs.mjs';
import { senjobAdapter } from './adapters/senjob.mjs';
import { youratorAdapter } from './adapters/yourator.mjs';
import { jobbankcaAdapter } from './adapters/jobbankca.mjs';
import { mycareersfutureAdapter } from './adapters/mycareersfuture.mjs';
// v1.119.0 — Chinese tech boards, zero-auth
// public JSON APIs, host-detected or explicit `provider:`.
import { meituanAdapter } from './adapters/meituan.mjs';
import { tencentAdapter } from './adapters/tencent.mjs';
// v1.123.0 — Oracle Recruiting Cloud (ORC) per-tenant
// ATS, zero-auth JSON API, host-detected (*.fa[.<region>][.ocs].oraclecloud.com)
// or explicit `provider: oraclecloud`.
import { oraclecloudAdapter } from './adapters/oraclecloud.mjs';
// v1.124.0 — wttj + agenticjobs are
// board-wide feeds (provider-selected); jobvite + gem are per-tenant ATS
// (host-detected or explicit `provider:`); alibaba is a single-company
// careers JSON API (meituan/tencent pattern). All zero-auth.
import { wttjAdapter } from './adapters/wttj.mjs';
import { agenticjobsAdapter } from './adapters/agenticjobs.mjs';
import { jobviteAdapter } from './adapters/jobvite.mjs';
import { gemAdapter } from './adapters/gem.mjs';
import { alibabaAdapter } from './adapters/alibaba.mjs';
// v1.127.0 — 3 new sources.
import { flowxtraAdapter } from './adapters/flowxtra.mjs';
import { vdabAdapter } from './adapters/vdab.mjs';
import { icimsAdapter } from './adapters/icims.mjs';
// v1.130.0 — 2 new sources.
import { a16zSpeedrunTalentAdapter } from './adapters/a16z-speedrun-talent.mjs';
import { cryptocurrencyjobsAdapter } from './adapters/cryptocurrencyjobs.mjs';
import { manfredAdapter } from './adapters/manfred.mjs';
import { pageupAdapter } from './adapters/pageup.mjs';
// v1.135.0 — 5 new zero-auth sources.
import { joinAdapter } from './adapters/join.mjs';
import { joinupAdapter } from './adapters/joinup.mjs';
import { getroAdapter } from './adapters/getro.mjs';
import { considerAdapter } from './adapters/consider.mjs';
import { remotliAdapter } from './adapters/remotli.mjs';
// v1.136.0 — Eightfold AI boards.
import { eightfoldAdapter } from './adapters/eightfold.mjs';
// v1.219.0 — Torre (search.torre.co opportunity search — LatAm-heavy remote board).
import { torreAdapter } from './adapters/torre.mjs';
// v1.226.0 — Vietnamese sources (ITviec + CareerViet).
import { itviecAdapter } from './adapters/itviec.mjs';
import { telegramAdapter } from './adapters/telegram.mjs';
import { careervietAdapter } from './adapters/careerviet.mjs';
import { pythonorgAdapter } from './adapters/pythonorg.mjs';
import { generalistWorldAdapter } from './adapters/generalist-world.mjs';
import { builtinAdapter } from './adapters/builtin.mjs';
import { collageAdapter } from './adapters/collage.mjs';
import { feishuJobsAdapter } from './adapters/feishu-jobs.mjs';
import { garenaAdapter } from './adapters/garena.mjs';
import { telegramChannelAdapter } from './adapters/telegram-channel.mjs';
import { mokahrAdapter } from './adapters/mokahr.mjs';
import { eployAdapter } from './adapters/eploy.mjs';
import { hiringroomAdapter } from './adapters/hiringroom.mjs';
import { peoplesoftAdapter } from './adapters/peoplesoft.mjs';
import { prevueapsAdapter } from './adapters/prevueaps.mjs';
import { applitrackAdapter } from './adapters/applitrack.mjs';
import { neogovAdapter } from './adapters/neogov.mjs';
import { occAdapter } from './adapters/occ.mjs';
import { redroverAdapter } from './adapters/redrover.mjs';
import { schoolspringAdapter } from './adapters/schoolspring.mjs';
import { adpWorkforcenowAdapter } from './adapters/adp-workforcenow.mjs';
import { gupyAdapter } from './adapters/gupy.mjs';
import { jazzhrAdapter } from './adapters/jazzhr.mjs';
import { startupJobsAdapter } from './adapters/startup-jobs.mjs';
import { taleoAdapter } from './adapters/taleo.mjs';
import { ultiproAdapter } from './adapters/ultipro.mjs';
// v1.253.0 — parent parity: Platsbanken (Sweden's national board via the
// JobTech JobSearch API, keyword-scoped — the API stops serving past offset
// 2000, so each keyword gets its own window) and Tech in Asia (the jobs UI's
// own Algolia index; credentials discovered fresh per run from the site
// build). Both board-wide, explicit `provider:` only.
import { platsbankenAdapter } from './adapters/platsbanken.mjs';
import { techinasiaAdapter } from './adapters/techinasia.mjs';
// Upstream #6131 — Trakstar Hire (formerly Recruiterbox; per-tenant ATS,
// host-detected <client>.hire.trakstar.com / <client>.recruiterbox.com or
// explicit `provider: trakstar`; no-auth Frontend API, 100 openings/page).
import { trakstarAdapter } from './adapters/trakstar.mjs';
import { aldiNordAdapter } from './adapters/aldi-nord.mjs';
import { hibobAdapter } from './adapters/hibob.mjs';
import { hirehiveAdapter } from './adapters/hirehive.mjs';
import { factorialAdapter } from './adapters/factorial.mjs';
import { polymerAdapter } from './adapters/polymer.mjs';
import { remoteComAdapter } from './adapters/remote-com.mjs';
// CAR-184 — parent parity: Deel (multi-tenant job board jobs.deel.com/<slug>,
// exact-host detected; the landing page's Next.js flight payload carries the
// whole inventory in one request).
import { deelAdapter } from './adapters/deel.mjs';
import { applicantproAdapter } from './adapters/applicantpro.mjs';
import { darwinboxAdapter } from './adapters/darwinbox.mjs';
import { germantechjobsAdapter } from './adapters/germantechjobs.mjs';
import { kekaAdapter } from './adapters/keka.mjs';
import { appleAdapter } from './adapters/apple.mjs';
import { bulldogjobAdapter } from './adapters/bulldogjob.mjs';
// CAR-254 — parent parity: TurboHire (single-company ATS,
// <tenant>.turbohire.co; the careers page's three anonymous API requests,
// org id cached per tenant).
import { turbohireAdapter } from './adapters/turbohire.mjs';
// CAR-254 — parent parity: ADP Recruiting Management "myjobs" career sites
// (myjobs.adp.com/{site}/cx/...; orgoid header resolved from the site slug,
// $top/$skip walk, opt-in detail enrichment).
import { adpMyjobsAdapter } from './adapters/adp-myjobs.mjs';
// CAR-254 — parent parity: generic employer job sitemap (provider: sitemap;
// a sitemaps.org 0.9 sitemap from any public https employer host, gated by
// the site's robots.txt).
import { sitemapAdapter } from './adapters/sitemap.mjs';
import { bizneoAdapter } from './adapters/bizneo.mjs';
// CAR-310 (parent #7319) — Goldman Sachs careers site (per-company, exact
// higher.gs.com host; explicit `provider: goldman` or https careers_url).
import { goldmanAdapter } from './adapters/goldman.mjs';
// CAR-311 (parent #7731) — Paycom (per-company ATS, exact
// www.paycomonline.net host + /portal/<clientKey>/ path; explicit
// `provider: paycom` with client_key).
import { paycomAdapter } from './adapters/paycom.mjs';
// CAR-312 (parent #7126) — CareerPuck per-company job boards
// (app.careerpuck.com/job-board/<permalink>; explicit `provider: careerpuck`).
import { careerpuckAdapter } from './adapters/careerpuck.mjs';
// CAR-314 (parent #7335) — Viterbit career sites on the employer's own domain
// (explicit `provider: viterbit` + careers_url only; one server-rendered home page).
import { viterbitAdapter } from './adapters/viterbit.mjs';
// CAR-315 (parent #7768) — Jobindex (Denmark) board-wide RSS twin of a
// Jobindex search (explicit `provider: jobindex` or a www.jobindex.dk URL).
import { jobindexAdapter } from './adapters/jobindex.mjs';
// Parent #9280 — it-jobbank (Denmark) board-wide RSS twin of an it-jobbank
// search (explicit `provider: itjobbank` or a www.it-jobbank.dk URL).
import { itjobbankAdapter } from './adapters/itjobbank.mjs';
// Parent #8736 — d.vinci per-tenant ATS (<tenant>.dvinci-hr.com auto-detected,
// or explicit `provider: dvinci` for a tenant on its own domain).
import { dvinciAdapter } from './adapters/dvinci.mjs';
// Upstream #10697 — PeopleAdmin per-tenant ATS (<tenant>.peopleadmin.com/.ca
// auto-detected, or explicit `provider: peopleadmin` on a branded host).
import { peopleadminAdapter } from './adapters/peopleadmin.mjs';
// CAR-316 (parent #7291) — Kula per-tenant ATS (careers.kula.ai/<slug>, RSS 2.0 feed).
import { kulaAdapter } from './adapters/kula.mjs';
// CAR-319 (parent #7164) — Kariyer.net (Türkiye's largest job board; board-wide
// JSON gateway, explicit `provider: kariyer` or the /is-ilanlari listing URL).
import { kariyerAdapter } from './adapters/kariyer.mjs';
// CAR-320 (parent #7353) — Wellfound (global startup board; company pages by
// URL or the filtered board via `provider: wellfound` + a `wellfound:` block).
import { wellfoundAdapter } from './adapters/wellfound.mjs';
// CAR-317 (parent #7336) — VeloraHR per-company ATS (Spanish, public JSON API).
import { velorahrAdapter } from './adapters/velorahr.mjs';
// CAR-318 (parent #7811) — Talents Connect (JobShop) per-company ATS
// (explicit `provider: talents-connect`, careers_url on the employer's own domain).
import { talentsConnectAdapter } from './adapters/talents-connect.mjs';

export const ALL_ADAPTERS = [
  builtinAdapter,
  // v1.253.0 — parent parity: BWI (single-company German careers site,
  // provider- or www.bwi.de-selected; one fixed listing URL).
  bwiAdapter,
  collageAdapter,
  // v1.253.0 — parent parity: Computrabajo (LATAM board, one host per country,
  // search-URL-driven, tight 3-page/15-posting crawl caps).
  computrabajoAdapter,
  feishuJobsAdapter,
  garenaAdapter,
  // v1.253.0 — parent parity: Google (provider:/`google:`-selected; one
  // first-page request per phrase query, robots.txt-bounded).
  googleAdapter,
  // v1.253.2 — parent parity: Paylocity (single-company ATS — `provider:
  // paylocity` or a recruiting.paylocity.com board URL; ONE request per
  // board, the whole list in the page's window.pageData blob, max_jobs cap).
  paylocityAdapter,
  telegramChannelAdapter,
  // v1.253.0 — parent parity: Magneto365 (Colombia board, search-URL-driven,
  // max_pages/max_jobs caps).
  magnetoAdapter,
  // v1.253.0 — parent parity: Kalibrr (SEA board aggregator, `provider:`
  // selected only; limit/offset JSON search, `count`-driven walk).
  kalibrrAdapter,
  mokahrAdapter,
  greenhouseAdapter,
  ashbyAdapter,
  // v1.253.0 — Atlassian: one fixed JSON feed (www.atlassian.com), whole board
  // per request, `provider: atlassian` only.
  atlassianAdapter,
  // CAR-306 (parent #7337) — Bolt's branded careers site, `provider: bolt` only.
  boltAdapter,
  leverAdapter,
  workableAdapter,
  smartRecruitersAdapter,
  workdayAdapter,
  rssAdapter,
  remoteokAdapter,
  remotiveAdapter,
  workingNomadsAdapter,
  ibmAdapter,
  arbeitsagenturAdapter,
  glintsAdapter,
  jobstreetAdapter,
  // v1.76.0 — Per-tenant ATS detected by careers_url host
  // (or explicit `provider:`). Order after the URL-detected ATS above is safe:
  // each matches a distinct host, so resolveAdapter never mis-routes.
  bamboohrAdapter,
  breezyAdapter,
  // CAR-308 (parent #7276) — per-tenant Brazilian ATS, auto-detected from a
  // <tenant>.inhire.app host (or explicit `provider: inhire`).
  inhireAdapter,
  comeetAdapter,
  personioAdapter,
  recruiteeAdapter,
  rexxAdapter,
  solidjobsAdapter,
  // v1.79.0 — Board-wide remote RSS aggregator,
  // provider-selected (like RemoteOK / Remotive / Working Nomads).
  weworkremotelyAdapter,
  // v1.80.0 — per-tenant ATS, auto-detected from a <slug>.teamtailor.com host.
  teamtailorAdapter,
  // CAR-307 (parent #7060) — per-tenant French ATS, auto-detected from a
  // <tenant>.taleez.com host (or explicit `provider: taleez`).
  taleezAdapter,
  // CAR-257 (parent parity, #6685) — Tes, UK and international teaching jobs,
  // board-wide via provider: tes.
  tesAdapter,
  // CAR-258 (parent parity, upstream PR #6790) — Lumesse TalentLink
  // (Cornerstone) "FO widget" career sites on <tenant>.recruitmentplatform.com
  // (explicit provider: talentlink for branded employer domains).
  talentlinkAdapter,
  // v1.81.0 — 13 new job-board providers.
  // Board-wide public APIs, provider-selected (like RemoteOK / Remotive):
  thehubAdapter,
  thejobsapiAdapter,
  arbeitnowAdapter,
  himalayasAdapter,
  jobicyAdapter,
  landingjobsAdapter,
  fourDayWeekAdapter,
  themuseAdapter,
  jobspressoAdapter,
  hackernewsAdapter,
  // Poland boards — host-detected (justjoin.it / nofluffjobs.com) or provider-selected.
  justjoinAdapter,
  nofluffjobsAdapter,
  // Per-tenant ATS — auto-detected from careers_url host (pinpointhq.com / ats.rippling.com).
  pinpointAdapter,
  ripplingAdapter,
  // v1.82.0 — board-wide remote RSS feed, provider-selected (like We Work Remotely).
  nodeskAdapter,
  // v1.87.0 — getonbrd is a board-wide public
  // JSON:API (provider-selected); amazon / avature / successfactors are per-tenant
  // ATS endpoints (host-detected or explicit `provider:`), all zero-auth.
  getonbrdAdapter,
  amazonAdapter,
  avatureAdapter,
  successfactorsClassicAdapter,
  successfactorsAdapter,
  // v1.97.0 — Dassault Systèmes, single global Exalead
  // endpoint, provider-selected (`provider: dassault`) or 3ds.com host-detected.
  dassaultAdapter,
  // v1.117.0 — beesite / jibeapply / softgarden are
  // per-tenant ATS endpoints (host-detected or explicit `provider:`);
  // higheredjobs is a board-wide RSS feed (provider-selected). All zero-auth.
  beesiteAdapter,
  higheredjobsAdapter,
  jibeapplyAdapter,
  softgardenAdapter,
  // v1.118.0 — csod (Cornerstone) / phenom /
  // are per-tenant ATS (host-detected or explicit `provider:`); radancy is
  // provider-selected only (branded hosts carry no vendor token); deutschebahn /
  // tkms / hecklerkoch / rheinmetall are single-company careers sites
  // (host-detected or provider-selected); larajobs + senjob (the
  // first African board, Senegal) are board-wide feeds, provider-selected. All
  // zero-auth.
  csodAdapter,
  phenomAdapter,
  radancyAdapter,
  deutschebahnAdapter,
  // v1.253.0 — Dover: `provider: dover` + an app.dover.com careers/<uuid> URL;
  // DRF pagination, max_pages (cap 20).
  doverAdapter,
  tkmsAdapter,
  hecklerkochAdapter,
  rheinmetallAdapter,
  larajobsAdapter,
  senjobAdapter,
  youratorAdapter,
  jobbankcaAdapter,
  mycareersfutureAdapter,
  torreAdapter,
  // v1.119.0 — meituan (zhaopin.meituan.com)
  // and tencent (careers.tencent.com) are single-company Chinese tech boards
  // with public JSON APIs — host-detected or explicit `provider:`, zero-auth,
  // keyword-driven pagination config via the company entry.
  meituanAdapter,
  tencentAdapter,
  // v1.123.0 — Oracle Recruiting Cloud (ORC).
  // Per-tenant Fusion Candidate Experience host, distinct host pattern, so
  // ordering after the other host-detected ATS is safe.
  oraclecloudAdapter,
  // v1.124.0 — see imports above.
  wttjAdapter,
  agenticjobsAdapter,
  jobviteAdapter,
  gemAdapter,
  alibabaAdapter,
  flowxtraAdapter,
  vdabAdapter,
  icimsAdapter,
  a16zSpeedrunTalentAdapter,
  cryptocurrencyjobsAdapter,
  manfredAdapter,
  pageupAdapter,
  joinAdapter,
  joinupAdapter,
  getroAdapter,
  considerAdapter,
  remotliAdapter,
  eightfoldAdapter,
  itviecAdapter,
  telegramAdapter,
  careervietAdapter,
  pythonorgAdapter,
  generalistWorldAdapter,
  // v1.238.0 — parent parity: eploy (explicit `provider:` only — branded hosts),
  // hiringroom (*.hiringroom.com), peoplesoft (Candidate Gateway path on a
  // branded host), prevueaps (*.prevueaps.ca). Distinct match rules, so
  // appending is safe.
  eployAdapter,
  hiringroomAdapter,
  peoplesoftAdapter,
  prevueapsAdapter,
  // v1.239.0 — parent parity: K-12 / public-sector boards applitrack
  // (applitrack.com/<slug>), neogov (schooljobs.com / governmentjobs.com),
  // redrover (jobs.redroverk12.com/org/<id>), schoolspring (<district>.schoolspring.com),
  // plus occ (OCC Mundial — explicit `provider:` only). Distinct hosts, so appending is safe.
  applitrackAdapter,
  neogovAdapter,
  occAdapter,
  redroverAdapter,
  schoolspringAdapter,
  // v1.240.0 — parent parity: adp-workforcenow, gupy, jazzhr, startup-jobs, taleo,
  // ultipro. Each matches an explicit `provider:` or its own pinned host.
  adpWorkforcenowAdapter,
  gupyAdapter,
  jazzhrAdapter,
  startupJobsAdapter,
  taleoAdapter,
  ultiproAdapter,
  // v1.253.0 — parent parity: Zoho Recruit (per-tenant ATS, host-detected
  // <tenant>.zohorecruit.com or `provider: zoho-recruit`; hidden-input JSON
  // board on the fixed /jobs/Careers path).
  zohoRecruitAdapter,
  // v1.253.0 — parent parity: Platsbanken (Sweden's national board, keyword-
  // scoped JobTech API, explicit `provider: platsbanken` only) and Tech in
  // Asia (Algolia job_postings index, explicit `provider: techinasia` only).
  platsbankenAdapter,
  techinasiaAdapter,
  // Upstream #6131 — Trakstar Hire (formerly Recruiterbox). Per-tenant ATS,
  // host-detected <client>.hire.trakstar.com / <client>.recruiterbox.com or
  // explicit `provider: trakstar`; no-auth Frontend API at
  // jsapi.recruiterbox.com, 100 openings/page, max_pages cap (default 20,
  // max 50). Distinct hosts, so appending is safe.
  trakstarAdapter,
  // Deel (CAR-184) — host-detected jobs.deel.com/<slug> boards (Klarna et al.);
  // exact-host match only, one page request per board.
  deelAdapter,
  // Apple (parent #5496+#6196) — one board on jobs.apple.com; the SSR hydration
  // blob is read from the ordinary search route; entry-driven queries/teams axes.
  appleAdapter,
  // Bulldogjob (parent #6253) — Polish tech board bulldogjob.pl; __NEXT_DATA__
  // listing pages, filters in the path, explicit /page,N on every request.
  bulldogjobAdapter,
  // ApplicantPro / isolved TA (parent #6252) — tenant.applicantpro.com boards;
  // domainId off the bootstrap, opt-in JSON-LD detail enrichment.
  applicantproAdapter,
  // Darwinbox (parent #6416) — <tenant>.darwinbox.in alljobs JSON, id from the
  // careers URL, paginated POST walk.
  darwinboxAdapter,
  // GermanTechJobs (parent #6346) — board-wide RSS at germantechjobs.de/rss;
  // explicit provider selection only.
  germantechjobsAdapter,
  // Keka (parent #6199) — <tenant>.keka.com embed-jobs feed; identifier off
  // the careers shell, redirect:'manual' tenant probe.
  kekaAdapter,
  // Parent #6529 — ALDI Nord (single-company provider, careers.albinord... the
  // parent's own host set; explicit `provider: aldi-nord` or a SITES host match).
  aldiNordAdapter,
  // Parent #6502 — HiBob (tenant boards <tenant>.careers.hibob.com, one
  // job-ad API request; explicit `provider: hibob` or host match).
  hibobAdapter,
  // Parent #6503 — HireHive (tenant boards <tenant>.hirehive.com, v2 jobs
  // API; explicit `provider: hirehive` or host match).
  hirehiveAdapter,
  // Parent #6394 — Factorial ATS (tenant careers sites on the factorial
  // domain family; CSP-derived allowlist, host rewrite on read).
  factorialAdapter,
  // Parent #6128 — Polymer Hire (careers API walk; RAW-length stops +
  // covering-count guard against the demo tenant's lying total).
  polymerAdapter,
  // Parent #6392 — Remote's own ATS (apply.remote.com; fixed endpoint,
  // closed/not-accepting rows drop).
  remoteComAdapter,
  // CAR-254 (parent #6712) — TurboHire (single-company ATS,
  // <tenant>.turbohire.co; explicit `provider: turbohire` or host match).
  turbohireAdapter,
  // CAR-254 (parent #6678) — ADP Recruiting Management "myjobs" career
  // sites (myjobs.adp.com/{site}/cx/...; explicit `provider: adp-myjobs`
  // or first-path-segment site match).
  adpMyjobsAdapter,
  // CAR-254 (parent #6631) — generic employer job sitemap (explicit
  // `provider: sitemap` only; sitemaps.org 0.9 urlset/index walk,
  // robots.txt-gated).
  sitemapAdapter,
  // CAR-309 (parent #7687) — ITJobs board-wide RSS feed, explicit
  // `provider: itjobs` only (one fixed feed, no per-entry URL).
  itjobsAdapter,
  // CAR-310 (parent #7319) — Goldman Sachs careers search GraphQL (per-company,
  // explicit `provider: goldman` or an https careers_url on higher.gs.com).
  goldmanAdapter,
  // CAR-311 (parent #7731) — Paycom (per-company ATS, anonymous JWT off the
  // career page then a search POST; explicit `provider: paycom` or a
  // www.paycomonline.net /portal/<clientKey>/ URL).
  paycomAdapter,
  // CAR-312 (parent #7126) — CareerPuck (per-company job boards at
  // app.careerpuck.com/job-board/<permalink>, one public JSON board read;
  // explicit `provider: careerpuck` or a board URL).
  careerpuckAdapter,
  // CAR-313 (parent #7334) — Bizneo HR career sites (explicit `provider:`
  // bizneo only; boards live on the employer's own domain, /jobs?page=N walk).
  bizneoAdapter,
  // CAR-314 (parent #7335) — Viterbit careers sites (explicit `provider:
  // viterbit` + careers_url; one server-rendered home page, own domain only).
  viterbitAdapter,
  // CAR-315 (parent #7768) — Jobindex (Denmark) board-wide RSS twin of a
  // Jobindex search (explicit `provider: jobindex` or a www.jobindex.dk URL).
  jobindexAdapter,
  // CAR-316 (parent #7291) — Kula (per-company ATS on careers.kula.ai/<slug>;
  // explicit `provider: kula` or a tenant URL, one zero-auth RSS 2.0 feed).
  kulaAdapter,
  // CAR-317 (parent #7336) — VeloraHR (per-company ATS on
  // <tenant>.career.velorahr.com/<slug>-<siteId>, public offers JSON API).
  velorahrAdapter,
  // CAR-318 (parent #7811) — Talents Connect (JobShop) per-company ATS
  // (explicit `provider: talents-connect`, own-domain shop page read + Typesense search).
  talentsConnectAdapter,
  // CAR-319 (parent #7164) — Kariyer.net (Türkiye board-wide JSON gateway,
  // explicit `provider: kariyer` or the /is-ilanlari listing URL).
  kariyerAdapter,
  // CAR-320 (parent #7353) — Wellfound (company pages or the filtered board
  // via `provider: wellfound` + a `wellfound:` block).
  wellfoundAdapter,
  // Parent #9280 — it-jobbank (Denmark) board-wide RSS twin of an it-jobbank
  // search (explicit `provider: itjobbank` or a www.it-jobbank.dk URL).
  itjobbankAdapter,
  // Parent #8736 — d.vinci per-tenant ATS (one public jobPublication/list.json
  // feed per tenant; <tenant>.dvinci-hr.com auto-detected or `provider: dvinci`).
  dvinciAdapter,
  // Upstream #10697 — PeopleAdmin per-tenant ATS (one public Atom feed per
  // tenant; <tenant>.peopleadmin.com/.ca auto-detected or `provider: peopleadmin`).
  peopleadminAdapter,
];
/**
 * Find the adapter that handles a given company entry. Returns
 * `{ adapter, endpoint }` or `null` when no adapter matches.
 *
 * An adapter whose matches()/buildEndpoint() THROWS (a misconfigured entry the
 * source-level guard refuses) counts as no match: the loop moves on to the next
 * adapter, and `onError(adapter, error)` lets the caller record it against that
 * one company. Without the catch a single bad entry aborted the whole scan.
 * A non-string endpoint is no endpoint, per the `string | null` contract.
 * @param {object} company
 * @param {(adapter: object, error: Error) => void} [onError]
 */
export function resolveAdapter(company, onError) {
  for (const a of ALL_ADAPTERS) {
    try {
      if (!a.matches(company)) continue;
      const endpoint = a.buildEndpoint(company);
      if (typeof endpoint === 'string' && endpoint) return { adapter: a, endpoint };
    } catch (e) {
      if (typeof onError === 'function') onError(a, e);
    }
  }
  return null;
}

/** Returns the adapter id used by detection — for compat with existing FETCHERS map. */
export function adapterIds() {
  return ALL_ADAPTERS.map((a) => a.id);
}
