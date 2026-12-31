/**
 * Scan routes — in-process portal scanners + last-scan accessor.
 *
 * Routes registered:
 *   GET /api/stream/scan?source=ats|regional|both  — consolidated SSE entrypoint
 *   GET /api/scan/regional/config — current russian_portals: config
 *   GET /api/scan-results       — latest run snapshot from data/last-scan.json
 *                                 (rows annotated with a title-fit band, see title-fit.mjs)
 *
 * F-018: v1.18.0 retires the legacy `/api/stream/scan-{en,ru}` aliases
 * (deprecated since v1.12.0, Sunset 2026-10-01 originally announced —
 * advanced for v1.18). Every consumer goes through the consolidated
 * `/api/stream/scan?source=ats|regional|both` endpoint. SSE shape and
 * event names are unchanged.
 *
 * NOTE: the buffered `scan.mjs` runner (POST /api/run/scan) lives in the
 * runners table inside index.mjs; it spawns the standalone scan.mjs and is
 * unrelated to these in-process routes.
 */
import { runRuScan, loadConfig as loadRuConfig } from '../ru-scanner.mjs';
import { runEnScan, loadLastScan, LAST_SCAN_PATH } from '../en-scanner.mjs';
import { getLastWorkdayFallback } from '../sources/workday.mjs';
import { SOURCES } from '../sources/registry.mjs';
import { PATHS } from '../paths.mjs';
import { statSync } from 'node:fs';
import { detectRepostsFromFile, DEFAULT_WINDOW_DAYS } from '../detect-reposts.mjs';
import { annotateSnapshotFit, loadProfileTargetRoles } from '../title-fit.mjs';
import { buildPagedScanResults, buildScanAggregatesResult, buildLiteScanResults } from '../scan-query.mjs';

// CAR-375 — a scan runs in-process across many slow adapters; the SSE stream
// can stay silent for tens of seconds between results. An idle reverse proxy
// or timeout layer then closes the connection, which the SPA reports as
// «✗ ATS error: connection lost» while the scan is still walking boards. A
// comment frame (`: keepalive`) every 15 s keeps the pipe warm; EventSource
// ignores comment frames. Env override exists for tests / operators with
// shorter proxy idle timeouts.
export const SSE_HEARTBEAT_MS = 15_000;
export function resolveSseHeartbeatMs(raw, fallback = SSE_HEARTBEAT_MS) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 10 ? Math.floor(parsed) : fallback;
}

/**
 * Open an SSE response with the standard headers used across this repo.
 * Returns a `send(event, data)` writer.
 */
function openSse(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  // SSE hygiene (mirrors auto-pipeline): a client that vanishes mid-scan must
  // not turn the next write into an uncaught error that takes the process down.
  res.on('error', () => { /* client vanished — nothing to do */ });
  const heartbeat = setInterval(() => {
    if (res.writableEnded || res.destroyed) return;
    try { res.write(': keepalive\n\n'); } catch { /* socket torn down */ }
  }, resolveSseHeartbeatMs(process.env.CAREER_OPS_SSE_HEARTBEAT_MS));
  heartbeat.unref?.();
  const stopHeartbeat = () => clearInterval(heartbeat);
  res.on('close', stopHeartbeat);
  res.on('finish', stopHeartbeat);
  return (event, data) => {
    if (res.writableEnded || res.destroyed) return;
    try {
      if (event) res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch { /* socket torn down between the guard and the write */ }
  };
}

/**
 * Single SSE driver for one scanner. The consolidated
 * `/api/stream/scan?source=` route uses this once for ats / regional,
 * twice for both. (v1.18.0 retired the legacy scan-{en,ru} aliases.)
 */
async function driveOne({ send, runner, label, query, signal, final = true }) {
  // One AbortController per REQUEST (owned by the route): a per-phase
  // controller attached its close listener after `close` had already fired
  // for phase 2, so a disconnect during phase 1 never aborted phase 2.
  if (signal.aborted) return { ok: false, aborted: true };
  send('start', {
    script: label,
    writeFiles: query.dryRun !== '1',
    companyName: query.company ? String(query.company) : undefined,
  });
  const isAborted = () => signal.aborted;
  try {
    const result = await runner({
      writeFiles: query.dryRun !== '1',
      companyName: query.company ? String(query.company) : undefined,
      // v1.80.0 — optional per-source cap (EN scanner; ru-scanner ignores it).
      maxPerSource: query.maxPerSource ? Number(query.maxPerSource) : 0,
      signal,
      onLog: (stream, line) => { if (!isAborted()) send('log', { stream, line }); },
      onProgress: (done, total) => { if (!isAborted()) send('progress', { done, total }); },
    });
    // v1.29.2 — `final` lets the consumer know whether MORE phases follow.
    // The SSE client in public/js/api.js auto-closes the EventSource on
    // `done` only when `final !== false`. Pre-v1.29.2 the client closed on
    // the FIRST `done` of `source=both`, terminating the stream before the
    // regional phase could fire — that's the user-reported bug ("ATS
    // scanned but no Russian sites").
    if (isAborted()) return { ok: false, aborted: true };
    send('done', { code: 0, counts: result.counts, errors: result.errors.length, final });
    return { ok: true, result };
  } catch (err) {
    if (!isAborted()) send('error', { message: err && err.message });
    return { ok: false };
  }
}

/** Test hook: the scanner functions the route drives (swap in stubs). */
export const __scanRunners = { en: runEnScan, ru: runRuScan };

// One scan at a time per process. Each /api/stream/scan request runs the full
// scanner in-process; two at once (the hourly timer plus a click, or two tabs)
// doubled memory and CPU, raced on last-scan.json, and on the production box
// took the viewer down (Caddy 502s, one restart) during a remote regression.
// A second request now gets an SSE `error` with code SCAN_BUSY instead.
let activeScan = null; // { startedAt, source } while a scan runs

/** Test hook: claim / release the slot without running a scan. */
export const __scanSlot = {
  get active() { return activeScan; },
  claim(source = 'test') { activeScan = { startedAt: new Date().toISOString(), source }; },
  release() { activeScan = null; },
};

// Wire-weight (2026-11-12): a row's `description` is capped at the same
// 4000 chars the SPA slices it to (scan/runner.js) — the client renders
// byte-identical content while the wire stops carrying the tail. Prod
// measured 3.77 MB per bare snapshot; descriptions were most of it.
const DESCRIPTION_WIRE_CAP = 4000;
function capRowDescription(job) {
  if (typeof job?.description !== 'string' || job.description.length <= DESCRIPTION_WIRE_CAP) return job;
  return { ...job, description: job.description.slice(0, DESCRIPTION_WIRE_CAP) };
}
function capSnapshotDescriptions(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot;
  const out = { ...snapshot };
  for (const region of ['en', 'ru']) {
    const r = snapshot[region];
    if (!r || typeof r !== 'object') continue;
    out[region] = {
      ...r,
      filtered: (r.filtered || []).map(capRowDescription),
      fresh: (r.fresh || []).map(capRowDescription),
    };
  }
  return out;
}

// Heap (2026-12-06): every /api/scan-results call re-read and JSON.parse'd the whole
// data/last-scan.json — full, uncapped descriptions — then built a fit-annotated copy
// and a capped copy of it. On the 1 GB production box (V8 old space 448 MB) a remote
// regression that mounts #/scan and #/map from four browser contexts at once stacked
// those transient copies until the process died: "JavaScript heap out of memory" at
// 13:12 on 2026-12-05, inside run 47523493499, and Caddy answered 502 on every route
// until systemd restarted it. The served snapshot is now built once per change of
// last-scan.json or config/profile.yml (the fit band's input) and kept CAPPED — the
// uncapped parse is garbage as soon as it is built. Both modes read the same object:
// the paged mode only searches title/company/location and caps what it returns anyway.
let snapshotMemo = { key: null, snapshot: null };
const statKey = (file) => {
  try { const st = statSync(file); return `${st.mtimeMs}:${st.size}`; } catch { return 'absent'; }
};
function servedSnapshot() {
  const key = `${statKey(LAST_SCAN_PATH)}|${statKey(PATHS.profile)}`;
  if (snapshotMemo.key === key && key !== 'absent|absent') return snapshotMemo.snapshot;
  const snapshot = capSnapshotDescriptions(annotateSnapshotFit(loadLastScan(), loadProfileTargetRoles()));
  snapshotMemo = { key, snapshot };
  return snapshot;
}
/** Test hook: forget the memoized snapshot. */
export const __scanSnapshotMemo = { reset() { snapshotMemo = { key: null, snapshot: null }; } };

export function registerScanRoutes(app) {
  // ─── F-018 LITE — consolidated entrypoint ───
  // GET /api/stream/scan?source=ats|regional|both[&dryRun=1][&company=Acme]
  // Default source=both runs ATS first, then regional, in one SSE
  // connection. New SPA code should use this; the two legacy endpoints
  // below stay for backwards compat.
  app.get('/api/stream/scan', async (req, res) => {
    const source = String(req.query.source || 'both').toLowerCase();
    const send = openSse(res);
    if (activeScan) {
      send('error', {
        code: 'SCAN_BUSY',
        message: `a scan is already running (started ${activeScan.startedAt}); wait for it to finish`,
        startedAt: activeScan.startedAt,
      });
      return res.end();
    }
    activeScan = { startedAt: new Date().toISOString(), source };
    const ctrl = new AbortController();
    res.on('close', () => ctrl.abort());
    const signal = ctrl.signal;
    try {
    if (source === 'ats') {
      await driveOne({ send, runner: __scanRunners.en, label: 'en-scanner', query: req.query, signal });
    } else if (source === 'regional') {
      await driveOne({ send, runner: __scanRunners.ru, label: 'ru-scanner', query: req.query, signal });
    } else if (source === 'both' || source === '') {
      // v1.29.2 — first phase's `done` carries `final: false` so the SSE
      // client keeps the EventSource open for the regional phase.
      const a = await driveOne({ send, runner: __scanRunners.en, label: 'en-scanner', query: req.query, signal, final: false });
      // Stop / disconnect during the ATS phase must not start the regional
      // one (it would write files and hold the slot -> SCAN_BUSY).
      if (a.ok && !signal.aborted && !res.destroyed && !res.writableEnded) {
        await driveOne({ send, runner: __scanRunners.ru, label: 'ru-scanner', query: req.query, signal, final: true });
      }
    } else {
      send('error', { message: `unknown source "${source}" (expected: ats | regional | both)` });
    }
    } finally {
      activeScan = null;
    }
    if (!res.writableEnded) res.end();
  });

  // v1.18.0 — legacy /api/stream/scan-{en,ru} aliases removed. Any
  // external integration on the old paths receives 404; the consolidated
  // /api/stream/scan?source=ats|regional|both above is the single way in.
  // Sunset header had been live since v1.15.0 (RFC 8594) — the migration
  // window is now closed.

  // v1.20.0 — sunset of /api/scan-ru/config alias completed.
  // Canonical regional-scanner config endpoint.
  app.get('/api/scan/regional/config', (_req, res) => {
    try {
      res.json(loadRuConfig());
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // v1.29.0 — canonical list of every source the scanner knows about.
  // The SPA's #/scan source-filter dropdown reads this on mount so adding
  // a new adapter = one entry in `server/lib/sources/registry.mjs`,
  // dropdown updates automatically. Cached for 60s upstream because the
  // list is effectively static per-deploy.
  app.get('/api/scan/sources', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ sources: SOURCES });
  });

  // ─── Repost / ghost-posting detection (v1.83.0, parent v1.15.0 parity) ───
  // Reads data/scan-history.tsv and flags company+role clusters re-listed under
  // different URLs within a rolling window. Read-only; never writes.
  //
  // Wire-weight (2026-11-12): the prod perf probe measured this endpoint at
  // 4.6 s / 2.97 MB per call — the clustering re-ran over the whole history
  // on EVERY #/scan mount. Memoized on the history's mtime+size+window: the
  // expensive pass runs once per history change, repeat reads serve the same
  // payload.
  const repostsMemo = new Map(); // `${mtimeMs}:${size}:${windowDays}` → clusters
  app.get('/api/scan/reposts', (req, res) => {
    const raw = parseInt(String(req.query.window || ''), 10);
    const windowDays = Number.isFinite(raw) ? Math.min(365, Math.max(7, raw)) : DEFAULT_WINDOW_DAYS;
    let clusters = [];
    let key = null;
    try {
      const st = statSync(PATHS.scanHistory);
      key = `${st.mtimeMs}:${st.size}:${windowDays}`;
      if (repostsMemo.has(key)) {
        clusters = repostsMemo.get(key);
      } else {
        clusters = detectRepostsFromFile(PATHS.scanHistory, windowDays);
        if (repostsMemo.size > 8) repostsMemo.clear(); // a handful of windows, no unbounded growth
        repostsMemo.set(key, clusters);
      }
    } catch {
      clusters = []; // fail-soft: a malformed history must not 500 the page
    }
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ windowDays, clusters });
  });

  // ─── Latest scan results (for table view in UI) ───
  //
  // Two modes on one route:
  //
  //   no query params  → the full snapshot, unchanged. The SPA's #/scan table
  //                      reads this and does its own client-side filtering.
  //   ?q= / ?region= / → a filtered, paged slice with a TOTAL count.
  //   ?limit= ?offset=
  //
  // The paged mode exists for API consumers that cannot hold the snapshot in
  // memory. The full response is ~2 MB (2837 regional + 278 EN rows), which
  // overflows an LLM agent's context — so the Telegram assistant, told to
  // "summarize the new on-target postings", was answering from a handful of
  // rows it had gathered elsewhere and reporting 9 matches where the snapshot
  // held 403. It could see the endpoint; it could not consume it.
  //
  // `total` is the count BEFORE paging, so an agent can answer "how many are
  // there?" honestly from one request even when it only renders `limit` rows.
  // CAR-380 — filter-chip aggregates without any result rows. The #/scan
  // filter bar used to compute these client-side over the whole 2.8–3.4 MB
  // snapshot; the same detectors now run server-side (scan-query.mjs).
  app.get('/api/scan-results/aggregates', (req, res) => {
    const snapshot = servedSnapshot();
    res.json({ ...buildScanAggregatesResult(snapshot, req.query), workdayFallback: getLastWorkdayFallback() });
  });

  app.get('/api/scan-results', (req, res) => {
    // v1.17.0 — surface lastWorkdayFallback so the SPA's Active
    // Companies card can render 🔒 chips for CAPTCHA-gated tenants.
    // Only the snapshot, not history — the scanner resets it on each
    // successful Workday fetch.
    // Free title-vs-profile fit band (parent #3260): annotation only — each
    // row gains `fit: {band, score}` when config/profile.yml names target
    // roles. Never filters, orders or changes a count; missing/invalid profile
    // → rows served untouched (no chips).
    const snapshot = servedSnapshot();
    // CAR-380 — lightweight snapshot for #/map and #/stats: same region keys,
    // no descriptions/snippets (the payload was 3.4 MB for rows the map only
    // places as pins and the stats only aggregate).
    if (req.query.view === 'lite' || req.query.view === 'map') {
      res.json({ ...buildLiteScanResults(snapshot), workdayFallback: getLastWorkdayFallback() });
      return;
    }
    // CAR-380 — server-side page/filter/sort mode (triggered by page/size).
    // The #/scan SPA reads one page + aggregates instead of the full snapshot.
    if (req.query.page !== undefined || req.query.size !== undefined || req.query.pageSize !== undefined) {
      res.json({ ...buildPagedScanResults(snapshot, req.query), workdayFallback: getLastWorkdayFallback() });
      return;
    }
    const q = String(req.query.q || '').trim();
    const region = String(req.query.region || '').trim().toLowerCase();
    const setName = String(req.query.set || 'filtered').trim().toLowerCase();
    const hasQuery = q || region || req.query.limit || req.query.offset || req.query.set;

    if (!hasQuery) {
      // Wire-weight (2026-11-12): the prod probe measured 3.77 MB per page
      // mount — rows carried full descriptions the SPA immediately slices
      // to 4000 chars (scan/runner.js). Cap server-side to the same bound:
      // the page renders byte-identical content, the wire stops carrying
      // the tail.
      res.json({ ...snapshot, workdayFallback: getLastWorkdayFallback() });
      return;
    }

    // `filtered` is everything that survived the scan's own filters; `fresh` is
    // only what was new on the last run. An agent asked "find all X" wants the
    // former — defaulting to `fresh` is what made the answer look empty.
    const wanted = setName === 'fresh' ? 'fresh' : 'filtered';
    const regions = region === 'ru' || region === 'en' ? [region] : ['en', 'ru'];
    const rows = [];
    for (const r of regions) {
      for (const job of (snapshot?.[r]?.[wanted] || [])) rows.push({ ...job, region: r });
    }

    // Case-insensitive substring over the fields a person would search by,
    // matched TERM BY TERM rather than as one phrase. Deliberately NOT the
    // scanner's title_filter: this is a lookup over results already kept, not a
    // second round of exclusion.
    //
    // Whole-phrase `.includes(q)` was the original shape and it under-reported
    // badly: "продакт менеджер" found 32 rows where 162 carry both words, and
    // an agent asked "find all X" quoted the 32 as the answer. A person typing
    // two words means both words, not that exact adjacency — word order and the
    // filler between them ("менеджер по продукту") are not something they
    // intended to pin.
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const matched = terms.length
      ? rows.filter((j) => {
          const hay = `${j.title || ''} ${j.company || ''} ${j.location || ''}`.toLowerCase();
          return terms.every((t) => hay.includes(t));
        })
      : rows;

    // `|| default` is wrong here: parseInt('0') is 0, which is falsy, so
    // ?limit=0 would silently become 50 instead of clamping to 1. Test for a
    // finite number, then clamp — the two are different questions.
    const rawLimit = parseInt(String(req.query.limit ?? ''), 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, rawLimit)) : 50;
    const rawOffset = parseInt(String(req.query.offset ?? ''), 10);
    const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 0;

    res.json({
      total: matched.length,
      returned: Math.min(limit, Math.max(0, matched.length - offset)),
      offset,
      limit,
      set: wanted,
      region: regions.join(','),
      query: q,
      rows: matched.slice(offset, offset + limit).map(capRowDescription),
    });
  });
}
