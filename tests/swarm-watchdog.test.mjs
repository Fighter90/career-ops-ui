// The train's watchdog (CAR-367): the quota, and the rule "an infrastructure failure is not
// the task's attempt".
//
// Evidence, from the cycle logs of 2026-12-05…12-09 (.task-board/log): 3532 of 3578 cycles
// end with `SWARM ERROR: clerk failed:  > build · glm-5.4  Error: Weekly/Monthly Limit
// Exhausted. Your limit will reset at 2026-12-11 05:38:17` — about forty relaunches an hour
// for days, each a fresh orchestrator that asked the same exhausted clerk, and nothing
// paused the train or said so. And `git fetch … && git checkout -q --detach origin/main →
// 128` (cycle-1796558929939): the exit code was logged and the cycle went on to the pick.
//
// What is exercised: the offset reader on real files, the phrase detector on the line the
// worker CLI prints, the switch-or-pause verdict (a fallback is switched to only after a
// probe confirmed it — a dead fallback must not be learned the hard way twice), the guarded
// worker on a scripted launcher, the failure classes, and the orchestrator's wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as watchdog from '../scripts/swarm/watchdog.mjs';
import * as swarm from '../scripts/swarm/orchestrator.mjs';

const SCRIPT = new URL('../scripts/swarm/watchdog.mjs', import.meta.url).pathname;
const ORCHESTRATOR = new URL('../scripts/swarm/orchestrator.mjs', import.meta.url);
const README = new URL('../scripts/swarm/README.md', import.meta.url);

const tmp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-watchdog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

// What `opencode run` printed in every one of the 3532 dead cycles, ANSI codes included.
const CLI_ERROR = ' > build · glm-5.4  \x1b[91m\x1b[1mError: \x1b[0m\x1b[91mWeekly/Monthly Limit Exhausted. Your limit will reset at 2026-12-11 05:38:17';
// The cycle log of one dead cycle, as the orchestrator wrote it.
const DEAD_CYCLE = `[2026-12-09 16:32:49]   [clerk] tail: ${CLI_ERROR}\n[2026-12-09 16:32:49] SWARM ERROR: clerk failed: ${CLI_ERROR}\n`;
const ts = (time) => `[2026-12-09 ${time}]`;

// ── detection by offset ──

test('readNewBytes: only the bytes after the offset — and the offset moves to the end', (t) => {
  const log = join(tmp(t), 'cycle.log');
  writeFileSync(log, `${ts('16:31:17')} === task 1/1 ===\n`);
  const first = watchdog.readNewBytes(log, 0);
  assert.equal(first.text, `${ts('16:31:17')} === task 1/1 ===\n`);
  assert.equal(first.offset, statSync(log).size, 'the read ends where the file does');
  appendFileSync(log, `${ts('16:32:49')} SWARM ERROR: clerk failed: ${CLI_ERROR}\n`);
  const second = watchdog.readNewBytes(log, first.offset);
  assert.equal(second.text, `${ts('16:32:49')} SWARM ERROR: clerk failed: ${CLI_ERROR}\n`, 'only what was appended');
  assert.equal(second.offset, statSync(log).size);
  assert.deepEqual(watchdog.readNewBytes(log, second.offset), { text: '', offset: second.offset }, 'nothing new, nothing read');
});

test('readNewBytes: a file recreated smaller than the offset is read from its start; a missing file is empty and never throws', (t) => {
  const dir = tmp(t);
  const log = join(dir, 'swarm-run.log');
  writeFileSync(log, 'x'.repeat(500));
  const { offset } = watchdog.readNewBytes(log, 0);
  writeFileSync(log, `${ts('16:32:49')} SWARM ERROR: clerk failed: ${CLI_ERROR}\n`);
  assert.deepEqual(watchdog.readNewBytes(log, offset), { text: `${ts('16:32:49')} SWARM ERROR: clerk failed: ${CLI_ERROR}\n`, offset: statSync(log).size });
  assert.deepEqual(watchdog.readNewBytes(join(dir, 'absent.log'), 4096), { text: '', offset: 0 });
});

// The driver keeps ONE log for the whole train (`>> "$LOG"`), so it holds every old
// exhaustion line. A watchdog that read the file would pause forever on an old line; it
// judges only the bytes the cycle added.
test('the watchdog CLI judges a log by offset: an exhaustion BEFORE the offset is not this cycle’s', (t) => {
  const dir = tmp(t);
  const log = join(dir, 'swarm-run.log');
  const state = join(dir, 'quota-watchdog.json'); // never the repository's .task-board: that one pauses the real train
  writeFileSync(log, DEAD_CYCLE);
  const start = statSync(log).size; // the driver's `start=$(wc -c < "$LOG")` before a cycle
  appendFileSync(log, `${ts('17:00:00')} === task 1/1 ===\n${ts('17:40:00')} === DONE: CAR-1 shipped as v1.0.1 ===\n`);
  const clean = spawnSync(process.execPath, [SCRIPT, 'cycle', '--log', log, '--offset', String(start), '--state', state], { encoding: 'utf8' });
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.stdout.trim(), 'SWARM_CYCLE::ok::-::none', 'a clean cycle after the old line is ok');
  assert.equal(existsSync(state), false, 'and nothing was paused');
  const again = spawnSync(process.execPath, [SCRIPT, 'cycle', '--log', log, '--offset', '0', '--state', state], { encoding: 'utf8' });
  assert.equal(again.status, 3, 'the same file from offset 0 carries the exhaustion — infrastructure, the train is paused');
  assert.match(again.stdout, /^SWARM_CYCLE::infra::quota::return\nSWARM_QUOTA::pause::until=\d{4}-\d{2}-\d{2}T[\d:.]+Z\n$/);
});

test('detectQuota: the worker CLI’s own error line, as the cycle log carries it — ANSI codes included', () => {
  const hit = watchdog.detectQuota(CLI_ERROR);
  assert.equal(hit.phrase, 'Limit Exhausted');
  assert.equal(hit.resetAt, '2026-12-11 05:38:17', 'the reset instant the worker named');
  assert.deepEqual(watchdog.detectQuota(`SWARM ERROR: clerk failed: ${CLI_ERROR}`), hit, 'inside the orchestrator’s own error line');
  assert.equal(watchdog.detectQuota('\x1b[91m\x1b[1mError: \x1b[0mUsage limit reached. Your limit will reset at 2026-12-09 18:00:00').phrase, 'Usage limit reached', 'the other phrase the issue names');
  assert.deepEqual(watchdog.detectQuota('Error: Weekly/Monthly Limit Exhausted.'), { phrase: 'Limit Exhausted', resetAt: null }, 'no reset instant → none is invented');
});

// `opencode run` streams tool output: a worker that reads a test or a README about this
// watchdog prints the phrase without being out of quota. Only the LAST line carrying
// `Error:` is the CLI's own verdict — and a finished worker is not judged at all
// (guardedWorker below).
test('detectQuota: a phrase that is not the CLI’s last error line is not an exhaustion', () => {
  assert.equal(watchdog.detectQuota(`- it asserts "Error: ${'Weekly/Monthly Limit Exhausted'}" is detected\nError: Cannot connect to API: typo in the url or port?`), null, 'an echo, then the CLI’s real error');
  assert.equal(watchdog.detectQuota(`the fixture reads: ${'Usage limit reached'}\nDEV_SUMMARY:\nstatus: done`), null, 'the phrase without an error line is text');
  assert.equal(watchdog.detectQuota('Weekly/Monthly Limit Exhausted'), null);
  assert.equal(watchdog.detectQuota(''), null);
  assert.equal(watchdog.detectQuota(null), null);
});

// ── the verdict: no blind switching ──

test('quotaVerdict: a fallback is switched to only after a probe confirmed it — never because it is configured', () => {
  const fallback = 'openrouter/some-model';
  assert.deepEqual(watchdog.quotaVerdict({ fallback: '' }), { action: 'pause', reason: 'no fallback model is configured' });
  assert.equal(watchdog.quotaVerdict({ fallback }).action, 'pause', 'configured, never probed — a blind switch');
  assert.equal(watchdog.quotaVerdict({ fallback, probed: { ok: false, why: 'exit 1' } }).action, 'pause', 'probed and dead — the fallback nobody noticed was dead');
  assert.deepEqual(watchdog.quotaVerdict({ fallback, probed: { ok: true } }), { action: 'switch', model: fallback });
  assert.equal(watchdog.quotaVerdict({ model: fallback, fallback, probed: { ok: true } }).action, 'pause', 'the fallback is the exhausted model itself');
});

test('probeFallback: available means exit 0 and the answer OK — an empty answer, another answer, a non-zero exit or a kill is not', async () => {
  const asked = [];
  const launch = async (prompt, model) => { asked.push({ prompt, model }); return answers.shift(); };
  const dead = [
    [{ code: 0, out: '' }, 'no answer'],
    [{ code: 0, out: 'Sure, what is the task?' }, 'no answer'],
    [{ code: 1, out: 'OK' }, 'exit 1'],
    [{ code: null, out: 'OK' }, 'killed'],
    [{ code: 0, out: `OK\nError: ${'Weekly/Monthly Limit Exhausted'}` }, 'exhausted'],
  ];
  const answers = [{ code: 0, out: 'OK' }, ...dead.map(([answer]) => answer)];
  assert.deepEqual(await watchdog.probeFallback('prov/m', { launch }), { model: 'prov/m', ok: true, why: '' });
  for (const [answer, why] of dead) {
    assert.deepEqual(await watchdog.probeFallback('prov/m', { launch }), { model: 'prov/m', ok: false, why }, `answering ${JSON.stringify(answer)}`);
  }
  assert.ok(asked.every((q) => q.model === 'prov/m' && /\bOK\b/.test(q.prompt)), 'the fallback is asked, by name, for a one-word answer');
});

const NOW = Date.parse('2026-12-09T16:32:49Z');
const PAUSE = 60 * 60_000;

test('pauseUntil: the reset instant when it is later, else the default pause — and never shorter than the floor', () => {
  assert.equal(watchdog.pauseUntil({ resetAt: '2026-12-11 05:38:17' }, NOW, PAUSE), '2026-12-11T05:38:17.000Z');
  assert.equal(watchdog.pauseUntil({ resetAt: null }, NOW, PAUSE), '2026-12-09T17:32:49.000Z', 'no instant named — the default pause');
  assert.equal(watchdog.pauseUntil({ resetAt: '2026-12-05 13:00:00' }, NOW, PAUSE), '2026-12-09T17:32:49.000Z', 'an instant already past (the zone was guessed wrong) is floored');
  assert.equal(watchdog.pauseUntil({ resetAt: 'soon' }, NOW, PAUSE), '2026-12-09T17:32:49.000Z');
});

// ── the guarded worker ──

// A scripted launcher: every launch is recorded (model, clock) and answered in turn; once
// the answers are spent, the last one repeats.
const LAUNCH = (answers) => {
  const calls = [];
  const launch = async (prompt, model, timeoutMs) => {
    calls.push({ model, timeoutMs });
    return answers[Math.min(calls.length - 1, answers.length - 1)];
  };
  return { calls, launch };
};
const models = (shell) => shell.calls.map((c) => c.model);
const OK_RUN = { code: 0, out: 'CLERK_OK\nSWARM_PICK::NONE', err: '', all: 'CLERK_OK\nSWARM_PICK::NONE' };
const QUOTA_RUN = { code: 1, out: CLI_ERROR, err: '', all: CLI_ERROR };
const PROBE_OK = async (model) => ({ model, ok: true, why: '' });
const PROBE_DEAD = async (model) => ({ model, ok: false, why: 'exit 1' });

const setup = (shell, { fallback = '', probe = PROBE_OK } = {}) => {
  const said = [], saved = [];
  const run = (overrides = {}) => watchdog.guardedWorker({
    prompt: 'a role prompt', timeoutMs: 6 * 60_000, state: { model: null, paused: null }, fallback,
    launch: shell.launch, probe, now: NOW, save: (s) => saved.push(s), say: (line) => said.push(line), ...overrides,
  });
  return { said, saved, run };
};

test('guardedWorker: a worker that finishes is returned as it is — one launch, no probe, nothing said', async () => {
  const shell = LAUNCH([OK_RUN]);
  const { said, saved, run } = setup(shell, { fallback: 'prov/m', probe: async () => { throw new Error('the probe must not run'); } });
  assert.equal(await run(), OK_RUN);
  assert.deepEqual(models(shell), [null], 'the default model: no --model');
  assert.deepEqual(saved, []);
  assert.deepEqual(said, []);
});

test('guardedWorker: an exhausted worker with no fallback pauses the train — the alert is said, the state is written, the cycle stops as infrastructure', async () => {
  const shell = LAUNCH([QUOTA_RUN]);
  const { said, saved, run } = setup(shell);
  await assert.rejects(run(), (e) => e.code === 'SWARM_INFRA' && e.kind === 'quota' && /^infra failure \(quota\): Limit Exhausted — the train is paused until 2026-12-11T05:38:17/.test(e.message));
  assert.deepEqual(models(shell), [null], 'nothing is relaunched');
  assert.equal(saved.length, 1, 'the pause is persisted for the next orchestrator start');
  assert.equal(saved[0].paused.until, '2026-12-11T05:38:17.000Z');
  assert.match(saved[0].paused.reason, /no fallback model is configured/);
  assert.equal(said.length, 1);
  assert.match(said[0], /^SWARM QUOTA: Limit Exhausted — PAUSED until 2026-12-11T05:38:17\.000Z: no fallback model is configured/);
});

test('guardedWorker: an available fallback switches the model and the work continues on it — the switch outlives the cycle', async () => {
  const shell = LAUNCH([QUOTA_RUN, OK_RUN]);
  const probed = [];
  const { said, saved, run } = setup(shell, { fallback: 'prov/m', probe: async (m) => { probed.push(m); return PROBE_OK(m); } });
  assert.equal(await run(), OK_RUN, 'the retry’s answer is the worker’s answer');
  assert.deepEqual(models(shell), [null, 'prov/m'], 'once on the default model, then on the fallback');
  assert.deepEqual(probed, ['prov/m'], 'the fallback is probed before anything runs on it');
  assert.deepEqual(saved[0].switched, { model: 'prov/m', until: '2026-12-11T05:38:17.000Z', since: '2026-12-09T16:32:49.000Z', reason: 'Limit Exhausted' });
  assert.equal(saved[0].model, 'prov/m');
  assert.match(said[0], /^SWARM QUOTA: Limit Exhausted — switched to prov\/m \(probed OK\) until 2026-12-11T05:38:17\.000Z/);
});

test('guardedWorker: a dead fallback is not a fallback — nothing runs on it, the train pauses', async () => {
  const shell = LAUNCH([QUOTA_RUN]);
  const { said, saved, run } = setup(shell, { fallback: 'prov/m', probe: PROBE_DEAD });
  await assert.rejects(run(), (e) => e.kind === 'quota' && /the fallback prov\/m was not confirmed available \(exit 1\)/.test(e.message));
  assert.deepEqual(models(shell), [null], 'the dead fallback is never launched with the work');
  assert.match(saved[0].paused.reason, /was not confirmed available/);
  assert.match(said[0], /PAUSED until/);
});

test('guardedWorker: a fallback that passes the probe and is exhausted on the work pauses too — there is no third launch', async () => {
  const shell = LAUNCH([QUOTA_RUN, { ...QUOTA_RUN, all: CLI_ERROR.replace('2026-12-11 05:38:17', '2026-12-20 05:38:17') }]);
  const { saved, run } = setup(shell, { fallback: 'prov/m' });
  await assert.rejects(run(), (e) => e.kind === 'quota' && /the fallback prov\/m is exhausted too/.test(e.message));
  assert.deepEqual(models(shell), [null, 'prov/m']);
  assert.match(saved.at(-1).paused.reason, /exhausted too/);
});

test('guardedWorker: a worker that merely printed the phrase is not an exhaustion', async () => {
  // Finished (exit 0) after quoting the fixture, or killed by its clock with the quote as
  // its last output: neither is the CLI reporting its own quota.
  for (const r of [{ ...OK_RUN, all: `Error: ${'Usage limit reached'}\nDEV_SUMMARY:\nstatus: done` }, { code: null, out: '', err: '', all: `Error: ${'Limit Exhausted'}` }]) {
    const shell = LAUNCH([r]);
    const { said, saved, run } = setup(shell, { fallback: 'prov/m' });
    assert.equal(await run(), r);
    assert.deepEqual(models(shell), [null]);
    assert.deepEqual([said.length, saved.length], [0, 0]);
  }
});

test('guardedWorker: a paused train starts no worker — not even the clerk that would report the pause', async () => {
  // A pause is written mid-cycle (the executor ran out); the clerks that follow — returning
  // the issue to Todo, reporting the failure — are workers too. Launched, each would die on
  // the same quota and push the pause further out.
  const paused = { until: '2026-12-11T05:38:17.000Z', since: '2026-12-09T16:32:49.000Z', reason: 'no fallback model is configured', phrase: 'Limit Exhausted' };
  const shell = LAUNCH([OK_RUN]);
  const { said, saved, run } = setup(shell, { fallback: 'prov/m' });
  await assert.rejects(run({ state: { model: null, paused } }), (e) => e.kind === 'quota' && /paused until 2026-12-11T05:38:17\.000Z — no fallback model is configured \(Limit Exhausted\); no worker is started/.test(e.message));
  assert.deepEqual(models(shell), [], 'nothing was launched, nothing was probed');
  assert.deepEqual([said.length, saved.length], [0, 0], 'and the pause itself is left as it is — not written again, not extended');
});

// ── the pause and the switch, as the next orchestrator finds them ──

test('readQuotaState: an expired pause and an expired switch are nothing; a missing or corrupt file is an empty state', (t) => {
  const file = join(tmp(t), 'quota-watchdog.json');
  const later = new Date(NOW + PAUSE).toISOString();
  assert.deepEqual(watchdog.readQuotaState(file, NOW), { model: null, paused: null }, 'no file yet');
  writeFileSync(file, '{ not json');
  assert.deepEqual(watchdog.readQuotaState(file, NOW), { model: null, paused: null });
  writeFileSync(file, JSON.stringify({ paused: { until: later, since: new Date(NOW).toISOString(), reason: 'no fallback model is configured', phrase: 'Limit Exhausted' } }));
  assert.deepEqual(watchdog.readQuotaState(file, NOW).paused, { until: later, since: '2026-12-09T16:32:49.000Z', reason: 'no fallback model is configured', phrase: 'Limit Exhausted' });
  assert.equal(watchdog.readQuotaState(file, NOW + PAUSE + 1).paused, null, 'the pause is over');
  writeFileSync(file, JSON.stringify({ switched: { model: 'prov/m', until: later } }));
  assert.equal(watchdog.readQuotaState(file, NOW).model, 'prov/m');
  assert.equal(watchdog.readQuotaState(file, NOW + PAUSE + 1).model, null, 'the switch is over: back to the default model');
});

test('the watchdog CLI pauses the train on an exhaustion in the new bytes, and writes the pause only where it is told to', (t) => {
  const dir = tmp(t);
  const log = join(dir, 'swarm-run.log');
  const state = join(dir, 'quota-watchdog.json');
  writeFileSync(log, `${ts('16:31:17')} === task 1/1 ===\n`);
  const start = statSync(log).size;
  appendFileSync(log, DEAD_CYCLE);
  const read = spawnSync(process.execPath, [SCRIPT, 'cycle', '--log', log, '--offset', String(start)], { encoding: 'utf8' });
  assert.equal(read.status, 3, read.stderr);
  assert.equal(read.stdout.trim(), 'SWARM_CYCLE::infra::quota::return', 'the verdict alone');
  const pause = spawnSync(process.execPath, [SCRIPT, 'cycle', '--log', log, '--offset', String(start), '--state', state], { encoding: 'utf8' });
  const until = JSON.parse(readFileSync(state, 'utf8')).paused.until;
  assert.equal(pause.stdout, `SWARM_CYCLE::infra::quota::return\nSWARM_QUOTA::pause::until=${until}\n`);
  assert.ok(Date.parse(until) > Date.now(), 'the pause is in the future');
});

// ── the rule: an infrastructure failure is not the task's attempt ──

// The disk-full error as Node prints it; built in two parts so that a failing assertion
// here never prints the whole signature into a red gate's output (gateInfra below reads it).
const DISK_ERROR = ['ENOSPC: no sp', 'ace left on device'].join('');

test('classifyFailure: the infrastructure’s failures by their own words — the task’s failures are none of them', () => {
  const infra = [
    ['infra failure (head-drift): HEAD sentinel (tester): HEAD is on "swarm/car-287", not on the task branch', 'head-drift'],
    ['infra failure (quota): Limit Exhausted — the train is paused until 2026-12-11T05:38:17.000Z', 'quota'],
    [`SWARM ERROR: clerk failed: ${CLI_ERROR}`, 'quota'],
    ['HEAD sentinel (release): HEAD is detached or unreadable ("git symbolic-ref --short HEAD" exited 128)', 'head-drift'],
    ['working tree is not clean — aborting before pick', 'tree'],
    ['working tree could not be reset to origin/main (git exited 128) — aborting before pick', 'tree'],
    [`Error: ${DISK_ERROR}, write`, 'disk'],
  ];
  for (const [text, kind] of infra) assert.equal(watchdog.classifyFailure(text), kind, text.slice(0, 60));
  for (const text of ['gates failed after 3 rounds', 'executor reported blocked', 'review timeout — the retry finished but gave no verdict',
    'PR gate failed (exit 1): PR 692: a check failed or was cancelled', 'branch push failed: …', 'documenter output incomplete', '', null]) {
    assert.equal(watchdog.classifyFailure(text), null, `the task’s own: ${text}`);
  }
});

test('cycleVerdict: the cycle’s last error line decides — infrastructure returns the attempt, a task failure spends it, a clean segment is ok', () => {
  assert.deepEqual(watchdog.cycleVerdict(`${ts('16:31:17')} === task 1/1 ===\n${ts('17:40:00')} === DONE: CAR-1 shipped ===\n`), { verdict: 'ok', kind: null, attempt: 'none' });
  assert.deepEqual(watchdog.cycleVerdict(`${ts('17:40:00')} SWARM ERROR: gates failed after 3 rounds\n`), { verdict: 'task', kind: null, attempt: 'spend' });
  assert.deepEqual(watchdog.cycleVerdict(`${ts('17:40:00')} SWARM ERROR: infra failure (head-drift): HEAD sentinel (release): HEAD is on "main"\n`), { verdict: 'infra', kind: 'head-drift', attempt: 'return' });
  assert.deepEqual(watchdog.cycleVerdict(DEAD_CYCLE), { verdict: 'infra', kind: 'quota', attempt: 'return' });
  // An exhaustion quoted inside a worker's tail is not the cycle's verdict; the cycle's own
  // last word is.
  const quoted = `${ts('15:00:00')}   [executor] tail: the fixture reads: Error: ${'Weekly/Monthly Limit Exhausted'} — and is not a verdict\n${ts('15:30:00')} SWARM ERROR: gates failed after 3 rounds\n`;
  assert.deepEqual(watchdog.cycleVerdict(quoted), { verdict: 'task', kind: null, attempt: 'spend' });
});

test('cycleVerdict by offset: the previous cycle’s infrastructure failure is not this cycle’s', (t) => {
  const log = join(tmp(t), 'swarm-run.log');
  writeFileSync(log, `${ts('16:31:17')} SWARM ERROR: infra failure (tree): working tree is not clean — aborting before pick\n`);
  // The first cycle, judged on the whole file as it stood then.
  assert.deepEqual(watchdog.cycleVerdict(watchdog.readNewBytes(log, 0).text), { verdict: 'infra', kind: 'tree', attempt: 'return' });
  const start = statSync(log).size; // the driver's offset when the next cycle begins
  appendFileSync(log, `${ts('17:00:00')} SWARM ERROR: gates failed after 3 rounds\n`);
  assert.deepEqual(watchdog.cycleVerdict(watchdog.readNewBytes(log, start).text), { verdict: 'task', kind: null, attempt: 'spend' }, 'only the new bytes: this cycle spent its attempt');
});

test('the cycle CLI answers the driver in one line', (t) => {
  const log = join(tmp(t), 'swarm-run.log');
  writeFileSync(log, DEAD_CYCLE);
  const r = spawnSync(process.execPath, [SCRIPT, 'cycle', '--log', log, '--offset', '0'], { encoding: 'utf8' });
  assert.equal(r.status, 3, 'infrastructure: the same code the orchestrator exits with', r.stderr);
  assert.equal(r.stdout.trim(), 'SWARM_CYCLE::infra::quota::return');
  writeFileSync(log, `${ts('17:00:00')} SWARM ERROR: gates failed after 3 rounds\n`);
  const task = spawnSync(process.execPath, [SCRIPT, 'cycle', '--log', log, '--offset', '0'], { encoding: 'utf8' });
  assert.equal(task.status, 0);
  assert.equal(task.stdout.trim(), 'SWARM_CYCLE::task::-::spend');
});

// A red gate is infrastructure only when the output names the disk-full error itself. The
// test names are printed by every red run, so a name that merely mentions the disk is not
// a full disk — the round is still the task's.
test('gateInfra: a red gate is infrastructure only when the output names the disk-full error', () => {
  assert.equal(watchdog.gateInfra(`not ok 37 - a test that writes a file\n  error: ${DISK_ERROR}, write\n  code: 'ENOSPC'`), 'disk');
  assert.equal(watchdog.gateInfra(`not ok 37 - survives a full disk and an ENOSPC from the writer\n  code: 'ERR_ASSERTION'`), null, 'a name is not the error');
  assert.equal(watchdog.gateInfra('not ok 12 - classifyFailure: …\n# fail 1'), null);
  assert.equal(watchdog.gateInfra(''), null);
});

test('infraFailure: tagged, so the cycle tells it from a defect of the task', () => {
  const e = watchdog.infraFailure('disk', 'the test gate failed on a full disk');
  assert.ok(e instanceof Error);
  assert.equal(e.code, 'SWARM_INFRA');
  assert.equal(e.kind, 'disk');
  assert.equal(e.message, 'infra failure (disk): the test gate failed on a full disk');
  assert.equal(watchdog.classifyFailure(e.message), 'disk', 'the line it is logged as names its own class');
});

// ── the orchestrator ──

const ON = (branch) => ({ code: 0, out: `${branch}\n` });
const SCRIPTED = (...answers) => {
  const ran = [];
  const exec = async (cmd) => { ran.push(cmd); return answers[ran.length - 1]; };
  return { ran, exec };
};
const ISSUE = { id: 'uuid-367', identifier: 'CAR-367', title: 'swarm: maintenance + quota watchdog' };

test('assertOnBranch: a drifted HEAD is an infrastructure failure', async () => {
  await assert.rejects(
    () => swarm.assertOnBranch('swarm/car-367', 'tester', SCRIPTED(ON('swarm/car-287')).exec),
    (e) => e.code === 'SWARM_INFRA' && e.kind === 'head-drift' && /HEAD sentinel \(tester\)/.test(e.message),
  );
});

test('reportCycleFailure: an infrastructure failure returns the issue to Todo — it is never filed as a failed step', async () => {
  const ran = [];
  const requeue = async (i, why) => { ran.push(['requeue', i.identifier, why]); };
  const fail = async (i, step, msg) => { ran.push(['fail', i.identifier, step, msg]); };
  const drift = watchdog.infraFailure('head-drift', 'HEAD sentinel (tester): HEAD is on "main"');
  await swarm.reportCycleFailure(ISSUE, drift, { requeue, fail });
  assert.deepEqual(ran, [['requeue', 'CAR-367', drift.message]], 'the attempt is not spent and the issue is not left In Progress as a failure');
  ran.length = 0;
  await swarm.reportCycleFailure(ISSUE, drift, { requeue: async () => { throw new Error('clerk failed: no CLERK_OK'); }, fail });
  assert.deepEqual(ran, [['fail', 'CAR-367', 'infrastructure', drift.message]], 'unreachable clerk: still reported, under its own name');
  ran.length = 0;
  await swarm.reportCycleFailure(ISSUE, new Error('gates failed after 3 rounds'), { requeue, fail });
  assert.deepEqual(ran, [['fail', 'CAR-367', 'pipeline', 'Error: gates failed after 3 rounds']], 'a defect of the task keeps its failed-step comment');
});

const source = () => readFileSync(ORCHESTRATOR, 'utf8');
const at = (src, needle) => {
  const i = src.indexOf(needle);
  assert.ok(i !== -1, `the orchestrator must contain: ${needle}`);
  return i;
};

test('orchestrator source: a tree that could not be reset aborts before the pick — the checkout’s exit code is read', () => {
  const src = source();
  const checkout = at(src, "const reset = await sh('git fetch origin -q && git checkout -q --detach origin/main');");
  const guard = at(src, "if (reset.code !== 0) throw infraFailure('tree',");
  assert.ok(checkout < guard, 'the exit code is judged after the command');
  assert.ok(guard < at(src, 'const issue = await pickIssue();'), 'and before anything is picked');
  assert.ok(at(src, "if (clean.out.trim()) throw infraFailure('tree', 'working tree is not clean — aborting before pick');") < at(src, 'const issue = await pickIssue();'), 'a dirty tree too');
});

test('orchestrator source: the quota pause is consulted before the pick — a paused train starts no worker', () => {
  const src = source();
  assert.ok(at(src, 'const pause = readQuotaState(QUOTA_FILE).paused;') < at(src, 'const issue = await pickIssue();'));
  assert.match(src, /if \(pause\) throw pauseRefusal\(pause\);/, 'the same refusal guardedWorker raises for a worker');
});

test('orchestrator source: a red gate is judged for infrastructure before the round is spent', () => {
  const src = source();
  const judged = at(src, 'const infra = gateInfra(gates.all);');
  assert.ok(at(src, "sh('npm run test:ci'") < judged, 'after the gate ran');
  assert.ok(judged < at(src, 'gates FAILED — feeding output back to the executor'), 'before the failure is fed back as the task’s');
  assert.match(src, /if \(infra\) throw infraFailure\(infra, `the test gate failed on infrastructure \(\$\{infra\}\) — the round is not spent\./);
});

test('orchestrator source: workers run through the guarded launcher — a switch puts its model on the command line', () => {
  const src = source();
  assert.match(src, /run\('opencode', \['run', \.\.\.\(model \? \['--model', model\] : \[\]\), prompt\]/);
  const guarded = at(src, 'await guardedWorker({');
  assert.ok(guarded < at(src, 'const tail = r.all.slice(-4000);'), 'the worker’s result is the guarded one');
  assert.match(src.slice(guarded), /state: readQuotaState\(QUOTA_FILE\),\s*fallback: FALLBACK,/);
});

test('orchestrator source: an infrastructure failure ends the run with exit code 3, the others with 1', () => {
  const src = source();
  assert.match(src.slice(at(src, 'if (isMain) {')), /swarmErrorLine\(e\)[\s\S]*?process\.exit\(e && e\.code === INFRA_CODE \? 3 : 1\)/);
});

test('the swarm README documents the quota watchdog and the attempt rule', () => {
  const readme = readFileSync(README, 'utf8');
  assert.match(readme, /## The quota watchdog and the attempt rule/);
  for (const needle of ['SWARM QUOTA:', '--offset', 'SWARM_FALLBACK_MODEL', 'exit code 3', 'SWARM_INFRA', 'gateInfra']) {
    assert.ok(readme.includes(needle), `the README must name ${needle}`);
  }
});
