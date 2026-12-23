#!/usr/bin/env node
// The train's watchdog (CAR-367): the quota, and the rule that an infrastructure failure is
// not the task's attempt. The orchestrator imports the functions; the driver, which knows a
// cycle only by the bytes it added to the train's log, has the CLI:
//
//   node scripts/swarm/watchdog.mjs cycle --log <path> --offset <n> [--state <file>]
//
// See scripts/swarm/README.md, "The quota watchdog and the attempt rule".

import { closeSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const short = (s, n = 120) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);
const stripAnsi = (text) => String(text ?? '').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');

// A pause and a switch both hold for at least this long (SWARM_QUOTA_PAUSE_MIN overrides).
const PAUSE_MS = (Math.max(1, Number(process.env.SWARM_QUOTA_PAUSE_MIN) || 60)) * 60_000;
const PROBE_MS = 90_000;

// readNewBytes — the bytes a log gained since `offset`, and the offset they end at. The
// driver appends every cycle to ONE file, so a phrase anywhere before the offset belongs to
// an earlier cycle and is never read again. A file smaller than the offset was recreated:
// it is read from its start. One that cannot be opened is empty — never a throw.
export function readNewBytes(path, offset = 0) {
  let fd;
  try { fd = openSync(path, 'r'); } catch { return { text: '', offset: 0 }; }
  try {
    const size = fstatSync(fd).size;
    const from = Number.isInteger(offset) && offset >= 0 && offset <= size ? offset : 0;
    const bytes = Buffer.alloc(size - from);
    if (bytes.length) readSync(fd, bytes, 0, bytes.length, from);
    return { text: bytes.toString('utf8'), offset: size };
  } finally { closeSync(fd); }
}

// detectQuota — the exhaustion a worker's CLI reported, or null. `opencode run` streams tool
// output, so a worker that reads a test or a README about this watchdog prints the phrase
// without being out of quota: only the LAST line carrying `Error:` is the CLI's own verdict,
// and that line is judged for the phrases the issue names. `resetAt` is the instant the
// worker named ("Your limit will reset at 2026-12-11 05:38:17"), or null — never a guess.
const QUOTA_PHRASE = /usage limit reached|limit exhausted/i;
export function detectQuota(text) {
  const errors = stripAnsi(String(text ?? '')).split('\n').filter((line) => /\bError:/.test(line));
  const last = errors[errors.length - 1];
  if (!last || !QUOTA_PHRASE.test(last)) return null;
  const reset = last.match(/reset at (\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?)/i);
  return { phrase: last.match(QUOTA_PHRASE)[0], resetAt: reset ? reset[1].replace('T', ' ') : null };
}

// A full disk as Node reports it: the code and the POSIX text on one line. A test NAME that
// mentions the disk is not the error — a red run prints every name it has.
const DISK_FULL = /\bENOSPC\b[^\n]*no space left on device/i;

// classifyFailure — the class of an infrastructure failure by the words it is reported
// with, or null for a failure of the task:
//   quota       a worker's CLI reported an exhausted limit, or the orchestrator paused on it
//   tree        the working tree is not clean, or could not be reset to origin/main
//   head-drift  the orchestrator's HEAD sentinel refused the checkout
//   disk        a full disk
// An error raised through infraFailure() names its own class in its message.
export function classifyFailure(text) {
  const s = stripAnsi(String(text ?? ''));
  const own = s.match(/\binfra failure \(([\w-]+)\)/);
  if (own) return own[1];
  if (detectQuota(s)) return 'quota';
  if (/working tree (?:is not clean|could not be reset)|would be overwritten by checkout/.test(s)) return 'tree';
  if (/HEAD sentinel \(/.test(s)) return 'head-drift';
  if (DISK_FULL.test(s)) return 'disk';
  return null;
}

// gateInfra — whether a RED test gate failed on infrastructure. Of the classes above only a
// full disk can be the gate's own failure, so it is the only one read here.
export function gateInfra(text) {
  return DISK_FULL.test(stripAnsi(String(text ?? ''))) ? 'disk' : null;
}

// infraFailure — the error an infrastructure failure ends a cycle with: tagged, so the
// orchestrator tells it from a defect of the task and the log names its class.
export const INFRA_CODE = 'SWARM_INFRA';
export const infraFailure = (kind, message) => Object.assign(new Error(`infra failure (${kind}): ${message}`), { code: INFRA_CODE, kind });

// lastErrorLine — the cycle's last `SWARM ERROR:` line (the orchestrator's own word on how
// it ended, timestamp first), without the marker; '' when the segment carries none. A phrase
// quoted inside a worker's tail is not that line.
export function lastErrorLine(segment) {
  const lines = stripAnsi(String(segment ?? '')).split('\n').filter((line) => /^\[\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\] SWARM ERROR: /.test(line));
  return lines.length ? lines[lines.length - 1].replace(/^\[[^\]]*\] SWARM ERROR: /, '') : '';
}

// cycleVerdict — what a finished cycle's log segment says about its failure. The driver's
// rule follows: `return` — the attempt counter does not move, so no number of infrastructure
// failures brings a task to the parking limit or into the skip list; `spend` — the task's.
export function cycleVerdict(segment) {
  const last = lastErrorLine(segment);
  if (!last) return { verdict: 'ok', kind: null, attempt: 'none' };
  const kind = classifyFailure(last);
  return kind ? { verdict: 'infra', kind, attempt: 'return' } : { verdict: 'task', kind: null, attempt: 'spend' };
}

// quotaVerdict — switch or pause. A fallback is switched to ONLY when a probe confirmed it:
// the owner's fallback was dead through a whole incident without anyone noticing, so a
// configured-but-unconfirmed model pauses the train instead (no blind switching).
export function quotaVerdict({ model = null, fallback = '', probed = null } = {}) {
  if (!fallback) return { action: 'pause', reason: 'no fallback model is configured' };
  if (model === fallback) return { action: 'pause', reason: `the fallback ${fallback} is exhausted too` };
  if (!probed || !probed.ok) return { action: 'pause', reason: `the fallback ${fallback} was not confirmed available${probed && probed.why ? ` (${probed.why})` : ''}` };
  return { action: 'switch', model: fallback };
}

// pauseUntil — when a pause, or a switch away from the exhausted model, ends: the instant
// the worker named when it is later than the floor, else the floor. The zone of that instant
// is the provider's and is not known here — it is read as UTC and FLOORED by `pauseMs` from
// now, so a wrong zone costs one more dead cycle per pause, never the relaunch storm.
export function pauseUntil(hit, now, pauseMs = PAUSE_MS) {
  const floor = new Date(now + pauseMs);
  const reset = hit.resetAt ? new Date(`${hit.resetAt.replace(' ', 'T')}Z`) : null;
  return (reset && reset > floor ? reset : floor).toISOString();
}

// probeFallback — is the fallback alive? Available means a one-word probe on it came back:
// exit 0, the answer says OK, and the answer reports no exhaustion of its own. Anything
// else — a rejected key, an empty answer, a kill — is NOT available. `launch(prompt, model,
// timeoutMs)` is the worker launcher; the tests hand in a scripted one.
export const PROBE_PROMPT = 'Reply with exactly: OK';
export async function probeFallback(model, { launch } = {}) {
  let answer;
  try { answer = await launch(PROBE_PROMPT, model, PROBE_MS); } catch (e) { return { model, ok: false, why: short(e) }; }
  if (answer?.code !== 0) return { model, ok: false, why: answer?.code ? `exit ${answer.code}` : 'killed' };
  const text = String(answer.all ?? answer.out ?? '');
  if (detectQuota(text)) return { model, ok: false, why: 'exhausted' };
  return /\bOK\b/i.test(text) ? { model, ok: true, why: '' } : { model, ok: false, why: 'no answer' };
}

// handleQuota — the decision on one exhaustion, ready to persist: the verdict, the instant
// it holds until, and the state to save. The probe runs only when it can change something
// (a fallback exists and is not the model that just ran out).
export async function handleQuota({ hit, model = null, fallback = '', probe, now = Date.now(), pauseMs = PAUSE_MS }) {
  const probed = fallback && model !== fallback ? await probe(fallback) : null;
  const verdict = quotaVerdict({ model, fallback, probed });
  const until = pauseUntil(hit, now, pauseMs);
  const since = new Date(now).toISOString();
  if (verdict.action === 'switch') {
    return { action: 'switch', model: verdict.model, until, state: { model: verdict.model, switched: { model: verdict.model, until, since, reason: hit.phrase } } };
  }
  return { action: 'pause', reason: verdict.reason, until, state: { model: null, paused: { until, since, reason: verdict.reason, phrase: hit.phrase } } };
}

// quotaLine — the alert, as the cycle log and the babysitter read it.
export function quotaLine({ action, model, until, reason }, hit) {
  return action === 'switch'
    ? `SWARM QUOTA: ${hit.phrase} — switched to ${model} (probed OK) until ${until}`
    : `SWARM QUOTA: ${hit.phrase} — PAUSED until ${until}: ${reason}`;
}

// The watchdog's state — one JSON file the orchestrator and the CLI share:
//   paused   { until, since, reason, phrase }        no worker is started before `until`
//   switched { model, until, since, reason }         workers run on `model` until `until`
// Both lapse by their `until`; a missing or unreadable file is an empty state.
export function readQuotaState(file, now = Date.now()) {
  let raw;
  try { raw = JSON.parse(readFileSync(file, 'utf8')); } catch { return { model: null, paused: null }; }
  const live = (entry) => (entry && typeof entry.until === 'string' && new Date(entry.until).getTime() > now ? entry : null);
  const paused = live(raw?.paused);
  if (paused) return { model: null, paused: { until: paused.until, since: paused.since, reason: String(paused.reason ?? ''), phrase: String(paused.phrase ?? '') } };
  return { model: live(raw?.switched) ? String(raw.switched.model) : null, paused: null };
}

export function writeQuotaState(file, state) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(state)}\n`);
  return state;
}

// pauseRefusal — what a paused train answers any worker with, in the alert's own words. It
// holds inside a cycle too: the clerks that follow a pause (the issue returned to Todo, the
// failure reported) are workers — launched, each would die on the same quota and push the
// pause further out.
export const pauseRefusal = (paused) => infraFailure('quota', `paused until ${paused.until} — ${paused.reason} (${paused.phrase}); no worker is started`);

// guardedWorker — one LLM worker under the watchdog. `launch(prompt, model, timeoutMs)`
// runs it (model null = the CLI's default); `save` persists a new state and `say` prints
// the alert. A worker that exited non-zero after its CLI reported an exhausted limit is
// switched — once, to a fallback the probe confirmed — and the same work is launched on
// that model; without one the train is paused and the cycle stops as an infrastructure
// failure. A worker that finished, or was killed by its clock, is returned as it is: its
// output may quote the phrase while the CLI reported nothing.
export async function guardedWorker({ prompt, timeoutMs, state, fallback, launch, probe, now = Date.now(), save = () => {}, say = () => {} }) {
  if (state.paused) throw pauseRefusal(state.paused);
  let model = state.model || null;
  let r = await launch(prompt, model, timeoutMs);
  for (;;) {
    const hit = r.code > 0 ? detectQuota(r.all) : null;
    if (!hit) return r;
    const v = await handleQuota({ hit, model, fallback, probe, now });
    save(v.state);
    say(quotaLine(v, hit));
    if (v.action !== 'switch') throw infraFailure('quota', `${hit.phrase} — the train is paused until ${v.until}: ${v.reason}`);
    model = v.model;
    r = await launch(prompt, model, timeoutMs);
  }
}

// ---------- the CLI ----------

const USAGE = 'usage: watchdog.mjs cycle --log <path> --offset <bytes> [--state <file>]';

// The driver runs this after a cycle, with the offset it took before the cycle
// (`start=$(wc -c < "$LOG")`). Exit 3 = infrastructure (return the attempt), 0 otherwise.
// With --state a cycle that ran out of quota also pauses the train, in the file the next
// orchestrator reads before its pick. The CLI never switches to a fallback: a switch needs
// the probe, and the orchestrator makes it inside the cycle (guardedWorker), where the work
// can be relaunched on the new model.
async function cli(argv) {
  const arg = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : ''; };
  const [verb] = argv;
  const log = arg('--log');
  const offset = arg('--offset');
  if (verb !== 'cycle' || !log || !/^\d+$/.test(offset)) return { code: 64, out: USAGE };
  const { text } = readNewBytes(log, Number(offset));
  const { verdict, kind, attempt } = cycleVerdict(text);
  let out = `SWARM_CYCLE::${verdict}::${kind ?? '-'}::${attempt}`;
  if (kind === 'quota' && arg('--state')) {
    const pause = await handleQuota({ hit: detectQuota(lastErrorLine(text)), probe: async () => null });
    writeQuotaState(arg('--state'), pause.state);
    out += `\nSWARM_QUOTA::pause::until=${pause.until}`;
  }
  return { code: kind ? 3 : 0, out };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  cli(process.argv.slice(2)).then(
    (r) => { console.log(r.out); process.exit(r.code); },
    (e) => { console.error(`watchdog: ${e?.message ?? e}`); process.exit(1); },
  );
}
