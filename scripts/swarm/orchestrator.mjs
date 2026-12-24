#!/usr/bin/env node
// Swarm orchestrator — Linear → EXECUTOR → TESTER(gates) → REVIEWER → DOCUMENTER →
// RELEASE MANAGER → PROD TESTER → Linear Done. All LLM roles run on GLM via
// `opencode run` with role prompt templates (scripts/swarm/roles/*.md); every git/gh/npm
// step is deterministic code. See scripts/swarm/README.md (ru) for the architecture.
//
// Usage:  node scripts/swarm/orchestrator.mjs [--max N] [--dry-run] [--no-release] [--rounds N]
// Safety: claims only Linear issues labeled `swarm` in Todo; refuses a dirty tree at the
//         start of a cycle; keeps the gates, the review and the push on one tree once it has
//         (the tree sentinel); single-instance lock in .task-board/; failures comment on
//         the issue.
// Pipeline: tasks are prepared SWARM_PIPELINE_WIDTH (2) at a time, each lane in its own tree
//           when prepared beside another, as wide as the free disk space allows
//           (SWARM_MIN_FREE_KB, 1 GiB a lane); the release tail is one at a time under
//           .task-board/release.lock and takes the fresh main in first.

import { spawn } from 'node:child_process';
import { openSync, writeSync, closeSync, readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, readdirSync, appendFileSync, statfsSync, symlinkSync, lstatSync, rmSync, statSync, renameSync, copyFileSync, realpathSync } from 'node:fs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { resolve } from 'node:path';
import { guardedWorker, readQuotaState, writeQuotaState, gateInfra, infraFailure, pauseRefusal, INFRA_CODE, probeFallback } from './watchdog.mjs';

const ROOT = process.cwd();
const SWARM = resolve(ROOT, 'scripts/swarm');
const STATE = resolve(ROOT, '.task-board');
const LOGS = resolve(STATE, 'log');
const TEAM = 'Carrer-ops-ui';
const LABEL = 'swarm';

// LANE — the store of the task a cycle step runs for. A command without an explicit
// directory runs in the task's tree and a worker is started there, so two tasks prepared at
// once never share a checkout; a log line carries the task's identifier, so their lines stay
// apart in one cycle log. A task prepared alone runs in the train's own checkout, as every
// task did before the pipeline.
const LANE = new AsyncLocalStorage();

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const num = (name, def) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) || def : def; };
const MAX_TASKS = num('--max', 1);
const MAX_ROUNDS = num('--rounds', 3);
const DRY = flag('--dry-run');
const NO_RELEASE = flag('--no-release');
const PROD_LIVE = !!process.env.SWARM_REMOTE_QA_LIVE;

const ROLES = {
  executor: readFileSync(resolve(SWARM, 'roles/executor.md'), 'utf8'),
  reviewer: readFileSync(resolve(SWARM, 'roles/reviewer.md'), 'utf8'),
  documenter: readFileSync(resolve(SWARM, 'roles/documenter.md'), 'utf8'),
  clerk: readFileSync(resolve(SWARM, 'roles/clerk.md'), 'utf8'),
};
const LOCALES = {
  'CHANGELOG.es.md': ['Corregido', 'Notas'], 'CHANGELOG.pt-BR.md': ['Corrigido', 'Notas'],
  'CHANGELOG.ko-KR.md': ['수정', '참고'], 'CHANGELOG.ja.md': ['修正', 'メモ'],
  'CHANGELOG.ru.md': ['Исправлено', 'Примечания'], 'CHANGELOG.zh-CN.md': ['修复', '备注'],
  'CHANGELOG.zh-TW.md': ['修復', '備註'], 'CHANGELOG.fr.md': ['Corrigé', 'Notes'],
  'CHANGELOG.pl.md': ['Naprawiono', 'Uwagi'],
  'CHANGELOG.da.md': ['Rettet', 'Noter'], 'CHANGELOG.ar.md': ['أُصلح', 'ملاحظات'],
  'CHANGELOG.de.md': ['Behoben', 'Hinweise'], 'CHANGELOG.it.md': ['Corretto', 'Note'],
  'CHANGELOG.tr.md': ['Düzeltildi', 'Notlar'], 'CHANGELOG.hi.md': ['ठीक किया गया', 'नोट्स'],
  'CHANGELOG.ta.md': ['சரி செய்யப்பட்டது', 'குறிப்புகள்'], 'CHANGELOG.vi.md': ['Đã sửa', 'Ghi chú'],
};

let logFile = null;
const ts = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
function log(msg) {
  const tag = LANE.getStore()?.tag;
  const line = `[${ts()}] ${tag ? `[${tag}] ` : ''}${msg}`;
  console.log(line);
  if (logFile) appendFileSync(logFile, line + '\n');
}
const short = (s, n = 400) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);

function run(cmd, args_, { timeoutMs = 600_000, cwd = LANE.getStore()?.tree ?? ROOT } = {}) {
  return new Promise((res) => {
    // detached: the worker gets its own process group, so the timeout can kill the
    // whole tree (opencode + any children holding the stdio pipes).
    const p = spawn(cmd, args_, { cwd, env: process.env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let out = '', err = '', done = false;
    const fin = (code) => { if (done) return; done = true; clearTimeout(t); res({ code, out, err, all: out + err }); };
    const t = setTimeout(() => {
      try { process.kill(-p.pid, 'SIGKILL'); } catch {}
      try { p.kill('SIGKILL'); } catch {}
      // v2.1: even if orphaned grandchildren keep the pipes open and 'close' never
      // fires, resolve anyway — a hung worker must not hang the orchestrator.
      setTimeout(() => fin(-999), 5000);
    }, timeoutMs);
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => fin(code));
    p.on('error', () => fin(-998));
  });
}
const sh = async (cmd, opts) => {
  const r = await run('bash', ['-lc', cmd], opts);
  log(`  $ ${cmd.slice(0, 120)} → ${r.code}`);
  return r;
};

// fillTemplate — a role prompt with its `{{KEY}}` placeholders replaced by the worker's
// variables, each value taken as it is. The replacement is a FUNCTION on purpose. A
// string replacement reads the dollar-prefixed replacement patterns of
// String.prototype.replace in the VALUE — and a diff touches shell scripts and regex
// escapes routinely — then re-writes the prompt around them: the matched placeholder
// where the value's text stood, or the prompt's own head or tail spliced into the middle
// of a diff. A function's return value is inserted verbatim.
export function fillTemplate(template, vars) {
  let prompt = template;
  for (const [k, v] of Object.entries(vars)) prompt = prompt.replaceAll(`{{${k}}}`, () => String(v ?? ''));
  return prompt;
}

// reviewerVars — the variables of the reviewer's prompt. The template carries the ONE
// structural <DIFF> pair (it is the template that promises "between <DIFF> tags"); the
// value is the diff text alone, bounded at 60 KB. Wrapped here as well — the shape the
// orchestrator used before CAR-362 — the opening tag reached the reviewer twice before
// every diff (the CAR-294 cycle log).
export function reviewerVars({ identifier, title, description, diff }) {
  return {
    IDENTIFIER: identifier, TITLE: title, DESCRIPTION: description,
    DIFF: String(diff ?? '').slice(0, 60_000),
  };
}

// launchWorker — one `opencode run`. A model is named only when the quota watchdog switched
// to one (`--model <provider/model>`); otherwise the CLI's default model runs. `cwd` starts it
// where the lane's commands run (a task tree beside another), else the lane default.
const launchWorker = (prompt, model, timeoutMs, cwd) => run('opencode', ['run', ...(model ? ['--model', model] : []), prompt], { timeoutMs, cwd });

// worker — one role's `opencode run`, started where a lane's commands run unless a directory is
// given (`cwd`).
async function worker(role, vars, { timeoutMs = 25 * 60_000, cwd } = {}) {
  const prompt = fillTemplate(ROLES[role], vars);
  log(`  [${role}] GLM worker started (timeout ${Math.round(timeoutMs / 60000)}m)`);
  // Under the quota watchdog (scripts/swarm/watchdog.mjs): a worker whose CLI reported an
  // exhausted limit is switched — once, to a probed fallback — or the train is paused and
  // the cycle ends as an infrastructure failure.
  const launch = (p, model, ms) => launchWorker(p, model, ms, cwd);
  const r = await guardedWorker({
    prompt, timeoutMs, state: readQuotaState(QUOTA_FILE), fallback: FALLBACK,
    launch,
    probe: (model) => probeFallback(model, { launch }),
    save: (state) => writeQuotaState(QUOTA_FILE, state),
    say: log,
  });
  const tail = r.all.slice(-4000);
  log(`  [${role}] finished code=${r.code}`);
  log(`  [${role}] tail: ${short(tail, 600)}`);
  return { ...r, tail };
}
const after = (text, marker, until) => {
  const i = text.indexOf(marker);
  if (i < 0) return null;
  const j = until ? text.indexOf(until, i + marker.length) : -1;
  return text.slice(i + marker.length, j > 0 ? j : undefined).trim();
};
export function parseDocumenterOutput(tail) {
  const fixed = after(tail, 'CHLOG_FIXED:', 'CHLOG_NOTES:');
  const notes = after(tail, 'CHLOG_NOTES:', 'STORY:');
  const story = after(tail, 'STORY:', 'PR_TITLE:');
  const prTitle = after(tail, 'PR_TITLE:');
  if (!fixed || !notes || !story || !prTitle) throw new Error('documenter output incomplete');
  const firstLine = prTitle.split('\n')[0].trim().slice(0, 120);
  if (!firstLine) throw new Error('documenter output incomplete');
  return { fixed, notes, story, prTitle: firstLine };
}

// prTitleFor — the English squash-merge subject. The Linear identifier opens it, the
// documenter's PR_TITLE follows, and the whole subject stays within 72 chars.
export function prTitleFor(identifier, title) {
  const clean = String(title ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  const max = Math.max(0, 72 - identifier.length - 2);
  return `${identifier}: ${clean.slice(0, max).trim()}`;
}

export function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

// clerk — a Linear operation, never work in a lane's tree: its worker starts in the train's
// checkout, whatever lane asks for it. A lane whose tree could not be created has no directory
// to start a process in (git removes the half-made tree), and the failure reported from there
// died with its worker — the issue stayed In Progress with nothing but its "claimed" comment.
async function clerk(op, run = worker) {
  const r = await run('clerk', { OP: op }, { timeoutMs: 6 * 60_000, cwd: ROOT });
  if (!r.tail.includes('CLERK_OK')) throw new Error(`clerk failed: ${short(r.tail)}`);
  return r.tail;
}

// ---------- pipeline steps ----------

export function parsePickOutput(out) {
  if (/\bSWARM_PICK::NONE\b/.test(out)) return null;
  const m = out.match(/SWARM_PICK::([^:\n]+)::([^:\n]+)::([\s\S]*?)(?:\n|$)/);
  if (!m) throw new Error('cannot parse clerk pick output');
  const issue = { id: m[1].trim(), identifier: m[2].trim(), title: m[3].trim() };
  // Guard against the clerk echoing the format template with literal placeholders
  // (first real run: it printed SWARM_PICK::<issueId>::<identifier>::<title> verbatim).
  // Only angle-bracket PLACEHOLDERS are refused — a real title may carry an arrow (CAR-372:
  // "NT$ -> TWD"), which must not abort the pick.
  if (/<[^<>\n]{1,80}>/.test(`${issue.id}\n${issue.identifier}\n${issue.title}`)) {
    throw new Error('clerk output contains placeholder characters — refusing');
  }
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(issue.identifier)) {
    throw new Error(`clerk returned a non-issue identifier ("${short(issue.identifier, 40)}") — refusing to continue`);
  }
  return issue;
}

const PIN = process.env.SWARM_PIN_ISSUE || ''; // parallel instances pin their task
// Big waves (parent-sync ports) outgrow the 25-minute default: raise via env.
const EXEC_MS = (Number(process.env.SWARM_EXECUTOR_TIMEOUT_MIN) || 25) * 60_000;
// The quota watchdog's state (scripts/swarm/watchdog.mjs) and the one model a switch may
// go to: SWARM_FALLBACK_MODEL as `<provider>/<model>` — probed before any work runs on it.
// Anything else in the variable is ignored: an exhausted quota then pauses the train.
const QUOTA_FILE = resolve(STATE, 'quota-watchdog.json');
const FALLBACK_MODEL = String(process.env.SWARM_FALLBACK_MODEL || '').trim();
const FALLBACK = /^[\w.-]+\/[\w.:@/-]+$/.test(FALLBACK_MODEL) ? FALLBACK_MODEL : '';

async function pickIssue() {
  const op = PIN
    ? `Read-only. In Linear team "${TEAM}", find the issue ${PIN} (use the linear MCP). It must be in state "Todo" and carry the label "${LABEL}". Do NOT modify anything.\nPrint the result as a data line with REAL values:\nSWARM_PICK::<REAL issueId>::${PIN}::<REAL title>\nIf ${PIN} is not in Todo (or lacks the label), print exactly: SWARM_PICK::NONE`
    : `Read-only. In Linear team "${TEAM}", list issues that have the label "${LABEL}" and are in state "Todo" (use the linear MCP list_issues with a filter, try label by name "swarm"; if label filtering is unsupported, list Todo issues and check their labels). Take the FIRST one. Do NOT modify anything.\nPrint the result as a data line, substituting REAL values from the issue — never print placeholder words like <issueId> or <identifier>:\nSWARM_PICK::<REAL issueId>::<REAL identifier like CAR-123>::<REAL title>\nIf there is no such issue, print exactly: SWARM_PICK::NONE`;
  const issue = parsePickOutput(await clerk(op));
  if (issue && PIN && issue.identifier !== PIN) throw new Error(`pinned ${PIN} but the clerk returned ${issue.identifier}`);
  return issue;
}
const claimIssue = (i) => clerk(`Operation: for issue ${i.identifier} (id ${i.id}) set state to "In Progress" and add comment: "🎯 Swarm claimed this issue — orchestrator starting (dev → gates → review → release → prod-QA)."\nResult line: SWARM_CLAIM::<identifier>`);
const doneIssue = (i, evidence) => clerk(`Operation: for issue ${i.identifier} set state "Done" and add comment:\n---\n${evidence}\n---\nResult line: SWARM_DONE::<identifier>`);
const cancelIssue = (i, why) => clerk(`Operation: for issue ${i.identifier} set state "Canceled" and add comment: "Swarm: ${why} — nothing to ship."\nResult line: SWARM_CANCEL::<identifier>`);
const failIssue = async (i, step, msg) => {
  try { await clerk(`Operation: add comment to issue ${i.identifier}: "⚠️ Swarm failed at step ${step}: ${short(msg, 300)}"\nResult line: SWARM_FAIL::<identifier>`); }
  catch (e) { log(`  (clerk failure-report also failed: ${short(String(e))})`); }
};

const extractDev = (tail) => {
  const status = (tail.match(/status:\s*(done|already-implemented|not-reproducible|blocked)/) || [])[1] || 'blocked';
  return { status, summary: after(tail, 'DEV_SUMMARY:') || '' };
};
const extractVerdict = (all) => {
  // v1.8: scan the WHOLE output, case-insensitive, English or Russian phrasing —
  // run-14's reviewer wrote a full analysis but phrased the verdict off-template.
  const accept = /verdict\s*[:\-—]*\s*accept|верdict\s*[:\-—]*\s*accept|вердикт\s*[:\-—]*\s*(принят|accept)/i;
  const ret = /verdict\s*[:\-—]*\s*return|вердикт\s*[:\-—]*\s*(вернуть|return)/i;
  if (accept.test(all)) return { verdict: 'ACCEPT', notes: '' };
  if (ret.test(all)) {
    const notes = after(all, /VERDICT:\s*RETURN|вердикт[^\n]*вернуть/i) || short(all, 600);
    return { verdict: 'RETURN', notes };
  }
  return { verdict: 'RETURN', notes: 'reviewer produced no verdict — treat as RETURN' };
};

// REVIEW_MS — the reviewer's clock.
const REVIEW_MS = 12 * 60_000;
// …and the code on the error a review timeout raises: reportCycleFailure tells it by this
// from a defect of the task.
const REVIEW_TIMEOUT = 'SWARM_REVIEW_TIMEOUT';

// killedByClock — a worker that never finished because its clock ran out: `close` reported
// no exit code (the process was signalled — the CAR-366 cycle log reads
// `[reviewer] finished code=null`), or run()'s own fallback did (-999: orphaned
// grandchildren still held the pipes).
const killedByClock = (r) => r.code === null || r.code === -999;
const minutes = (ms) => `${Math.round(ms / 60_000)}m`;
const reviewTimeout = (why) => Object.assign(new Error(`review timeout — ${why}`), { code: REVIEW_TIMEOUT });

// reviewVerdict — one round's review: the reviewer's verdict on the diff, or the error that
// ends the cycle. A review nobody finished is not an approval. CAR-366 (2026-12-05): the
// round-3 reviewer was killed by its 12-minute clock; its output was empty, so the verdict
// was "missing", the verdict clerk was asked about an analysis that did not exist, answered
// ACCEPT, and the release tail opened the PR. Since then:
//   - a killed review is never read — not parsed for a verdict (a killed worker's partial
//     text can restate the template's own VERDICT line), never handed to the verdict clerk;
//   - it is retried ONCE, with a doubled clock, and the retry is judged like any finished
//     review;
//   - no verdict after the retry — killed again, or finished without one — ends the cycle
//     with `review timeout`: nothing is pushed, opened or tagged, and the issue goes back to
//     Todo (reportCycleFailure).
// A review that finished is judged as before: its own verdict line, else (it analyzed but
// skipped the template — v1.9) the verdict clerk's reading of its analysis. A review that
// printed nothing has no analysis to approve, so the clerk is not consulted.
// `run` is the worker runner; the tests hand in a scripted one.
export async function reviewVerdict(vars, { timeoutMs = REVIEW_MS, run = worker } = {}) {
  const judge = async (rev) => {
    let v = extractVerdict(rev.all || rev.tail);
    if (v.verdict === 'RETURN' && /no verdict/.test(v.notes) && (rev.out || '').trim()) {
      // v1.9 meta-verdict: the reviewer analyzed but skipped the template —
      // a tiny verdict-only worker turns the analysis into a machine verdict.
      log('  verdict missing from the review — running the meta-verdict pass');
      const meta = await run('clerk', {
        OP: `You are a VERDICT CLERK, not a reviewer. Another agent reviewed a code diff and produced this analysis:\n---\n${short(rev.all, 2200)}\n---\nThe deterministic test gates are GREEN. Decide: does the analysis name merge-blocking defects (logic errors, security, scope violations, broken tests), or does it read as an approving review?\nPrint EXACTLY one line as the last line:\nVERDICT: ACCEPT  (analysis is approving / no blocking defects)\nor\nVERDICT: RETURN  (analysis names blocking defects)\nNothing else after that line.`,
      }, { timeoutMs: 6 * 60_000 });
      const mv = extractVerdict(meta.all || meta.tail);
      if (mv.verdict === 'ACCEPT') { v = { verdict: 'ACCEPT', notes: '' }; log('  meta-verdict: ACCEPT'); }
      else if (!/no verdict/.test(mv.notes)) { v = mv; log('  meta-verdict: RETURN'); }
    }
    return v;
  };
  const first = await run('reviewer', vars, { timeoutMs });
  if (!killedByClock(first)) return judge(first);
  log(`  reviewer killed by its clock (${minutes(timeoutMs)}) — no verdict; one retry with a doubled timeout (${minutes(2 * timeoutMs)})`);
  const retry = await run('reviewer', vars, { timeoutMs: 2 * timeoutMs });
  if (killedByClock(retry)) {
    log('  the retry was killed too — the cycle stops here: nothing is pushed, opened or tagged');
    throw reviewTimeout(`the reviewer gave no verdict in two runs (${minutes(timeoutMs)}, then ${minutes(2 * timeoutMs)})`);
  }
  const v = await judge(retry);
  if (v.verdict !== 'ACCEPT' && /no verdict/.test(v.notes)) {
    log('  the retry finished without a verdict — the cycle stops here: nothing is pushed, opened or tagged');
    throw reviewTimeout('the retry finished but gave no verdict');
  }
  return v;
}

// requeueIssue — the one failure that sends an issue BACK to Todo instead of leaving it In
// Progress for a human: a review timeout is the infrastructure's failure, not the task's.
// The label stays, so the next run picks the issue up again and the round salvage restores
// its branch. `run` is the worker runner; the tests hand in a scripted one.
export const requeueIssue = (i, why, run) => clerk(
  `Operation: for issue ${i.identifier} set state "Todo" and add comment: "↩️ Swarm: ${why} — returned to Todo; the branch is kept, the next run continues it."\nResult line: SWARM_TODO::<identifier>`,
  run,
);

// reportCycleFailure — how a failed cycle is reported on its issue. A review timeout and
// an infrastructure failure (scripts/swarm/watchdog.mjs: a drifted HEAD, a full disk, an
// exhausted quota — never the task's doing) return the issue to Todo instead of leaving it
// In Progress for a human: the label stays, so the next run picks the issue up again and the
// round salvage restores its branch. Should the clerk be unreachable, the failure is still
// reported as a failed step — never lost. Every other failure keeps its `⚠️ Swarm failed at
// <step>` comment and the issue stays In Progress. `requeue` and `fail` are the two clerk
// operations; the tests hand in scripted ones.
export async function reportCycleFailure(issue, error, { requeue = requeueIssue, fail = failIssue } = {}) {
  const notTheTask = error && (error.code === REVIEW_TIMEOUT || error.code === INFRA_CODE);
  if (!notTheTask) return fail(issue, 'pipeline', String(error));
  try {
    await requeue(issue, error.message);
    log(`  ${issue.identifier} returned to Todo — the branch is kept, the next run continues it`);
  } catch (e) {
    log(`  (could not return ${issue.identifier} to Todo: ${short(String(e))})`);
    await fail(issue, error.code === REVIEW_TIMEOUT ? 'review' : 'infrastructure', error.message);
  }
}

/**
 * Single-instance lock with stale-holder takeover (live-run regression ×2: a
 * SIGKILLed orchestrator never runs its cleanup unlink, and every next launch
 * aborted until a human removed the file). Exclusive-create first (no
 * exists/write race); on an existing lock, take it over ONLY when the recorded
 * holder PID is provably dead. A live holder — or a lock whose PID cannot be
 * read — still refuses.
 *
 * @param {string} lock absolute lock-file path
 * @returns {true} when this process holds the lock
 */
// developCheckout — the develop-phase branch checkout contract: an empty stale
// branch (left by an aborted run, zero commits ahead of origin/main) is
// refreshed onto current main; a branch carrying salvaged work is checked out
// as-is (the v1.5 no-wipe rule). The refresh names NO upstream on purpose
// (`--no-track`): a tracking start point makes git write the branch into the
// repository's shared `.git/config`, and the lanes of one batch check out at
// the same instant — one of two lost the config lock and its checkout failed
// (measured: 2 of 3 two-lane runs). The release tail sets the upstream itself
// (`git push -u`); nothing reads it before.
export function developCheckout(branch, salvageCount) {
  return salvageCount === 0
    ? `git checkout -q --no-track -B ${branch} origin/main`
    : `git checkout -q ${branch}`;
}

// assertOnBranch — the HEAD sentinel every phase of a cycle passes first. CAR-294
// (2026-12-04): an interactive session in the SAME checkout cherry-picked another task's
// commits into the task branch and switched the checkout to swarm/car-287. The
// orchestrator counts and gates HEAD, so the tester reported green on the foreign tree and
// the reviewer was handed a diff reverting v1.271.25 — a manual stop kept it from the push.
// Each phase that trusts the tree (and the rescue's cherry-pick, which writes onto whatever
// is checked out) first reads `git symbolic-ref --short HEAD` and throws unless it names
// the task branch — ahead of every push, PR and tag. A detached HEAD prints nothing and
// exits 128: no branch name is a mismatch, never a pass. `exec` is the shell runner; the
// tests hand in a scripted one.
export async function assertOnBranch(branch, phase, exec = sh) {
  const head = await exec('git symbolic-ref --short HEAD');
  const on = String(head.out || '').trim();
  if (head.code === 0 && on === branch) {
    log(`  HEAD sentinel (${phase}): on ${branch}`);
    return;
  }
  // No output: a detached HEAD (git exits 128) — or a checkout git cannot read at all.
  // Git's own last line tells the operator which.
  const where = on
    ? `HEAD is on "${on}"`
    : `HEAD is detached or unreadable ("git symbolic-ref --short HEAD" exited ${head.code}${head.err ? `: ${short(head.err, 100)}` : ''})`;
  const why = on === branch
    ? `"git symbolic-ref --short HEAD" exited ${head.code} (printed "${on}")`
    : `${where}, not on the task branch "${branch}"`;
  log(`  HEAD sentinel (${phase}): ${why} — aborting before the ${phase} phase; nothing is pushed, opened or tagged`);
  throw infraFailure('head-drift', `HEAD sentinel (${phase}): ${why} — aborted before the ${phase} phase ran`);
}

// assertReviewed — the review sentinel of the release tail. The develop loop records a
// verdict only for an ACCEPT and its own exit already refuses to leave without one; this is
// the tail's check, the way assertOnBranch is the tree's: the first side effect of the cycle
// — the branch push — happens only with an ACCEPT verdict in hand, whatever the loop's
// bookkeeping says. CAR-366 reached its PR on a verdict the clerk invented for a review that
// never finished.
export function assertReviewed(verdict) {
  if (!verdict || verdict.verdict !== 'ACCEPT') {
    throw new Error(`release refused: no ACCEPT review verdict (${verdict ? `the review says ${verdict.verdict}` : 'no review verdict was recorded'}) — nothing is pushed, opened or tagged`);
  }
}

// ---------- the tree sentinel (CAR-370) ----------
// The CAR-294 cycle (round 2, 2026-12-05): the executor ended its round `blocked` with six
// modified files uncommitted. The commit count said "using done", the tester ran the gates on
// the WORKING TREE — the leftovers included — while the reviewer's two-dot diff of the
// branch's commits, and the push, saw the commits alone. One tree was tested, another was
// reviewed and shipped. The HEAD sentinel above cannot see that state: the checkout was on
// the task branch the whole time. What the cycle needs is one tree for the gates, the review
// and the push.

// parsePorcelain — `git status --porcelain` as entries: one per line, the two status
// columns (index, working tree; `??` is untracked, a `U` an unmerged path) and the path
// from the fourth character on. A renamed path prints both names (`R  old -> new`), a path
// with special characters prints C-quoted — both kept as printed: entries are named in logs
// and failures, never parsed further. A blank line is no entry.
export function parsePorcelain(text) {
  return String(text ?? '')
    .split('\n')
    .filter((line) => line.length > 3)
    .map((line) => ({ code: line.slice(0, 2), path: line.slice(3) }));
}

// declaresWork — whether an executor's round hands its working tree to the cycle as the
// task's work. It does when it committed something on the branch — the tree is the truth,
// gates + review arbitrate whatever the summary line says — or when it reported `done`
// (rule 5 has it commit EVERYTHING, so what is left uncommitted is work it meant to
// commit). With nothing committed it does not: `blocked` is then the executor's stop
// signal — the one state in which the cycle stops for a human — and `already-implemented`
// or `not-reproducible` say the issue needs no change (rule 6). Edits found in the tree
// are left where they are, visible to whoever the cycle stops for.
export function declaresWork(commits, status) {
  return commits > 0 || status === 'done';
}

// treeRefusal — how every tree-sentinel failure leaves the cycle: a log line, then the
// throw the pipeline's catch comments on the issue. `next` is what would have run.
const treeRefusal = (phase, next, why) => {
  log(`  tree sentinel (${phase}): ${short(why, 600)} — aborting before ${next} ran`);
  throw new Error(`tree sentinel (${phase}): ${short(why, 600)} — aborted before ${next} ran`);
};

// readTree — the working tree and the index against HEAD; no output means the tree IS
// HEAD's. The exit code is part of the verdict: git exits 128 where it finds no repository,
// and a tree that could not be read is never a clean one. So is the untracked-files mode,
// git's default pinned on the command: `status.showUntrackedFiles=no` in somebody's config
// would hide a file the executor created and never committed, and the sentinel would read
// "clean" over it (reproduced on git 2.36).
const TREE_STATUS = 'git status --porcelain --untracked-files=normal';
async function readTree(phase, next, exec) {
  const r = await exec(TREE_STATUS);
  if (r.code !== 0) {
    treeRefusal(phase, next, `the working tree could not be read — "${TREE_STATUS}" exited ${r.code}${r.err ? `: ${short(r.err, 100)}` : ''}`);
  }
  return parsePorcelain(r.out);
}

// entryList — the first entries of a dirty tree as git prints them (`M path`, `?? path`),
// for a log line or a failure. Bounded: a dirty tree can name thousands of paths.
const entryList = (entries, limit = 8) => {
  const shown = entries.slice(0, limit).map((e) => `${e.code.trim()} ${e.path}`);
  return `${shown.join(', ')}${entries.length > limit ? ', …' : ''}`;
};

// commitLeftovers — the tree sentinel of an executor's round, run once per round before
// anything reads HEAD (the commit count, the reflog rescue's cherry-pick, the gates). The
// round is over and its working tree may hold edits it never committed. The remedy is the
// COMMIT, chosen over the other candidate — a return round: that spends the dearest phase of
// a cycle (an executor round, ~25 minutes) on asking the same model again, and has no round
// to return to on the last one — and it makes tested == shipped by construction. A round
// that declares its tree the task's work (`declared`, see declaresWork) has every leftover
// committed under one deterministic message; a round that declares nothing is left as it is
// (the cycle stops for a human, as before) and only logged. Three states are refused rather
// than committed, each before the gates run:
//   - an unfinished merge (an unmerged path in the status): `git add -A && git commit` exits
//     0 there and bakes the conflict markers into a merge commit, leaving a tree that READS
//     clean (seen on git 2.36) — and rule 9 has the executor merge `origin/main`, so the
//     state is a real one. Refused before anything is staged.
//   - a commit git or the pre-commit hook refuses (a secret, `.env`, a syntax error): the
//     floor stays in force — never `--no-verify`. The refusal is the failure.
//   - a tree still dirty after the commit: the status is read again, and what is not clean
//     is not passed on.
// Returns null when nothing was committed, else `{ count, paths }` of what was. The
// identifier rides in the message, so it must follow the clerk's grammar. `exec` is the
// shell runner; the tests hand in a scripted one.
export async function commitLeftovers(identifier, { declared = true, exec = sh } = {}) {
  const id = String(identifier ?? '');
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(id)) throw new Error(`commitLeftovers: "${short(id, 40)}" is not a task identifier`);
  const entries = await readTree('executor', 'the gates', exec);
  if (!entries.length) {
    log("  tree sentinel (executor): clean — the working tree is HEAD's");
    return null;
  }
  const tally = `${entries.length} uncommitted change(s)`;
  if (!declared) {
    log(`  tree sentinel (executor): ${tally} in a round that declares no work — left in the working tree; nothing is tested, reviewed or pushed (${entryList(entries)})`);
    return null;
  }
  const unmerged = entries.filter((e) => e.code.includes('U'));
  if (unmerged.length) {
    treeRefusal('executor', 'the gates', `an unfinished merge — ${unmerged.length} unmerged path(s): ${entryList(unmerged)}; conflict markers are never committed`);
  }
  // The subject ends with the identifier — the executor's own convention — so the reflog
  // rescue (taskOfSubject) reads the commit as THIS task's work and never re-applies it.
  const subject = JSON.stringify(`chore(swarm): commit the executor's uncommitted edits — ${id}`);
  const body = JSON.stringify(`The executor's round ended with a dirty working tree. Committed as it stood, before the gates, so that the tests, the review and the push see one tree.`);
  const c = await exec(`git add -A && git commit -m ${subject} -m ${body}`);
  if (c.code !== 0) {
    treeRefusal('executor', 'the gates', `${tally} could not be committed (git exited ${c.code}): ${short(c.err || c.out || '', 300)}`);
  }
  const after = await readTree('executor', 'the gates', exec);
  if (after.length) {
    treeRefusal('executor', 'the gates', `${tally} were committed, yet ${after.length} path(s) still differ from HEAD: ${entryList(after)}`);
  }
  log(`  tree sentinel (executor): the executor left ${tally} — committed (${short(String(c.out || '').split('\n')[0], 160)}): ${entryList(entries)}`);
  return { count: entries.length, paths: entries.map((e) => e.path) };
}

// assertCleanTree — the tree sentinel every phase that trusts the tree passes right after
// the HEAD sentinel: tester, reviewer, documenter, release. The working tree must BE
// HEAD's. This is the door, whatever road the round took to it: by the tester it means the
// gates run on exactly what will be pushed; by the later phases it means the tree the gates
// ran on is still the one about to be reviewed and pushed. Nothing legitimate dirties the
// tree in between, so a dirty tree there is a fault — committing it would only ship edits
// the gates never ran on, and ignoring it would ship something other than the tested tree.
// It aborts, ahead of every gate, push, PR and tag. `exec` is the shell runner.
export async function assertCleanTree(phase, exec = sh) {
  const entries = await readTree(phase, `the ${phase} phase`, exec);
  if (!entries.length) {
    log(`  tree sentinel (${phase}): clean — the working tree is HEAD's`);
    return;
  }
  treeRefusal(phase, `the ${phase} phase`, `the working tree is not HEAD's — ${entries.length} path(s) differ: ${entryList(entries)}`);
}

// changelogInsert — the release-manager's entry insertion. The locale mirrors
// carry a title + `>` preamble ABOVE the release entries; a blind prepend put
// every new `## [ver]` above that preamble and re-broke the ×18 layouts on
// three separate releases. The entry belongs immediately before the FIRST
// `## [` heading — below the preamble, above the newest release. A file whose
// first heading IS a release entry (the EN root, no preamble) prepends as
// before.
export function changelogInsert(content, entry) {
  const lines = content.split('\n');
  const idx = lines.findIndex((l) => /^## \[/.test(l));
  if (idx === -1) return entry + content;
  lines.splice(idx, 0, ...entry.split('\n'));
  return lines.join('\n');
}

// captureTestCount — the release manager's baseline bump needs the real
// unit-test count of the tree it just gated. TAP prints "# pass N"; the old
// spec reporter printed "✔ N passing"; Node ≥ 20's spec reporter closes with
// "ℹ pass N" (the login shell's node on this machine is 24 — CAR-281 bumped no
// baseline). All may be absent (run-12) — null then, and the caller skips the
// bump rather than documenting a guess.
export function captureTestCount(gatesOutput) {
  const tap = gatesOutput.match(/^# pass (\d+)\s*$/m);
  if (tap) return parseInt(tap[1], 10);
  const spec = gatesOutput.match(/✔\s+(\d+)\s+passing/);
  if (spec) return parseInt(spec[1], 10);
  const current = gatesOutput.match(/^\s*\u2139\s+pass\s+(\d+)\s*$/m);
  if (current) return parseInt(current[1], 10);
  return null;
}

// baselineBump — the no-blanket-version-sweep grader fails every release
// commit whose SDD baselines still name the previous version (v1.271.9 and
// v1.271.10 both red this way, each needing a babysitter push). The release
// manager owns the bump: the "Current count" line moves to a "Count as of"
// history line naming the previous version, and the new current line carries
// the gated tree's real count.
export function baselineBump(conventions, version, count, date) {
  if (count === null) return conventions;
  const curRe = /- Current count as of \*\*(v[\d.]+)\*\*: \*\*(\d+)\*\* unit[^\n]*/;
  const m = conventions.match(curRe);
  if (!m) return conventions;
  const prevLine = `- Count as of **${m[1]}**: **${m[2]}** unit + **210** Playwright (see the CHANGELOG entry for ${m[1]})`;
  const curLine = `- Current count as of **${version}**: **${count}** unit + **210** Playwright (${version} — the swarm release; the release manager bumped this baseline from the gated tree's own test count, ${date})`;
  return conventions.replace(curRe, curLine + '\n' + prevLine);
}

// currentBaselineCount — the unit count CONVENTIONS names as current, i.e. the number
// a release moves. Null when the line is absent: never a guess.
export function currentBaselineCount(conventions) {
  const m = conventions.match(/Current count as of \*\*v[\d.]+\*\*: \*\*(\d+)\*\*/);
  return m ? parseInt(m[1], 10) : null;
}

// repoStateRecord — the release manager's PROJECT-CONTEXT repo-state record. The
// no-blanket-version-sweep grader reads every "<prev> → <count> tests" arrow in that
// file, newest first: the newest record must START where the next one ended (a
// continuous chain) and END at the CONVENTIONS baseline. v1.271.18 (CAR-283) shipped
// a record with no arrow at all — the chain ended at 8563 while CONVENTIONS had moved
// to 8614, main went red at the release commit, and the tag waited on a manual docs
// push. prev is the end of the first arrow from the head record on: the head's own
// end, or — when the head record is arrowless, as v1.271.18's was — the next
// record's end, which is where the chain the grader sees actually starts. Without any
// arrow the CONVENTIONS baseline (fallbackPrev) starts the chain; with neither, the
// record is written without an arrow and the pre-push evals stop the release.
export function repoStateRecord(context, { version, count, date, note, fallbackPrev = null }) {
  if (count === null || count === undefined) return context;
  const headRe = /> \*\*Repo state\.\*\* v[\d.]+ \(/;
  const head = context.match(headRe);
  if (!head) return context;
  let prev = fallbackPrev;
  const arrow = context.slice(head.index).match(/(\d+) → (\d+) tests/);
  if (arrow) prev = parseInt(arrow[2], 10);
  // The note is free text from the issue title: one line, and its arrows (a title may
  // read "cap 100 → 300") must not read as chain records.
  const text = String(note ?? '').replace(/\s+/g, ' ').replace(/→/g, '->').trim();
  const chain = prev === null ? '' : `${prev} → ${count} tests: `;
  const body = `**${version}**${text ? ` — ${text}` : ''}; the baseline and chain live in docs/sdd/CONVENTIONS.md`;
  return context.replace(headRe, `> **Repo state.** ${version} (${date} — ${chain}${body}) (\n> previous state: `);
}

// rotateReadmeRelease — the release manager's README banner + badge rotation.
// The banner block at the top of every README*.md carries the lead (the
// `> **🆕 …` line) and the trail (the next `> **… vX.Y.Z …**` blockquote line —
// "Previous …" in EN, "Предыдущий релиз …" in RU, and so on). On a release:
// the lead's version token moves to the new one, the trail's version token
// becomes the version this release moved away from, and the language-
// independent badges (release-vX-blue, releases/tag/vX, tests-N%20passed)
// follow when the gated test count is known, and the lead's localized trailing
// test count moves with them (the count is END-ANCHORED on the lead line, so
// every locale's wording works — see the comment in the body). Guards: when
// the lead does not carry oldVersion the content is returned untouched — a
// hand-edited banner is never guessed at.
export function rotateReadmeRelease(content, newVersion, oldVersion, testCount) {
  if (!content.includes(oldVersion)) return content;
  const lines = content.split('\n');
  const limit = Math.min(lines.length, 40);
  let leadIdx = -1;
  let trailIdx = -1;
  for (let i = 0; i < limit; i++) {
    if (!lines[i].startsWith('> **')) continue;
    if (leadIdx === -1) {
      if (lines[i].includes('🆕') && lines[i].includes(oldVersion)) leadIdx = i;
      continue;
    }
    if (!lines[i].includes('🆕') && /v\d+\.\d+\.\d+/.test(lines[i])) { trailIdx = i; break; }
  }
  if (leadIdx === -1) return content;
  lines[leadIdx] = lines[leadIdx].replace(oldVersion, newVersion);
  if (testCount != null) {
    // The lead's trailing test count is fully localized ("Tests 8450." EN,
    // "Pruebas: 8450." ES, "Тесты: 8450." RU, "テスト 8450。" JA, "टेस्ट 8450।" HI,
    // "டெஸ்ட்கள் 8450." TA — Tamil letters carry \p{M} combining marks, so the
    // word class must include them — "测试 8450。" ZH …), so the replacement is
    // END-ANCHORED: the last word + number + sentence punctuation at the
    // line's tail. A lead that does not end this way (no count at all) is
    // left alone.
    lines[leadIdx] = lines[leadIdx].replace(
      /([\p{L}\p{M}]+(?:\s*[:：]\s*|\s+))(\d+)([.。।]?)[ \t]*$/u,
      (m, words, num, punct) => `${words}${testCount}${punct}`,
    );
  }
  if (trailIdx !== -1) {
    const m = lines[trailIdx].match(/v\d+\.\d+\.\d+/);
    if (m) lines[trailIdx] = lines[trailIdx].replace(m[0], oldVersion);
  }
  // badges: release-vX-blue / releases/tag/vX / tests-N%20passed — only
  // rewritten when the tree's gated test count is known, so a null count
  // never produces an empty badge number.
  if (testCount != null) {
    const esc = oldVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (let i = 0; i < limit; i++) {
      lines[i] = lines[i]
        .replace(new RegExp('release-' + esc + '-blue', 'g'), `release-${newVersion}-blue`)
        .replace(new RegExp('releases/tag/' + esc, 'g'), `releases/tag/${newVersion}`)
        .replace(/tests-\d+%20passed/g, `tests-${testCount}%20passed`);
    }
  }
  return lines.join('\n');
}

export function acquireLock(lock) {
  const claims = () => {
    const fd = openSync(lock, 'wx'); // exclusive create — no exists/write race
    writeSync(fd, String(process.pid));
    closeSync(fd);
  };
  try {
    claims();
    return true;
  } catch {
    // exists → who holds it?
  }
  let holder = 0;
  try {
    holder = parseInt(readFileSync(lock, 'utf8').trim(), 10);
  } catch { /* unreadable → treated as no holder */ }
  const alive = holder > 0 && (() => {
    try { process.kill(holder, 0); return true; } catch (e) { return /** @type {any} */ (e).code === 'EPERM'; }
  })();
  if (!alive) {
    unlinkSync(lock); // dead holder (or no readable PID): take over
    claims();
    return true;
  }
  throw new Error(`another swarm instance holds the lock (.task-board/lock) — holder PID ${holder}`);
}

// prGateCommand — the PR CI gate as one shell command. It POLLS the authoritative JSON
// buckets until they settle and never rests on `gh pr checks --watch`: gh's watch loop
// breaks out on ANY failed refresh (a transient API error, an empty rollup for a moment)
// and exits non-zero, and the bucket read right after saw a queued job as a failure —
// PR #662 (CAR-284) was green all along while the train stopped on "Unit + integration
// (node 18) pending". Earlier live defects (2026-11-28, CAR-281/CAR-282): gh 2.98 has no
// `--require-passing` (the gate exited 1 on "unknown flag" and the first PR was merged
// unchecked), and a just-opened PR has no checks registered yet.
//   - a fail or a cancel settles the gate at once: a real failure is never waited out;
//   - a still-pending check keeps it polling up to maxSec (a hung job is a failure too);
//   - a failed read is retried, up to five times in a row;
//   - no checks registered within the first window is a failure.
export function prGateCommand(prRef, { attempts = 30, sleepSec = 10, pollSec = 20, maxSec = 90 * 60 } = {}) {
  if (!/^\d+$/.test(String(prRef))) throw new Error(`PR number must be digits, got "${String(prRef).slice(0, 40)}"`);
  for (const [name, value] of Object.entries({ attempts, sleepSec, pollSec, maxSec })) {
    if (!/^\d+$/.test(String(value))) throw new Error(`${name} must be a non-negative integer, got "${String(value).slice(0, 20)}"`);
  }
  return `if [ "\${SWARM_CI_GATE:-on}" = "off" ]; then
  echo "LOCAL-GATE: Actions are billing-locked (owner decision 2026-12-11) — the full browser regression replaces CI"
  npm run test:e2e:browser
  exit $?
fi
n=0
for i in $(seq 1 ${attempts}); do
  n=$(gh pr view ${prRef} --json statusCheckRollup --jq '.statusCheckRollup | length' 2>/dev/null || echo 0)
  [ "\${n:-0}" -gt 0 ] && break
  sleep ${sleepSec}
done
[ "\${n:-0}" -gt 0 ] || { echo "no checks were registered for PR ${prRef} in $(( ${attempts} * ${sleepSec} ))s"; exit 1; }
unread=0; waited=0
while :; do
  if ! counts=$(gh pr checks ${prRef} --json bucket --jq '[(map(select(.bucket == "fail" or .bucket == "cancel")) | length), (map(select(.bucket == "pending")) | length)] | @tsv' 2>/dev/null); then
    unread=$((unread + 1))
    [ "\${unread}" -lt 5 ] || { echo "PR ${prRef}: the checks could not be read \${unread} times in a row"; exit 1; }
    sleep ${sleepSec}; waited=$((waited + ${sleepSec})); continue
  fi
  unread=0
  failed=\${counts%%$'\\t'*}; pending=\${counts##*$'\\t'}
  if [ "\${failed:-0}" -gt 0 ]; then
    echo "PR ${prRef}: a check failed or was cancelled"
    gh pr checks ${prRef} --json bucket,name --jq '.[] | select(.bucket == "fail" or .bucket == "cancel") | "  " + .bucket + "  " + .name' 2>/dev/null || true
    exit 1
  fi
  if [ "\${pending:-0}" -gt 0 ]; then
    [ "\${waited}" -lt ${maxSec} ] || { echo "PR ${prRef}: still pending after $(( ${maxSec} / 60 )) min"; exit 1; }
    sleep ${pollSec}; waited=$((waited + ${pollSec})); continue
  fi
  echo "PR ${prRef}: all checks passed"
  exit 0
done`;
}

// resolvePrUrl — the PR the release manager gates and merges: the one `gh pr create`
// printed, else the one the branch already has (a cycle that died after opening its PR
// runs again on the same branch, create then fails with "already exists", and the PR
// that exists is the one to continue with — its CI included), else null.
export function resolvePrUrl(createOutput, existingUrl) {
  const created = String(createOutput || '').match(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+/);
  if (created) return created[0];
  const existing = String(existingUrl || '').trim().match(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/);
  return existing ? existing[0] : null;
}

// priorVerification — the note a parallel verification round left for the executor
// (.task-board/verified-<IDENTIFIER>.md: what it verified and pinned, with its commits).
// The executor's round on a pre-developed branch is the dearest part of a cycle (≈60 model
// turns, ~25 minutes), and under the plan's 5-hour quota it is paid for twice when the same
// verification was already done in parallel. The note lets the executor confirm instead of
// rediscover; the gates and the review still judge the branch as a whole.
export function priorVerification(dir, identifier) {
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(String(identifier))) return '';
  try { return readFileSync(resolve(dir, `verified-${identifier}.md`), 'utf8').trim().slice(0, 1500); } catch { return ''; }
}

// progressJournal — the executor's round journal (.swarm/progress.md in the task branch's
// checkout): state, next step, known problems, rejected approaches. CAR-354: round 2/3 and a
// reviewer RETURN start from a fresh context, and an executor that had lost it repeated the
// experiments an earlier round had already rejected (CAR-287, attempts 2 and 3). The journal
// is the executor's own record, so it is passed on only when it names THIS task: the worktree
// outlives a cycle and an ignored file survives its reset, so the file present may be the
// previous task's. Absent, blank or foreign → nothing, and the caller passes no block.
// Bounded: the journal rides in the prompt, next to the RETURN notes.
export function progressJournal(root, identifier) {
  const id = String(identifier ?? '');
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(id)) return '';
  let text = '';
  try { text = readFileSync(resolve(root, '.swarm', 'progress.md'), 'utf8').trim(); } catch { return ''; }
  if (!text) return '';
  return new RegExp(`(^|[^A-Za-z0-9])${id}(?![A-Za-z0-9])`).test(text) ? text.slice(0, 4000) : '';
}

// roundContext — what the executor is told beyond the issue: the block appended to "This is
// development round N." in roles/executor.md, assembled in the order the executor needs it.
//   - the gates' tail or the reviewer's notes — every round that has them;
//   - the progress journal — rounds ≥ 2 only (CAR-354): round 1 of a fresh task has no
//     earlier round to remember, and a restarted cycle reads the file itself (the role
//     prompt has the executor read it at the start of every round);
//   - the parallel verification note — round 1 only, see priorVerification.
export function roundContext({ round, reviewNotes = '', journal = '', prior = '' }) {
  let out = reviewNotes ? `\nREVIEWER RETURNED THIS CHANGE WITH NOTES — address every point:\n${reviewNotes}` : '';
  if (round >= 2 && journal) {
    out += `\n\nPROGRESS JOURNAL — your own record from an earlier round of this task, pasted in by the orchestrator. It is what was already tried: do not repeat a rejected approach and do not reopen a known problem unless what you see now disproves it.\n${journal}`;
  }
  if (prior) {
    out += `\n\nPRIOR VERIFICATION OF THIS BRANCH — done earlier with the executor's rules by a parallel agent; its commits are on the branch:\n${prior}\nConfirm it instead of rediscovering it: check what it says it verified and pinned, run the tests it names, and look only for gaps it does not cover. A concrete gap is still yours to fix.`;
  }
  return out;
}

// taskOfSubject — the task a commit subject names as its owner, or null when it names none.
// The swarm writes an owner in two places: the executor's commits END with the identifier
// (`fix(x): what (parent #7478) — CAR-293`, under GitHub's squash marker once merged:
// `… — CAR-293 (#678)`), and the PR title the orchestrator opens STARTS with it
// (`CAR-287: title (#668)`). An identifier anywhere else is a mention, not an owner:
// `release: v1.271.25 (swarm CAR-293)` names the task and is still not its work.
// Identifiers follow the clerk's grammar (parsePickOutput): upper case.
export function taskOfSubject(subject) {
  const s = String(subject ?? '').trim().replace(/\s*\(#\d+\)$/, '');
  const end = s.match(/(?:^|[^A-Za-z0-9-])([A-Z][A-Z0-9]*-\d+)$/);
  if (end) return end[1];
  const start = s.match(/^([A-Z][A-Z0-9]*-\d+)(?![A-Za-z0-9-])/);
  return start ? start[1] : null;
}

// salvageDecision — the reflog rescue's verdict on the commits that mention the issue (the
// `--all` window plus origin/main's own PR merges), newest first; each carries its sha, its
// subject and whether it is already an ancestor of origin/main. Two commits are never
// re-applied (CAR-366):
//   - another task's: its subject names that task as the owner, however loudly the body
//     mentions this issue. It is no evidence of this task's work either.
//   - any commit of a task that is already RELEASED: its own squash is on origin/main, so
//     the commits still mentioning it are stale copies, not lost work. CAR-287's four sit
//     ABOVE its squash in the `--all` window (stale local branches, an un-pruned
//     remote-tracking ref and a backup branch keep its pre-squash commits reachable);
//     cherry-picked, they re-ship — or revert — a released change.
// `merged` is what the Done path may take as evidence: the task's squash when there is one,
// else the newest already-merged commit that is not another task's — the CAR-269 guard
// there still demands the PR marker.
export function salvageDecision(cands, identifier) {
  const foreign = [];
  let fresh = '', merged = null, squash = null;
  for (const c of cands) {
    const owner = taskOfSubject(c.subject);
    if (owner && owner !== identifier) { foreign.push({ ...c, owner }); continue; }
    if (!c.merged) { if (!fresh) fresh = c.sha; continue; } // newest own unmerged match
    if (!merged) merged = c;
    if (!squash && owner === identifier && /\(#\d+\)\s*$/.test(c.subject)) squash = c;
  }
  return { rescue: squash ? '' : fresh, merged: squash || merged, released: !!squash, foreign };
}

// runForShaCommand — the workflow run of exactly the given commit on main, or a
// failure. `gh run list --limit 1` after a fixed sleep can still name the
// previous commit's run, and the train would go on without this commit's CI.
export function runForShaCommand(workflow, sha, { attempts = 30, sleepSec = 10 } = {}) {
  if (!/^[\w.-]+\.ya?ml$/.test(String(workflow))) throw new Error(`workflow must be a file name, got "${String(workflow).slice(0, 60)}"`);
  if (!/^[0-9a-f]{7,40}$/.test(String(sha))) throw new Error(`sha must be hex, got "${String(sha).slice(0, 40)}"`);
  return `id=
for i in $(seq 1 ${attempts}); do
  id=$(gh run list --workflow=${workflow} --branch main --limit 10 --json databaseId,headSha --jq ".[] | select(.headSha==\\"${sha}\\") | .databaseId" | head -1)
  [ -n "$id" ] && break
  sleep ${sleepSec}
done
[ -n "$id" ] || { echo "no ${workflow} run for commit ${sha}"; exit 1; }
echo "$id"`;
}

// jobsAllGreen — `gh run view --json jobs` rendered as `name: conclusion` lines
// is green only when every job succeeded or was skipped (the live leg is opt-in).
export function jobsAllGreen(jobsText) {
  const lines = String(jobsText).split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return false;
  return lines.every((l) => /: (success|skipped)$/.test(l));
}

// taskWorktreePaths — the worktrees that are the pre-development of THIS task, as
// `git worktree list --porcelain` names them. The develop queue (outside this repository)
// checks every task out in its own worktree on `dev/<task>`, in a directory named
// `develop/wt/<task>`; an agent that wandered off the branch still leaves that directory
// behind, so both name the task. The main worktree is listed first and is never answered:
// the janitor below must not aim `worktree remove` at the human's checkout, whatever
// branch it is on (git refuses that too). Nothing matches → [].
export function taskWorktreePaths(porcelain, identifier) {
  const id = String(identifier ?? '');
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(id)) return [];
  const task = id.toLowerCase();
  const found = [];
  let first = true, path = null, mine = false;
  for (const line of String(porcelain ?? '').split('\n')) {
    if (line.startsWith('worktree ')) {
      if (mine) found.push(path);
      path = first ? null : line.slice('worktree '.length);
      mine = path !== null && path.endsWith(`/develop/wt/${task}`);
      first = false;
    } else if (path && line === `branch refs/heads/dev/${task}`) {
      mine = true;
    }
  }
  if (mine) found.push(path);
  return found;
}

// cleanupWorktrees — the janitor at the tail of a SUCCESSFUL cycle (CAR-364). On
// 2026-12-04 nine worktrees of the parallel pre-development filled the disk to 100%:
// five agents died on ENOSPC and the train stopped at a release tail — nothing removed a
// task's worktree and its `dev/<task>` branch once the task was Done. After Linear Done
// this removes what is left of THIS task, each step only on what exists, so a second run
// finds nothing and still ends well: the worktree (`--force`: an interrupted agent leaves
// untracked files, which a clean-only removal refuses; a locked one is git's to keep), the
// stale registrations of every worktree, the local branch. A refusal is reported, never
// thrown — the issue is already Done, and the pipeline's catch would comment "swarm
// failed" on a shipped task. `exec` is the shell runner; the tests hand in a scripted one.
// Returns the one-line summary it logs, or null for something that is not a task identifier.
export async function cleanupWorktrees(identifier, exec = sh) {
  const id = String(identifier ?? '');
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(id)) return null;
  const dev = `dev/${id.toLowerCase()}`;
  const why = (r) => short(r.err || r.all || r.out || `exit ${r.code}`, 160);
  const parts = [];
  try {
    const wts = taskWorktreePaths((await exec('git worktree list --porcelain')).out, id);
    if (!wts.length) parts.push('no worktree');
    for (const wt of wts) {
      // One shell argument, whatever the path holds: a quote is written as '\''.
      const r = await exec(`git worktree remove --force '${wt.replace(/'/g, `'\\''`)}'`);
      parts.push(r.code === 0 ? `worktree ${wt} removed` : `worktree ${wt} NOT removed (${why(r)})`);
    }
    const prune = await exec('git worktree prune');
    parts.push(prune.code === 0 ? 'pruned' : `prune FAILED (${why(prune)})`);
    // show-ref --verify --quiet: exit 0 for an existing branch, 1 for a missing one.
    if ((await exec(`git show-ref --verify --quiet refs/heads/${dev}`)).code === 0) {
      const del = await exec(`git branch -D ${dev}`);
      parts.push(del.code === 0 ? `${dev} deleted` : `${dev} NOT deleted (${why(del)})`);
    } else {
      parts.push(`no ${dev} branch`);
    }
  } catch (e) {
    parts.push(`FAILED (${short(String(e), 160)})`);
  }
  const summary = parts.join(' · ');
  log(`  worktree hygiene: ${summary}`);
  return summary;
}

// ---------- prod tester ----------
// CAR-373: remote QA was dispatched the moment the deploy answered ok=true. Run
// 47476381150 (v1.271.28, 2026-12-05) then collected 502s on every route for eight and a
// half minutes and went red, while the same job was green on the releases before and
// after — a race with the production settle, not a defect of the task. The prod tester
// waits for the production now (awaitProdSettled), retries the race once (remoteQa) and
// names the attempt in the evidence (qaEvidenceLines).

const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
// What the evidence says when there is no origin to ask — the one signal the owner gets.
const PROD_ORIGIN_MISSING = "PROD_URL is not set (or is not an https origin) in the orchestrator's environment";

// prodProbeOrigin — the deployed web-ui's origin the settle probe polls: `PROD_URL` from
// the orchestrator's own environment (the workflow's own name for it), an https origin
// and nothing else ("https://example.org"). Unset, or anything else → null, and the wait
// is skipped with a notice. The hostname is deliberately not this repository's to know —
// CI keeps it a secret and every remote-QA script redacts it — so it is never defaulted.
export function prodProbeOrigin(env = process.env) {
  const origin = String(env.PROD_URL ?? '').trim().replace(/\/+$/, '');
  if (!origin) return null;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:' && u.pathname === '/' && !u.username && !u.password && !u.search && !u.hash) return origin;
  } catch { /* not a URL */ }
  return null;
}

// pingProbe — one GET of `<origin>/api/ping`, the route the edge serves without
// credentials: `{ ok: true, version }`, where version is what the PROCESS loaded at boot
// (routes/health.mjs) — a deploy that copied files without restarting answers the
// previous release. An observation, never a throw: a timeout, a reset or a refused
// connection is `{ status: 0, error }`, for pingVerdict to name.
export async function pingProbe(url, { timeoutMs = 15_000, fetchImpl = globalThis.fetch } = {}) {
  try {
    const res = await fetchImpl(url, { headers: { accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
    return { status: res.status, body: (await res.text()).slice(0, 2048) };
  } catch (e) {
    // The cause's code says the most (ECONNREFUSED, ENOTFOUND, ECONNRESET); a DOMException
    // is its name (TimeoutError); fetch's own bare TypeError says nothing, its message does.
    const why = e?.cause?.code || (e?.name === 'TypeError' ? e?.message : e?.name) || e;
    return { status: 0, error: short(why, 80) };
  }
}

// pingVerdict — what one probe answer means for the release: 'ok' only for HTTP 200,
// ok:true and exactly the released version. Anything else is the reason it was not.
export function pingVerdict(probe, version) {
  const status = probe?.status ?? 0;
  if (!status) return `no answer (${probe?.error ? fromAlphabet(probe.error, ERROR_CHARS, 80) : 'request failed'})`;
  if (status !== 200) return `http ${fromAlphabet(status, DIGITS, 3)}`;
  let body;
  try { body = JSON.parse(probe.body); } catch { return 'http 200 with a non-JSON body'; }
  if (body?.ok !== true) return 'http 200 without ok:true';
  if (body.version !== version) return `version ${loggableVersion(body.version)}, expected ${version}`;
  return 'ok';
}

// fromAlphabet — network text as it may reach the cycle log (CodeQL js/http-to-file-access
// #829/#830): every character is COPIED FROM the constant alphabet, never from the answer —
// a character the alphabet lacks becomes '?'. So the log line carries no byte of the response
// (status, body or error text), only characters this file itself spells.
const DIGITS = '0123456789';
const ERROR_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ._:-';
export function fromAlphabet(value, alphabet, max) {
  const text = String(value ?? '').slice(0, max);
  let out = '';
  for (const ch of text) {
    let copy = '?';
    for (const allowed of alphabet) if (allowed === ch) { copy = allowed; break; }
    out += copy;
  }
  return out;
}

// loggableVersion — the version a probe answered, as it may be written to the cycle log:
// only a plain x.y.z is carried over, its characters copied from DIGITS and '.'; anything
// else is '?'.
export function loggableVersion(v) {
  if (typeof v !== 'string' || !/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(v)) return '?';
  return fromAlphabet(v, `${DIGITS}.`, 20);
}

// awaitProdSettled — the wait before every remote-QA dispatch. `/api/ping` is polled until
// it answers healthy `needed` times in a row, `intervalMs` apart — HTTP 200, ok:true and
// exactly the released version; anything else (a 502, a timeout, the previous release
// still loaded) starts the row again. Bounded at `maxWaitMs`: a production that does not
// settle is an error, and nothing is dispatched. Without an origin there is nothing to
// ask — the wait is skipped and says so: never a guessed host, and never a cycle blocked
// on a missing variable. `probe`, `sleep` and `now` are injectable; the defaults are the
// real ones. The origin never reaches a log line or an error: /api/ping is all they name.
export async function awaitProdSettled({ origin, version, probe = pingProbe, sleep = sleepMs, now = Date.now, needed = 3, intervalMs = 20_000, maxWaitMs = 20 * 60_000, timeoutMs = 15_000 }) {
  if (!origin) {
    log(`  prod settle wait: skipped — ${PROD_ORIGIN_MISSING}`);
    return { skipped: PROD_ORIGIN_MISSING, probes: 0 };
  }
  const started = now();
  let row = 0, probes = 0, healthy = 0, last = '';
  for (;;) {
    const verdict = pingVerdict(await probe(`${origin}/api/ping`, { timeoutMs }), version);
    probes++;
    if (verdict === 'ok') healthy++, row++;
    else row = 0, last = verdict;
    log(`  prod probe ${probes} (/api/ping): ${verdict}${verdict === 'ok' ? ` — ${row}/${needed}` : ''}`);
    if (row >= needed) {
      log(`  prod settled: ${needed} healthy probes in a row at version ${version}`);
      return { skipped: false, needed, probes, healthy, elapsedMs: now() - started };
    }
    if (now() - started + intervalMs > maxWaitMs) {
      throw new Error(`prod did not settle within ${Math.round(maxWaitMs / 60_000)} min after the deploy — ${probes} probe(s) of /api/ping, last answer: ${last}`);
    }
    await sleep(intervalMs);
  }
}

// qaSettleRace — whether a RED run failed by the settle race: its failed-step log carries
// a 502 or a `Failed to fetch` FINDING of the regression report — an `http` /
// `http-error` / `console-error` row (`| ja | health | http-error | 502 /api/health |`,
// `| pt-BR | / | http | shell returned 502 |`). Presence, not "every finding": the three
// real red runs also carry `no-title` / `lang` rows, which is what a page that never
// loaded leaves behind. Anchored on the kind cell on purpose — a provider's own `502` in
// the live-LLM table (run 47439644554) and `502` inside a timestamp (run 45117341651) are
// not the race. The report escapes a pipe inside a cell as `\|` and a backslash as `\\`,
// so a detail is escape pairs and plain characters: a backslash is ONLY the first half of
// a pair — the one way to advance keeps the scan linear (a class that also took a lone
// backslash had two, and stalled on a malformed row).
export function qaSettleRace(failedLog) {
  for (const row of String(failedLog ?? '').matchAll(/\|\s*(?:http|http-error|console-error)\s*\|((?:\\.|[^|\\\n])*)\|/g)) {
    if (/\b502\b|Failed to fetch/.test(row[1])) return true;
  }
  return false;
}

// NEWEST_QA_RUN — the newest `workflow_dispatch` run of remote-qa.yml, or nothing when there
// is none. `workflow_dispatch` is the only event `gh workflow run` creates; `--event` keeps a
// push to claude/** (the same workflow runs its site and link jobs for those) and the weekly
// schedule out of the answer — neither is a dispatch, and either can register while a poll waits.
const NEWEST_QA_RUN = "gh run list --workflow=remote-qa.yml --event workflow_dispatch --limit 1 --json databaseId --jq '.[0].databaseId // empty'";

// qaRunIdCommand — the run a `gh workflow run` dispatch just created, or a failure. gh
// 2.98 prints no id for a dispatch, so the run is identified by what changed: the NEWEST
// dispatch run — the same read remoteQa takes right before the dispatch (`previous`, ''
// when there was none) — is polled until it is another run than that one. A dispatch is not
// listed the instant it is made, so the first polls normally still name `previous`; for
// the QA retry `previous` is the red run this cycle has just watched, and answering the
// second dispatch with it would read its verdict twice. The newest run is compared, never
// a list filtered and then read: what sits behind the newest is OLDER runs, and a dispatch
// not listed yet would be answered by the one just behind (the first version did exactly
// that — CAR-373 review — and on a workflow of hundreds of runs that is every dispatch).
export function qaRunIdCommand(previous = '', { attempts = 18, sleepSec = 10 } = {}) {
  if (!/^\d*$/.test(String(previous))) throw new Error(`run id must be digits or empty, got "${String(previous).slice(0, 40)}"`);
  for (const [name, value] of Object.entries({ attempts, sleepSec })) {
    if (!/^\d+$/.test(String(value))) throw new Error(`${name} must be a non-negative integer, got "${String(value).slice(0, 20)}"`);
  }
  return `prev='${previous}'
id=
for i in $(seq 1 ${attempts}); do
  id=$(${NEWEST_QA_RUN})
  if [ -n "$id" ] && [ "$id" != "$prev" ]; then break; fi
  id=
  sleep ${sleepSec}
done
[ -n "$id" ] || { echo "no remote-qa.yml run was registered"; exit 1; }
echo "$id"`;
}

// remoteQa — the prod tester: the settle wait, the dispatch, the verdict — and, when the
// first run is red by the settle race, ONE retry whose result is the verdict.
//   - before every dispatch: awaitProdSettled;
//   - the run is identified by qaRunIdCommand (the newest dispatch run, once it is not the
//     one that was newest right before the dispatch), watched, and its jobs read; green only
//     when the watch exited 0 AND every job succeeded or was skipped (jobsAllGreen);
//   - a red run is read once (`--log-failed`): the race signature (qaSettleRace) earns a
//     pause and a second dispatch, nothing else does — a red second run, a red run without
//     the signature, or a log that cannot be read are the verdict at once;
//   - the result names the attempt, and qaEvidenceLines writes it into the Done evidence.
// `exec` is the shell runner; the tests hand in a scripted one, with a scripted probe,
// sleep and clock.
export async function remoteQa({ exec = sh, live = false, version, origin = prodProbeOrigin(), probe, sleep = sleepMs, now = Date.now,
  needed, intervalMs, maxWaitMs, timeoutMs, retryPauseMs = 3 * 60_000 } = {}) {
  const dispatch = `gh workflow run remote-qa.yml --ref main -f perf=true${live ? ' -f live=true' : ''}`;
  const runs = [];
  for (let attempt = 1; ; attempt++) {
    const settled = await awaitProdSettled({ origin, version, probe, sleep, now, needed, intervalMs, maxWaitMs, timeoutMs });
    // What is newest RIGHT BEFORE the dispatch — not before the wait, which can take minutes.
    const before = await exec(NEWEST_QA_RUN);
    if (before.code !== 0) throw new Error(`cannot read the newest remote-qa run (exit ${before.code}): ${short(before.err || before.all || before.out, 200)}`);
    const previous = before.out.trim();
    if (previous && !/^\d+$/.test(previous)) throw new Error(`cannot identify the newest remote-qa run ("${short(previous, 60)}") — nothing dispatched`);
    const sent = await exec(dispatch);
    if (sent.code !== 0) throw new Error(`remote QA could not be dispatched (exit ${sent.code}): ${short(sent.err || sent.all || sent.out, 300)}`);
    const found = await exec(qaRunIdCommand(previous));
    if (found.code !== 0) throw new Error(`no remote-qa run was registered for attempt ${attempt}: ${short(found.all || found.out, 300)}`);
    const id = found.out.trim().split('\n').filter(Boolean).pop();
    if (!/^\d+$/.test(id ?? '')) throw new Error(`cannot identify the remote-qa run of attempt ${attempt} ("${short(id, 60)}") — nothing watched`);
    const watch = await exec(`gh run watch ${id} --exit-status`, { timeoutMs: 90 * 60_000 });
    const jobs = (await exec(`gh run view ${id} --json jobs --jq '.jobs[] | "\\(.name): \\(.conclusion)"'`)).out.trim();
    const green = watch.code === 0 && jobsAllGreen(jobs);
    runs.push({ attempt, id, jobs, green, settled });
    if (green) {
      log(`  remote QA green — attempt ${attempt} of ${runs.length} (run ${id})`);
      return { version, attempt, of: runs.length, id, jobs, green, settled, retryPauseMs, runs };
    }
    log(`  remote QA red — attempt ${attempt} (run ${id}): ${short(jobs, 300)}`);
    const final = `remote QA is not green (attempt ${attempt} of ${attempt}, run ${id}): ${short(jobs, 600)}`;
    if (attempt > 1) throw new Error(final);
    const failedLog = await exec(`gh run view ${id} --log-failed`);
    if (failedLog.code !== 0) throw new Error(`${final} — no retry: its failed-step log could not be read (exit ${failedLog.code})`);
    if (!qaSettleRace(failedLog.all)) throw new Error(`${final} — no retry: its failed-step log carries no 502 / Failed-to-fetch finding`);
    log(`  attempt ${attempt} was red by the 502 / Failed-to-fetch race — one retry after a ${Math.round(retryPauseMs / 60_000)} min pause`);
    await sleep(retryPauseMs);
  }
}

// qaEvidenceLines — the two bullets the Linear Done evidence carries about the prod test:
// what the settle wait saw, and which attempt the QA passed on — `attempt 1 of 1`, or
// `attempt 2 of 2` with the red first run named.
export function qaEvidenceLines({ version, attempt, of, id, settled, retryPauseMs, runs }) {
  const wait = settled.skipped
    ? `skipped — ${settled.skipped}`
    : `${settled.needed} healthy probes in a row at version ${version} — ${settled.probes} probe(s) over ${Math.round(settled.elapsedMs / 1000)} s`;
  const retried = attempt === 1
    ? ''
    : ` — attempt 1 (run ${runs[0].id}) was red by the 502 / Failed-to-fetch race and was retried once after a ${Math.round(retryPauseMs / 60_000)} min pause`;
  return [
    `Prod settle wait${attempt === 1 ? '' : ` (attempt ${attempt})`}: ${wait}`,
    `Prod QA (remote-qa perf): attempt ${attempt} of ${of}, run ${id}${retried}`,
  ];
}

// ---------- the pipeline (CAR-374) ----------
// The train used to run one task at a time — about an hour each, half of it the gates, the
// review and the release tail — while the develop fleet cut its branches in parallel. Now up
// to `SWARM_PIPELINE_WIDTH` tasks are PREPARED at once (executor → gates → review →
// documenter, each in a tree of its own) and only the release tail is one at a time: two
// tails at once bump the same version and tag the same commit.

// freeSpaceKb — the space free on the disk a path sits on, in KB as `df -k` counts it (the
// blocks available to an ordinary user); null when it cannot be measured — never a guess.
export function freeSpaceKb(path = ROOT) {
  try {
    const s = statfsSync(path);
    return Math.floor((Number(s.bavail) * Number(s.bsize)) / 1024);
  } catch { return null; }
}

const positiveInt = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

// What a lane costs on disk before it is opened: a tree of this repository is a few hundred
// MB (140–370 MB each on 2026-12-04, when nine of them filled the disk and five agents died
// on ENOSPC) — 1 GiB a lane.
const DEFAULT_PIPELINE_WIDTH = 2;
const DEFAULT_MIN_FREE_KB = 1048576;

// pipelineWidth — how many tasks the train prepares at once. Every executor is its own
// opencode process in its own tree, so a lane is opened only for each `SWARM_MIN_FREE_KB` of
// free space, never more than `SWARM_PIPELINE_WIDTH`; short of space the pipeline narrows to
// one lane, and a disk that cannot be measured counts as short — the train still runs, one
// task at a time, as it did before. A value that is not a positive number is the default.
export function pipelineWidth({ width, minFreeKb, freeKb } = {}) {
  const perLane = positiveInt(minFreeKb ?? process.env.SWARM_MIN_FREE_KB, DEFAULT_MIN_FREE_KB);
  const lanes = freeKb === null || freeKb === undefined ? 0 : Math.floor(freeKb / perLane);
  return Math.max(1, Math.min(positiveInt(width ?? process.env.SWARM_PIPELINE_WIDTH, DEFAULT_PIPELINE_WIDTH), lanes));
}

// laneTree — a cycle step of one task, run in the lane of its tree: the step's shell commands
// and workers run there (never in another task's checkout), and its log lines carry the task's
// identifier. `step` is async; what it answers is what the lane answers.
export const laneTree = (issue, tree, step) => LANE.run({ tree, tag: issue.identifier }, step);

// taskTreePath — the checkout that is this task's own, beside the train's
// (`train/parent/web-ui-<task>`, the identifier in lower case like the develop queue's
// `wt/car-<n>`), or null for anything outside the clerk's identifier grammar.
export function taskTreePath(identifier, root = ROOT) {
  const id = String(identifier ?? '');
  if (!/^[A-Z][A-Z0-9]*-\d+$/.test(id)) return null;
  return resolve(root, '..', `web-ui-${id.toLowerCase()}`);
}

// shellArg — one shell argument, whatever the path holds: a quote is written as '\''.
const shellArg = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const present = (p) => { try { lstatSync(p); return true; } catch { return false; } };

// namesWorktree — whether `git worktree list --porcelain` names this directory, compared as
// the disk has it (a temp dir may sit behind a symbolic link). The task's tree is reused only
// when it is a worktree of this repository.
export function namesWorktree(porcelain, tree) {
  if (!tree) return false;
  const real = (p) => { try { return realpathSync(resolve(p)); } catch { return resolve(p); } };
  const want = real(tree);
  return String(porcelain ?? '').split('\n')
    .filter((line) => line.startsWith('worktree '))
    .some((line) => real(line.slice('worktree '.length)) === want);
}

// openTaskTree — the task's tree exists when this returns. Absent, it is created as a linked
// worktree at origin/main (the stale registrations of deleted directories are pruned first);
// present, it must be the task's own worktree and is left as it is — an interrupted cycle's
// tree still holds the task's journal. Anything else at the path — a plain directory, a
// worktree of another repository — is refused by name and never removed or reused: a lane
// would run its cycle in a checkout that is not the task's, and on every retry.
// Its node_modules is the train checkout's install, by symlink: the gates, the version bump
// and the evals need it, an install per tree is minutes and hundreds of MB, and it is what
// the develop queue does for its worktrees. Both git commands run from the train's checkout:
// the lane may be entered already, and the tree does not exist yet.
// `exec` is the shell runner; the tests hand in a scripted one.
export async function openTaskTree(tree, { exec = sh, modules = resolve(ROOT, 'node_modules'), link = symlinkSync } = {}) {
  if (present(tree)) {
    const known = await exec('git worktree list --porcelain', { cwd: ROOT });
    if (known.code !== 0) throw new Error(`cannot read the worktree list of ${ROOT} (exit ${known.code}): ${short(known.err || known.all || known.out, 200)}`);
    if (!namesWorktree(known.out, tree)) throw new Error(`${tree} is there and is not a worktree of this repository — the task is not prepared in it; remove or rename the directory`);
  } else {
    await exec('git worktree prune', { cwd: ROOT });
    const added = await exec(`git worktree add -q --detach ${shellArg(tree)} origin/main`, { cwd: ROOT });
    if (added.code !== 0) throw new Error(`cannot create the task tree ${tree}: ${short(added.err || added.all || added.out || `exit ${added.code}`, 200)}`);
  }
  const install = resolve(tree, 'node_modules');
  if (existsSync(modules) && !present(install)) link(modules, install);
  return tree;
}

// removeTaskTree — the task's own tree once the task is finished (Linear Done, or Canceled):
// the stale registrations pruned, the tree removed (`--force`: an interrupted agent leaves
// untracked files), the registrations pruned again. Never the train's own checkout, and never
// a failure: the issue is already closed, and the pipeline's failure comment on a shipped
// task would be false. A directory that is no worktree of this repository stays — git
// refuses, and the refusal is reported. It runs from the train's checkout: a tree cannot
// remove itself. Returns the one-line summary it logs, or null for the train's own checkout.
export async function removeTaskTree(tree, exec = sh) {
  if (!tree || resolve(tree) === ROOT) return null;
  const why = (r) => short(r.err || r.all || r.out || `exit ${r.code}`, 160);
  const parts = [];
  try {
    await exec('git worktree prune', { cwd: ROOT });
    if (!present(tree)) {
      parts.push('no task tree');
    } else {
      const r = await exec(`git worktree remove --force ${shellArg(tree)}`, { cwd: ROOT });
      parts.push(r.code === 0 ? `task tree ${tree} removed` : `task tree ${tree} NOT removed (${why(r)})`);
      if (r.code === 0) await exec('git worktree prune', { cwd: ROOT });
    }
  } catch (e) {
    parts.push(`FAILED (${short(String(e), 160)})`);
  }
  const summary = parts.join(' · ');
  log(`  task tree hygiene: ${summary}`);
  return summary;
}

// carryJournal — the task's progress journal moves with the task between the train's checkout
// and a tree of its own. The executor reads `.swarm/progress.md` where it works, and that is
// not always where the last round wrote it: a tree kept by an earlier run still holds the
// journal while the next run prepares the task alone, and a fresh tree has none while the
// checkout does. Only THIS task's journal moves — a file naming another task is never taken —
// and whole (the file, not the slice the prompt carries); where the task already has a journal
// at least as new, nothing moves. Answers whether one moved, and never throws: a journal that
// cannot be read or copied is lost, not a failed cycle.
export function carryJournal(from, to, identifier) {
  try {
    if (!from || !to || resolve(from) === resolve(to)) return false;
    const file = resolve(from, '.swarm', 'progress.md');
    const target = resolve(to, '.swarm', 'progress.md');
    if (!progressJournal(from, identifier)) return false;
    if (progressJournal(to, identifier) && statSync(target).mtimeMs >= statSync(file).mtimeMs) return false;
    mkdirSync(resolve(to, '.swarm'), { recursive: true });
    copyFileSync(file, target);
    return true;
  } catch { return false; }
}

// retireTaskTree — the tree an earlier run left for THIS task, taken away before a cycle that
// prepares it alone. A lane that failed, was parked or was killed keeps its tree, and the tree
// keeps the task's branch checked out: git checks a branch out in one worktree at a time, so
// the train's checkout would be refused it. The journal goes into the checkout first — the
// executor reads it there — then the tree goes; the branch and its commits are the
// repository's and stay. Nothing left → null. A tree that survives the attempt is an error:
// the branch may be held there, and the cycle must not run an executor on a HEAD that is not
// the task's branch.
export async function retireTaskTree(issue, exec = sh) {
  const tree = taskTreePath(issue && issue.identifier);
  if (!tree || resolve(tree) === ROOT || !present(tree)) return null;
  // A directory that is no worktree of this repository was never a lane: it holds no branch,
  // so it refuses the checkout nothing. It is left where it is and the cycle goes on — a
  // checkout refused for another reason stops at its own exit code.
  const known = await exec('git worktree list --porcelain', { cwd: ROOT });
  if (known.code === 0 && !namesWorktree(known.out, tree)) {
    log(`  ${tree} is there and is not a worktree of this repository — left as it is; it holds no branch of ${issue.identifier}`);
    return null;
  }
  const carried = carryJournal(tree, ROOT, issue.identifier);
  log(`  the tree an earlier run left for ${issue.identifier} is retired before the lone cycle${carried ? ' — its progress journal goes into the checkout' : ''}`);
  const summary = await removeTaskTree(tree, exec);
  if (present(tree)) throw new Error(`the tree an earlier run left for ${issue.identifier} could not be removed (${summary}) — a branch checked out there is refused to the train's checkout`);
  return summary;
}

// pidAlive — whether a process with this PID exists: EPERM means it exists and belongs to
// another user.
const pidAlive = (pid) => {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
};

// withReleaseLock — the release tail, strictly one at a time. The lock is a directory made
// with one atomic mkdir, `.task-board/release.lock`, carrying its holder's PID in `pid`: two
// tails at once would bump the same version and tag the same commit. The conveyor awaits each
// tail and `.task-board/lock` refuses a second orchestrator on one board; the lock is the
// belt under both — whoever reaches the tail, one at a time. A holder whose PID is dead is
// stale and its lock is taken over; a live holder is waited for, polled. A lock without a
// readable PID is given a grace period (its maker is between the mkdir and the write) and is
// stale after it. The lock is released when `fn` returns or throws, and only when the PID in
// it is still this process's own. `sleep` and `now` are injectable; the defaults are the real ones.
export async function withReleaseLock(lock, fn, { sleep = sleepMs, now = Date.now, pollMs = 15_000, graceMs = 60_000, maxWaitMs = 6 * 60 * 60_000 } = {}) {
  const pidIn = (dir) => {
    try { return parseInt(readFileSync(resolve(dir, 'pid'), 'utf8').trim(), 10) || 0; } catch { return 0; }
  };
  // staleDir — a lock directory nobody holds: its PID is dead, or it carries none and is
  // older than the grace period.
  const staleDir = (dir) => {
    const holder = pidIn(dir);
    if (holder > 0) return !pidAlive(holder);
    try { return now() - statSync(dir).mtimeMs > graceMs; } catch { return true; }
  };
  const started = now();
  let polls = 0;
  for (;;) {
    try { mkdirSync(lock); break; } catch (e) { if (!e || e.code !== 'EEXIST') throw e; }
    if (staleDir(lock)) {
      // Claimed by an atomic rename before it is removed, so two waiters that found the same
      // dead holder cannot both take the lock over — and looked at once more: a live holder
      // whose lock was re-created in between is put back, not removed.
      const gone = `${lock}.stale.${process.pid}`;
      try { renameSync(lock, gone); } catch (e) { if (e.code !== 'ENOENT') throw e; continue; }
      if (!staleDir(gone)) { try { renameSync(gone, lock); } catch {} continue; }
      rmSync(gone, { recursive: true, force: true });
      continue;
    }
    if (now() - started >= maxWaitMs) throw new Error(`the release lock is held by PID ${pidIn(lock)} for more than ${Math.round(maxWaitMs / 60_000)} min — the release tail did not run`);
    await sleep(pollMs);
    polls++;
  }
  try { writeFileSync(resolve(lock, 'pid'), String(process.pid)); }
  catch (e) { rmSync(lock, { recursive: true, force: true }); throw e; }
  log(`  release lock taken${polls ? ` after ${polls} poll(s)` : ''}`);
  try { return await fn(); }
  finally { if (pidIn(lock) === process.pid) rmSync(lock, { recursive: true, force: true }); }
}

// syncWithMain — before a release: has main moved on since the branch was cut — another
// release of this train, a train beside it, a human PR? `git rev-list --count
// HEAD..origin/main` after a fetch answers it; at zero nothing happens. Otherwise the branch
// takes the fresh main in (`git merge --no-edit`), and the gates run AGAIN on the merged
// tree: the review and the green gates were for the branch as it was, not for the branch on
// top of a release it has never seen. A merge that does not go in cleanly is aborted and is
// an error; so is a red gate — nothing is pushed, opened or tagged. It is the tail's FIRST
// step, inside the release lock: checked any earlier, another tail could land a release in
// between. `gate` runs the gates; `exec` is the shell runner — the tests script both.
export async function syncWithMain(branch, gate, { exec = sh } = {}) {
  const fetch = await exec('git fetch origin -q');
  if (fetch.code !== 0) throw new Error(`cannot fetch origin before the release (exit ${fetch.code}): ${short(fetch.err || fetch.all || fetch.out, 200)}`);
  const behind = parseInt((await exec('git rev-list --count HEAD..origin/main')).out.trim() || '0', 10);
  if (!behind) return { behind: 0, gates: null };
  log(`  main moved on by ${behind} commit(s) while this task was prepared — the branch takes it in, and the gates run again`);
  await assertOnBranch(branch, 'merge', exec);
  const merge = await exec('git merge --no-edit origin/main');
  if (merge.code !== 0) {
    await exec('git merge --abort');
    throw new Error(`the fresh main does not merge into ${branch} (exit ${merge.code}): ${short(merge.all, 400)} — nothing is pushed, opened or tagged`);
  }
  await assertOnBranch(branch, 'regate', exec);
  const gates = await gate();
  if (!gates || gates.code !== 0) throw new Error('gates failed on the fresh main — nothing is pushed, opened or tagged');
  return { behind, gates };
}

// runBatch — one conveyor batch: every task of it is PREPARED at once (prepare runs for
// all of them before any is waited on to finish), then every prepared task is RELEASED
// strictly one at a time, in the order the batch was picked. A task whose preparation
// fails, or that has nothing to release (parked by --no-release, already merged, canceled),
// releases nothing — and it does not stop the lane beside it, whose work is done and ships.
// Nothing is lost either: after the batch's tails the first failure is thrown, so the run
// ends as it always did, with that error. What it answers is what its lanes answered — a
// lane that failed answers null — so the run sees a task the lanes parked (`--no-release`).
// `prepare` and `release` are the cycle's two steps; the tests hand in scripted ones.
export async function runBatch(batch, { prepare, release } = {}) {
  const settled = await Promise.allSettled(batch.map((task) => prepare(task)));
  const failures = [];
  for (let i = 0; i < settled.length; i++) {
    const s = settled[i];
    if (s.status === 'rejected') { failures.push(s.reason); continue; }
    if (!s.value || s.value.ready === false) continue;
    try { await release(s.value, batch[i]); } catch (e) { failures.push(e); }
  }
  if (failures.length) throw failures[0];
  return settled.map((one) => (one.status === 'fulfilled' ? one.value : null));
}

async function main() {
  if (!existsSync(resolve(ROOT, 'package.json'))) throw new Error('run from the web-ui repo root');
  mkdirSync(LOGS, { recursive: true });
  acquireLock(resolve(STATE, 'lock'));

  try {
    if (FALLBACK_MODEL && !FALLBACK) log(`  SWARM_FALLBACK_MODEL is not a \'<provider>/<model>\' — ignored: an exhausted quota pauses the train`);
    logFile = resolve(LOGS, `cycle-${Date.now()}.log`);
    for (let done = 0; done < MAX_TASKS;) {
      // (d) how many tasks this batch prepares at once: the configured width, by the free disk
      // space — MEASURED, for every batch, from the disk as it is then, so a tree an earlier
      // batch kept is already taken off. The measurement is passed in on purpose: asked without
      // it, the width is one lane for an unmeasured disk, and the pipeline never engages.
      const width = PIN ? 1 : pipelineWidth({ freeKb: freeSpaceKb() });
      log(`pipeline: ${width} lane(s)${PIN ? ` — pinned to ${PIN}` : ''}`);

      // An infrastructure failure before the pick touches no issue: it is tagged, so the
      // run ends as infrastructure (exit code 3) and the driver returns the attempt.
      // The quota pause is consulted before the pick — a paused train starts no worker.
      const pause = readQuotaState(QUOTA_FILE).paused;
      if (pause) throw pauseRefusal(pause);
      const clean = await sh('git status --porcelain');
      if (clean.out.trim()) throw infraFailure('tree', 'working tree is not clean — aborting before pick');
      const reset = await sh('git fetch origin -q && git checkout -q --detach origin/main');
      if (reset.code !== 0) throw infraFailure('tree', `working tree could not be reset to origin/main (git exited ${reset.code}) — aborting before pick${reset.err ? `: ${short(reset.err, 200)}` : ''}`);

      // A batch is picked and claimed whole before any of it is prepared.
      const batch = [];
      for (let i = 0; i < Math.min(width, MAX_TASKS - done); i++) {
        // A pick or a claim that fails after the first task leaves that task claimed: the
        // batch is what was picked before the failure — never a task stranded In Progress.
        const tried = await (async () => {
          try {
            const issue = await pickIssue();
            return { issue };
          } catch (error) { return { error }; }
        })();
        if (tried.error) {
          if (!batch.length) throw tried.error;
          log(`  pick failed — preparing the ${batch.length} task(s) picked before it (${short(String(tried.error), 160)})`);
          break;
        }
        const issue = tried.issue;
        // A dry run ends at its first answer, so an empty queue says so here, where the pick loop
        // stops for it — not after the dry-run break, which an empty queue never reaches.
        if (!issue) {
          if (DRY) log('queue empty — no Todo issues labeled `swarm`.');
          break;
        }
        log(`picked ${issue.identifier}: ${issue.title}`);
        if (DRY) { log('dry-run: would claim → develop → gates → review → document → release → prod-QA → Done.'); break; }
        try { await claimIssue(issue); }
        catch (e) {
          // The tasks claimed before it are still prepared; this one stays Todo for the next run.
          if (!batch.length) throw e?.code === INFRA_CODE ? e : new Error(`claim: ${short(String(e))}`);
          log(`  claim failed for ${issue.identifier} — it stays Todo; preparing the ${batch.length} task(s) claimed before it (${short(String(e), 160)})`);
          break;
        }
        batch.push(issue);
      }
      if (DRY) break;
      if (!batch.length) { log('queue empty — no Todo issues labeled `swarm`.'); break; }
      log(`=== tasks ${done + 1}–${done + batch.length} of ${MAX_TASKS}: ${batch.map((i) => i.identifier).join(', ')} — prepared together, released one at a time ===`);
      // (a) A task prepared beside another gets a tree of its own; alone, it runs in the
      // train's own checkout, as every task did — and where the driver's HEAD sentinel
      // reads it from the checkout line to the push line.
      const treeOf = (issue) => (batch.length === 1 ? ROOT : taskTreePath(issue.identifier));
      const parked = await runBatch(batch, {
        prepare: async (issue) => {
          const tree = treeOf(issue);
          const out = await prepareLane(issue, tree);
          // Already merged, or canceled: the task is finished and its tree goes with it. A
          // failure keeps the tree — the branch and the journal stay for the next run.
          if (out.done && tree !== ROOT) await removeTaskTree(tree);
          return out;
        },
        release: async (out, issue) => {
          await laneTree(issue, treeOf(issue), () => reported(issue, () => ship(out, issue)));
          if (treeOf(issue) !== ROOT) await removeTaskTree(treeOf(issue));
        },
      });
      // `--no-release` parks a task after ACCEPT + document, and a parked task ended the run
      // before the pipeline: the batch it was prepared in is the run's last.
      if (parked.some((out) => out && out.parked)) {
        log('--no-release: a task of this batch is parked after ACCEPT + document — the run stops here, as a parked task always ended it.');
        break;
      }
      done += batch.length;
    }
  } finally {
    try { unlinkSync(resolve(STATE, 'lock')); } catch {}
  }
}

// prepareLane — one lane of a batch as the run executes it: inside the lane of the task's
// tree, its checkout is made ready and then the cycle runs — ONE reported step. Before the
// pipeline everything after the claim sat in one try/catch that reported the failure on the
// issue; a tree that cannot be retired or opened is a failure like any other, and it must
// reach the issue too — never a claimed task with nothing but its "claimed" comment. Alone,
// the tree an earlier run left for the task holds its branch, and git checks a branch out in
// one worktree at a time: it is retired before the cycle enters the checkout. Beside another,
// the task's tree is opened and takes the checkout's journal along. `cycle` is the cycle;
// `report` is what a failure reaches; the tests script all of them.
export async function prepareLane(issue, tree, { open = openTaskTree, retire = retireTaskTree, carry = carryJournal, cycle = prepare, report } = {}) {
  return laneTree(issue, tree, () => reported(issue, async () => {
    if (tree === ROOT) await retire(issue);
    if (tree !== ROOT) await open(tree);
    if (tree !== ROOT) carry(ROOT, tree, issue.identifier);
    return cycle(issue, tree);
  }, report));
}

// prepare — one task's cycle up to the release: the develop loop (executor ↔ reviewer, the
// deterministic TESTER between rounds), then the documenter. It runs in the lane of its task
// — the train's checkout or a tree of its own — and answers what the release tail needs:
// `ready` (false for a parked, merged or canceled task — nothing to release), and `done`
// when the task is finished without a release.
async function prepare(issue, tree) {
  const branch = `swarm/${issue.identifier.toLowerCase()}`;
  let verdict = null, devStatus = null, devSummary = '', story = null, mergedDone = false;
  // ---- develop (executor ↔ reviewer loop, deterministic TESTER between rounds)
  let reviewNotes = '';
  let gatesOutput = '';
  let round = 0;
  for (; round < MAX_ROUNDS; round++) {
    log(`-- round ${round + 1}/${MAX_ROUNDS}: develop`);
    // v1.5: reuse a task branch that already carries salvaged work — wiping it
    // with -B destroyed an executor's committed round (the run-5 class of loss).
    // But an EMPTY stale branch (aborted run, zero commits ahead) is a
    // liability: it pins the executor to a possibly ancient base (the run-6
    // class: CAR-266 started on a pre-1.271.6 tree). developCheckout resets
    // the former and continues the latter.
    let salvage = parseInt((await sh(`git rev-list --count origin/main..${branch} 2>/dev/null || echo 0`)).out.trim() || '0', 10);
    if (salvage === 0) {
      // The branch is pushed at release time, so an interrupted cycle's finished
      // work can exist ONLY on origin (the local branch was reset by an aborted
      // start): restore it locally before the -B wipe erases it (CAR-287, twice
      // in one morning).
      const onOrigin = await sh(`git ls-remote --exit-code --heads origin ${branch} 2>/dev/null`);
      if (onOrigin.code === 0) {
        const originRef = `origin/${branch}`;
        await sh(`git fetch origin -q ${branch}`);
        const originAhead = parseInt((await sh(`git rev-list --count origin/main..$originRef 2>/dev/null || echo 0`)).out.trim() || '0', 10);
        if (originAhead > 0) {
          await sh(`git branch -f ${branch} ${originRef}`);
          salvage = originAhead;
          log(`  branch ${branch} restored from ${originRef} (${originAhead} commit(s))`);
        }
      }
    }
    // The exit code is read: a checkout git refuses (a dirty reused tree, a branch held in
    // another worktree) leaves HEAD somewhere else, and an executor started there works a
    // whole round on a tree that is not the task's before the first sentinel stops the cycle.
    const checkedOut = await sh(developCheckout(branch, salvage));
    if (checkedOut.code !== 0) throw new Error(`cannot check out ${branch} in ${tree} (exit ${checkedOut.code}): ${short(checkedOut.err || checkedOut.all || checkedOut.out, 300)} — the round stops before an executor starts`);
    if (salvage > 0) log(`  branch ${branch} carries ${salvage} salvaged commit(s) — continuing`);
    // round 1 only: the note a parallel verification round left on this branch (priorVerification)
    const prior = round === 0 ? priorVerification(STATE, issue.identifier) : '';
    // The journal lives in the task branch's checkout, so it is read after the checkout.
    const journal = progressJournal(tree, issue.identifier);
    if (round > 0) log(journal ? `  progress journal handed to the executor (${journal.length} chars)` : '  no progress journal from an earlier round');
    const dev = await worker('executor', {
      IDENTIFIER: issue.identifier, TITLE: issue.title, ROUND: String(round + 1),
      DESCRIPTION: `(fetch the full issue BODY of EXACTLY ${issue.identifier} — the issue named in this prompt's ISSUE header; never fetch or implement any other issue's body, even if a Linear search surfaces one; never read or judge the issue STATE — the orchestrator owns the lifecycle)`,
      REVIEW_NOTES: roundContext({ round: round + 1, reviewNotes, journal, prior }),
    }, { timeoutMs: EXEC_MS });
    // The executor's round is over, and everything below measures HEAD — the commit
    // count, the rescue's cherry-pick (which writes onto whatever is checked out) —
    // so the checkout must still be the task branch.
    await assertOnBranch(branch, 'salvage');
    const dev1 = extractDev(dev.tail);
    const countAhead = () => sh('git rev-list --count origin/main..HEAD').then((r) => parseInt(r.out.trim() || '0', 10));
    const ahead = await countAhead();
    // CAR-370: the tree sentinel. Everything from here on — the commit count below,
    // the rescue's cherry-pick, the gates, the review, the push — reads HEAD, never
    // the working tree. A round that declares its tree the task's work has what it
    // left uncommitted committed NOW, so the tree the gates run on is the tree that
    // will be reviewed and pushed; then the count is read again, since it decides
    // "done". (The HEAD sentinel ran first: nothing is committed onto a foreign branch.)
    const leftovers = await commitLeftovers(issue.identifier, { declared: declaresWork(ahead, dev1.status) });
    const commits = leftovers ? await countAhead() : ahead;
    // The tree is the truth: a committed branch goes to the gates even if the
    // executor's summary line claims otherwise (gates + review are the arbiters).
    devStatus = commits > 0 ? 'done' : (dev1.status === 'done' ? 'blocked' : dev1.status);
    devSummary = (leftovers ? `(the orchestrator committed ${leftovers.count} uncommitted change(s) the executor left) ` : '') + dev1.summary;
    log(`  commits on branch: ${commits}; executor status: ${dev1.status} → using ${devStatus}`);
    // Run-5 lesson: an executor that reports "already-implemented" may have FOUND
    // its own lost work — a previous cycle's branch was recreated with -B and the
    // commit survived only in the reflog. Rescue it instead of canceling.
    if (devStatus !== 'done' && dev1.status !== 'not-reproducible') {
      const found = await sh(`git log --all --grep="${issue.identifier}" --pretty=%H -5`, { timeoutMs: 60_000 });
      // CAR-366: origin/main is asked on its own for the task's PR merges. The `--all`
      // window is the five newest matches across every ref, and a released task's
      // squash sits BELOW the stale copies of its own commits there (CAR-287: 5th of 20).
      const shipped = await sh(`git log origin/main --fixed-strings --grep="${issue.identifier}" --grep="(#" --all-match --pretty=%H -50`, { timeoutMs: 60_000 });
      const subjectOf = async (sha) => (await sh(`git log -1 --format=%s ${sha}`)).out.trim();
      const cands = [];
      for (const cand of found.out.trim().split('\n')) {
        if (!/^[0-9a-f]{7,40}$/.test(cand)) continue;
        const anc = await sh(`git merge-base --is-ancestor ${cand} origin/main && echo ancestor || echo fresh`);
        cands.push({ sha: cand, merged: !anc.out.includes('fresh'), subject: await subjectOf(cand) });
      }
      for (const cand of shipped.out.trim().split('\n')) {
        if (!/^[0-9a-f]{7,40}$/.test(cand) || cands.some((c) => c.sha === cand)) continue;
        cands.push({ sha: cand, merged: true, subject: await subjectOf(cand) });
      }
      const pick = salvageDecision(cands, issue.identifier);
      for (const c of pick.foreign) log(`  salvage candidate ${c.sha.slice(0, 9)} is ${c.owner}'s ("${c.subject.slice(0, 60)}") — another task's commit is never re-applied`);
      const sha = pick.rescue;
      const mergedSha = pick.merged ? pick.merged.sha : '';
      if (pick.released) log(`  ${issue.identifier} is already released — its squash ${mergedSha.slice(0, 9)} is on origin/main; no commit is re-applied`);
      if (!sha && mergedSha) {
        // Run-6 truth: the executor's work is ALREADY merged to main — the task is
        // done, not blocked. Close it with evidence instead of failing.
        // FALSE-DONE guard (CAR-269, closed twice on infra commits): a merge
        // candidate counts only when its subject carries a PR-squash marker
        // `(#NNN)` — swarm work always lands through a PR, while infra/doc
        // commits that merely MENTION the identifier ("… CAR-269 tracks …")
        // are direct pushes without one.
        const subj = pick.merged.subject;
        if (!/\(#\d+\)\s*$/.test(subj)) {
          log(`  salvage candidate ${mergedSha.slice(0, 9)} lacks a PR marker ("${subj.slice(0, 60)}") — not merged work, continuing`);
        } else {
          const ev = `**Already merged to main** — the executor's work is commit ${mergedSha.slice(0, 9)} (an ancestor of origin/main; CI green on the containing run). Nothing left to ship.`;
          await doneIssue(issue, ev);
          log(`already merged: ${mergedSha.slice(0, 9)} — issue closed as Done`);
          mergedDone = true; break;
        }
      }
      if (sha) {
        log(`  reflog rescue: found lost work ${sha.slice(0, 9)} for ${issue.identifier} — cherry-picking`);
        const cp = await sh(`git cherry-pick ${sha}`);
        const after = parseInt((await sh('git rev-list --count origin/main..HEAD')).out.trim() || '0', 10);
        if (cp.code === 0 && after > 0) {
          devStatus = 'done'; devSummary = `(rescued from lost branch commit ${sha.slice(0, 9)}) ${devSummary}`;
          log(`  rescued: ${after} commit(s) on the branch — proceeding to gates`);
        } else {
          await sh('git cherry-pick --abort');
        }
      }
    }
    if (devStatus !== 'done') break;

    log('-- tester: deterministic gates (npm run test:ci)');
    await assertOnBranch(branch, 'tester');
    await assertCleanTree('tester');
    const gates = await sh('npm run test:ci', { timeoutMs: 30 * 60_000 });
    gatesOutput = `${gates.all || ''}\n${gates.tail || ''}`;
    // v1.7: the gate verdict is the EXIT CODE. node --test exits non-zero on any
    // failure regardless of the reporter format (TAP prints "# pass N", the spec
    // reporter prints "✔ …" — parse nothing, trust the code). A green run with a
    // missing summary line is still green (run-12: worktree login shells resolve
    // a different node whose spec reporter has no "# pass" at all).
    if (gates.code !== 0) {
      // A gate that failed on infrastructure (a full disk) is not the task's red:
      // feeding it back spends a round on a failure nobody can fix in the diff.
      const infra = gateInfra(gates.all);
      if (infra) throw infraFailure(infra, `the test gate failed on infrastructure (${infra}) — the round is not spent. Output tail:\n${short(gates.all.slice(-1500), 1500)}`);
      if (round + 1 < MAX_ROUNDS) {
        reviewNotes = `The test gate failed. Output tail:\n${short(gates.all.slice(-1500), 1500)}`;
        log(`  gates FAILED — feeding output back to the executor`);
        continue;
      }
      throw new Error(`gates failed after ${MAX_ROUNDS} rounds`);
    }
    log('  gates green (exit 0)');

    log(`-- round ${round + 1}: review`);
    await assertOnBranch(branch, 'reviewer');
    await assertCleanTree('reviewer');
    const diff = await sh(`git diff origin/main HEAD`);
    const v = await reviewVerdict(reviewerVars({
      identifier: issue.identifier, title: issue.title,
      description: '(the executor fetched the issue body; judge the diff below)',
      diff: diff.all,
    }));
    if (v.verdict === 'ACCEPT') { verdict = v; log('  verdict: ACCEPT'); break; }
    reviewNotes = v.notes;
    log(`  verdict: RETURN — ${short(v.notes, 160)}`);
  }
  if (mergedDone) {
    await cleanupWorktrees(issue.identifier);
    log('finished: work already merged — issue closed as Done');
    return { ready: false, done: true };
  }
  if (devStatus !== 'done') {
    if (devStatus === 'blocked') {
      await failIssue(issue, 'executor', 'reported blocked — the branch and the board are left for human review');
      throw new Error('executor reported blocked');
    }
    await cancelIssue(issue, `executor reported "${devStatus}"`);
    log(`finished: ${devStatus} — issue canceled`);
    return { ready: false, done: true };
  }
  if (!verdict) {
    await failIssue(issue, 'review', `no ACCEPT in ${MAX_ROUNDS} rounds; branch ${branch} kept for human review`);
    throw new Error(`review: no ACCEPT in ${MAX_ROUNDS} rounds`);
  }

  // ---- document (артист)
  log('-- documenter');
  await assertOnBranch(branch, 'documenter');
  await assertCleanTree('documenter');
  const stat = await sh(`git diff --stat origin/main HEAD`);
  const doc = await worker('documenter', {
    IDENTIFIER: issue.identifier, TITLE: issue.title,
    DEV_SUMMARY: devSummary || '(no summary)', DIFF_STAT: short(stat.out, 1200),
  }, { timeoutMs: 8 * 60_000 });
  const { fixed, notes, story: docStory, prTitle } = parseDocumenterOutput(doc.tail);
  story = docStory;
  log(`  story: ${short(story, 120)}`);

  if (NO_RELEASE) { log('--no-release: parked after ACCEPT + document.'); return { ready: false, parked: true }; }

  return { ready: true, verdict, story, prTitle, devSummary, gatesOutput, fixed, notes };
}

// ship — the release tail and Linear Done. The tail runs under the release lock, strictly
// one at a time, and its first step is the fresh main (syncWithMain): the review and the
// green gates were for the branch as it was cut. The Done evidence, the branch and the
// worktree hygiene follow the lock, so the next tail starts while the clerk writes.
async function ship(out, issue) {
  const branch = `swarm/${issue.identifier.toLowerCase()}`;
  const { verdict, story, prTitle, fixed, notes, gatesOutput: gated } = out;
  const ciOff = process.env.SWARM_CI_GATE === 'off';
  let gatesOutput = gated;
  // The release is cut in the lane's tree: a task prepared beside another carries its own checkout.
  const tree = LANE.getStore()?.tree ?? ROOT;
  const { ver, prUrl, qa, today } = await withReleaseLock(resolve(STATE, 'release.lock'), async () => {
    // ---- release manager
    log('-- release manager: PR');
    // (в) Another release may have landed on main while this task was prepared — the lane
    // beside it, another train, a human PR. The branch takes it in and the gates run again,
    // before anything is pushed.
    const sync = await syncWithMain(branch, async () => {
      const again = await sh('npm run test:ci', { timeoutMs: 30 * 60_000 });
      gatesOutput = again.all;
      return again;
    });
    if (sync.gates) log('  gates green on the fresh main (exit 0)');
    // The first side effect of the cycle: the branch push, then the PR, then the tag.
    await assertOnBranch(branch, 'release');
    await assertCleanTree('release');
    assertReviewed(verdict);
    // v2.0: the dev loop commits the branch but never pushes — gh pr create
    // with --head needs the branch ON ORIGIN (all three run-15 cycles died here).
    const pushBr = await sh(`git push -u origin ${branch}`, { timeoutMs: 300_000 });
    if (pushBr.code !== 0) throw new Error(`branch push failed: ${short(pushBr.all)}`);
    const prBody = resolve(STATE, `pr-body-${issue.identifier}.md`);
    writeFileSync(prBody, `${story}\n\nSwarm cycle: dev(${MAX_ROUNDS} rounds max) → gates → review(ACCEPT) → release.`);
    const pr = await sh(`gh pr create --head ${branch} --title ${shellQuote(prTitleFor(issue.identifier, prTitle))} --body-file ${shellQuote(prBody)}`, { timeoutMs: 120_000 });
    // a cycle that died after opening its PR runs again on the same branch: create
    // then fails with "already exists", and the PR that exists is the one to continue
    // with — its CI included (CAR-284: PR #662 was green while the gate misread a
    // queued job, and the restarted cycle had nothing to continue with).
    const prUrl = resolvePrUrl(pr.out, null)
      || resolvePrUrl(null, (await sh(`gh pr view ${branch} --json url --jq .url`)).out);
    if (!prUrl) throw new Error(`gh pr create failed: ${short(pr.all)}`);
    const prNumber = prUrl.split('/').pop();
    // The PR CI gate is the hard gate: the checks are polled until they settle, and
    // anything but a clean pass stops the cycle. CAR-281 was merged with its checks pending.
    // LOCAL-GATE (owner decision 2026-12-11): with SWARM_CI_GATE=off the gate runs the full
    // browser regression locally (Actions are billing-locked), and the merge takes --admin
    // because the branch-protection checks can never go green.
    const gate = await sh(prGateCommand(prNumber), { timeoutMs: 60 * 60_000 + (ciOff ? 30 * 60_000 : 0) });
    if (gate.code !== 0) throw new Error(`PR gate failed (exit ${gate.code}): ${short(gate.all.slice(-1200), 1200)}`);
    const merge = await sh(`gh pr merge ${prNumber} --squash --delete-branch${ciOff ? ' --admin' : ''}`, { timeoutMs: 300_000 });
    if (merge.code !== 0) throw new Error(`pr merge failed: ${short(merge.all)}`);
    log(`  merged: ${prUrl}`);

    await sh('git fetch origin -q && git checkout -q --detach origin/main');
    // capture the version this release moves AWAY from, before the bump
    let uiPrevVer = null;
    try { uiPrevVer = JSON.parse(readFileSync(resolve(tree, 'package.json'), 'utf8')).version || null; } catch {}
    const verOut = await sh('npm version patch --no-git-tag-version');
    const ver = verOut.out.trim().replace(/^v/, '');
    // README banners + badges rotate with the release (the release script
    // used to rotate CHANGELOGs but never READMEs — three releases shipped
    // with a stale EN lead before the manual sweeps caught up). oldVersion
    // is the version this bump moved away from; testsCount comes from the
    // gated tree.
    log(`-- release manager: v${ver} (changelog ×18 + QA prompt)`);
    // Baselines: the no-blanket-version-sweep grader reds every release
    // commit whose SDD baselines still name the previous version (the
    // v1.271.9/v1.271.10 class). Bump CONVENTIONS from the gated tree's
    // own count; PROJECT-CONTEXT's repo-state record carries the same count
    // as the end of its chain arrow (v1.271.18 shipped without one — CAR-283).
    const testCount = captureTestCount(gatesOutput);
    if (testCount !== null) {
      const today2 = new Date().toISOString().slice(0, 10);
      const convPath = resolve(tree, 'docs/sdd/CONVENTIONS.md');
      try {
        const conventions = readFileSync(convPath, 'utf8');
        const prevCount = currentBaselineCount(conventions);
        writeFileSync(convPath, baselineBump(conventions, `v${ver}`, testCount, today2));
        const pcPath = resolve(tree, '.claude/PROJECT-CONTEXT.md');
        writeFileSync(pcPath, repoStateRecord(readFileSync(pcPath, 'utf8'), {
          version: `v${ver}`, count: testCount, date: today2, fallbackPrev: prevCount,
          note: `${prTitle}, shipped by the agent swarm`,
        }));
      } catch (err) {
        log(`  (baseline bump skipped: ${err && err.code === 'ENOENT' ? 'file absent' : 'write failure'})`);
      }
    } else {
      log('  (baseline bump skipped: no test count in the gates output)');
    }

    const today = new Date().toISOString().slice(0, 10);
    const entry = (fixedLabel, notesLabel) =>
      `## [${ver}] — ${today}\n\n### ${fixedLabel}\n${fixed}\n\n### ${notesLabel}\n${notes}\n\n`;
    const changelog = readFileSync(resolve(tree, 'CHANGELOG.md'), 'utf8');
    writeFileSync(resolve(tree, 'CHANGELOG.md'), changelogInsert(changelog, entry('Fixed', 'Notes')));
    for (const [file, [f, nn]] of Object.entries(LOCALES)) {
      const p = resolve(tree, file);
      try {
        writeFileSync(p, changelogInsert(readFileSync(p, 'utf8'), entry(f, nn)));
      } catch (err) {
        if (err && err.code === 'ENOENT') log(`  (locale mirror absent — skipped: ${file})`);
        else throw err; // a write failure (EROFS/EMFILE/…) must not masquerade as "absent"
      }
    }
    mkdirSync(resolve(tree, 'qa/archive/superseded-prompts'), { recursive: true });
    for (const f of readdirSync(resolve(tree, 'qa'))) {
      if (/^QA-REGRESSION-PROMPT-v.+\.md$/.test(f)) {
        const from = resolve(tree, 'qa', f); const to = resolve(tree, 'qa/archive/superseded-prompts', f);
        await sh(`mv -f "${from}" "${to}"`);
      }
    }
    writeFileSync(resolve(tree, `qa/QA-REGRESSION-PROMPT-v${ver}.md`),
      `# QA regression prompt — v${ver}\n\nSwarm release (${issue.identifier}). Story: ${story}\n\n- Gates at ship time: see the CHANGELOG entry for ${ver} and the release workflow run.\n- Spot check: ${prTitle} behaves as described; no regressions on the touched surfaces.\n`);

    // README banners + badges rotate with the release (the release script
    // used to rotate CHANGELOGs but never READMEs — three releases shipped
    // with a stale EN lead before the manual sweeps caught up). The lead
    // 🆕 line takes v<ver>, the trail line takes the version this release
    // moved away from, badges follow. Skipped when the pre-bump version
    // is unknown (a hand-maintained banner is never guessed at).
    if (uiPrevVer && uiPrevVer !== ver) {
      const readmeFiles = ['README.md', ...readdirSync(tree).filter((n) => /^README\..+\.md$/.test(n))];
      for (const f of readmeFiles) {
        const rp = resolve(tree, f);
        try {
          writeFileSync(rp, rotateReadmeRelease(readFileSync(rp, 'utf8'), `v${ver}`, `v${uiPrevVer}`, testCount));
        } catch (err) {
          log(`  (README rotation skipped: ${f} — ${err && err.code === 'ENOENT' ? 'absent' : 'write failure'})`);
        }
      }
    } else {
      log('  (README rotation skipped: pre-bump version unknown)');
    }

    // package-lock.json carries the same version bump: left unstaged it dirtied the tree
    // and the next cycle aborted on "working tree is not clean". HEAD is detached at
    // origin/main here, so the push is HEAD → main — `git push origin main` pushed the
    // stale local branch and the release commit never left the machine (CAR-281).
    const relCommit = await sh(`git add CHANGELOG.md CHANGELOG.*.md README.md README.*.md qa/ package.json package-lock.json docs/sdd/CONVENTIONS.md .claude/PROJECT-CONTEXT.md && git commit -q -m ${JSON.stringify(`release: v${ver} (swarm ${issue.identifier})`)}`, { timeoutMs: 300_000 });
    if (relCommit.code !== 0) throw new Error(`release commit failed: ${short(relCommit.all)}`);
    // The release commit is graded before it reaches main. CI runs the repo-state
    // evals on every push, but the swarm's own gates (npm run test:ci) do not — so
    // v1.271.18 went to main with a broken test-count chain, turned it red, and the
    // tag waited on a manual docs push (CAR-283). This is the command CI runs, on
    // the committed tree; a red grade leaves the commit local.
    // The site mirrors are gitignored and regenerated from the root CHANGELOGs by the
    // site's own sync (its prebuild hook). Left as they were, every checkout that ever
    // built the site fails the site-build-after-fanout grader on the new version — a
    // false red that kept v1.271.19's release commit local the first time round.
    await sh('(cd site && node scripts/sync-assets.mjs)', { timeoutMs: 5 * 60_000 });
    const evals = await sh('node evals/workflow/run.mjs', { timeoutMs: 10 * 60_000 });
    if (evals.code !== 0) {
      const red = evals.all.split('\n').filter((l) => l.includes('✗')).join(' | ');
      throw new Error(`release evals are red — the release commit stays local: ${short(red || evals.all, 1500)}`);
    }
    log(`  release evals: ${short(evals.out.split('\n').filter((l) => /pass · \d+ fail/.test(l)).pop() || 'green', 80)}`);
    const relPush = await sh('git push origin HEAD:refs/heads/main', { timeoutMs: 300_000 });
    if (relPush.code !== 0) throw new Error(`release push failed: ${short(relPush.all)}`);
    // The release commit's own CI run — by sha, never "the latest run" — is the gate
    // before the tag: a red main is not released. LOCAL-GATE: with SWARM_CI_GATE=off the
    // local chain (npm run test:ci gates + full browser regression + workflow evals) is
    // the release gate instead of a billing-locked Actions run.
    const relSha = (await sh('git rev-parse HEAD')).out.trim();
    if (!ciOff) {
      const ci = await sh(runForShaCommand('ci.yml', relSha), { timeoutMs: 20 * 60_000 });
      if (ci.code !== 0) throw new Error(`no main CI run for the release commit ${relSha.slice(0, 9)}: ${short(ci.all)}`);
      const ciId = ci.out.trim().split('\n').filter(Boolean).pop();
      const ciWatch = await sh(`gh run watch ${ciId} --exit-status`, { timeoutMs: 60 * 60_000 });
      if (ciWatch.code !== 0) throw new Error(`main CI is red for the release commit (run ${ciId}) — not tagging v${ver}`);
    } else {
      log('  LOCAL-GATE: release-commit CI watch skipped (local gates + browser regression + evals green)');
    }

    log('-- release manager: tag → Release → publish → Pages → deploy → verify');
    const tag = await sh(`git tag v${ver} && git push origin v${ver}`);
    if (tag.code !== 0) throw new Error(`tag push failed for v${ver}: ${short(tag.all)} — the release is not cut`);
    const parentSha = (await sh('git -C ../ rev-parse --short HEAD')).out.trim() || 'main';
    if (ciOff) {
      // Actions are billing-locked: create the GitHub Release through the API (gh release
      // does not need a workflow run), publish the npm package from the local token, and
      // trigger the Pages build through the API. A publish/pages failure is logged, not fatal
      // (the package may be private; the site is shipped again by the next release).
      const relCreate = await sh(`gh release create v${ver} --generate-notes --latest`, { timeoutMs: 120_000 });
      if (relCreate.code !== 0) throw new Error(`gh release create failed for v${ver}: ${short(relCreate.all)}`);
      log(`  LOCAL-GATE: github release created (${short(relCreate.out, 90)})`);
      const pub = await sh('npm publish --access public', { timeoutMs: 300_000 });
      log(`  LOCAL-GATE: npm publish ${pub.code === 0 ? 'ok' : `skipped — ${short(pub.all, 140)}`}`);
      const pages = await sh('gh api -X POST "repos/$(gh repo view --json nameWithOwner --jq .nameWithOwner)/pages/builds"', { timeoutMs: 120_000 });
      log(`  LOCAL-GATE: pages build ${pages.code === 0 ? 'triggered' : `skipped — ${short(pages.all, 140)}`}`);
      log('  LOCAL-GATE: deploy deferred — deploy.yml is billing-locked and no deploy SSH keys exist on this machine; prod stays on its previous version until Actions return');
    } else {
      await sh('sleep 10');
      const relId = (await sh(`gh run list --workflow=release.yml --limit 1 --json databaseId --jq '.[0].databaseId'`)).out.trim();
      const relWatch = await sh(`gh run watch ${relId} --exit-status`, { timeoutMs: 30 * 60_000 });
      if (relWatch.code !== 0) throw new Error(`Release run ${relId} did not succeed`);
      await sh('gh workflow run publish-package.yml --ref main && gh workflow run deploy-pages.yml --ref main');
      await sh('sleep 15');
      const pubId = (await sh(`gh run list --workflow=publish-package.yml --limit 1 --json databaseId --jq '.[0].databaseId'`)).out.trim();
      const pagId = (await sh(`gh run list --workflow=deploy-pages.yml --limit 1 --json databaseId --jq '.[0].databaseId'`)).out.trim();
      const pubWatch = await sh(`gh run watch ${pubId} --exit-status`, { timeoutMs: 30 * 60_000 });
      if (pubWatch.code !== 0) throw new Error(`publish-package run ${pubId} did not succeed`);
      const pagWatch = await sh(`gh run watch ${pagId} --exit-status`, { timeoutMs: 30 * 60_000 });
      if (pagWatch.code !== 0) throw new Error(`Pages run ${pagId} did not succeed`);
      await sh('gh workflow run deploy.yml --ref main -f mode=deploy -f ui_ref=' + `v${ver}` + ' -f parent_ref=' + parentSha);
      await sh('sleep 15');
      const depId = (await sh(`gh run list --workflow=deploy.yml --limit 1 --json databaseId --jq '.[0].databaseId'`)).out.trim();
      const depWatch = await sh(`gh run watch ${depId} --exit-status`, { timeoutMs: 45 * 60_000 });
      const depLog = await sh(`gh run view ${depId} --log | grep ok=true | tail -1`);
      if (depWatch.code !== 0 || !/ok=true/.test(depLog.all)) throw new Error(`deploy did not report ok=true (run ${depId}): ${short(depLog.all)}`);
    }

    let qa = null;
    if (!ciOff) {
      log('-- prod tester: remote-qa (perf) — settle wait, one retry on the 502 race');
      const qaRun = await (async () => {
        const qa = await remoteQa({ version: ver, live: PROD_LIVE });
        return qa;
      })();
      qa = qaRun;
    } else {
      log('-- prod tester: remote-qa skipped (deploy deferred under LOCAL-GATE — prod stays on its previous version)');
    }

    return { ver, prUrl, qa, today };
  });
  const mergeNote = ciOff
    ? 'squash-merged via LOCAL-GATE (full browser regression; Actions billing-locked — deploy deferred)'
    : 'squash-merged, CI ✓';
  const qaBlock = qa
    ? `${qaEvidenceLines(qa).map((l) => `- ${l}`).join('\n')}\n${qa.jobs.split('\n').map((l) => '  - ' + l).join('\n')}\n`
    : '- Prod QA: deferred — deploy is billing-locked (Actions); prod serves the previous version until the owner restores Actions\n';
  const evidence = `**Shipped by the agent swarm in v${ver}** (${today})\n\n- Issue: ${issue.identifier} — ${issue.title}\n- PR: ${prUrl} (${mergeNote})\n- Release chain: tag v${ver} → Release${ciOff ? ' (created via API) → publish/pages from the local machine → deploy deferred' : ' → publish → Pages → deploy → verify `ok=true version=' + ver + '`'}\n${qaBlock}- Story: ${short(story, 300)}`;
  await doneIssue(issue, evidence);
  await sh(`git branch -D ${branch}`);
  await cleanupWorktrees(issue.identifier);
  log(`=== DONE: ${issue.identifier} shipped as v${ver} ===`);
}

// reported — a failed step of a cycle is reported on its issue, then rethrown: nothing after
// a failure continues that task's cycle. `report` stands in for the reporting; the tests
// hand one in.
async function reported(issue, step, report) {
  try { return await step(); }
  catch (e) {
    if (report) await report(issue, e);
    else await reportCycleFailure(issue, e);
    throw e;
  }
}


// swarmErrorLine — the line a failed run ends with: the error's own message, not
// `Error: message` between the marker and its cause (`SWARM ERROR: review timeout` is what
// the cycle log is searched for).
export const swarmErrorLine = (e) => `SWARM ERROR: ${String((e && e.message) || e).slice(0, 500)}`;

const isMain = process.argv[1] && resolve(process.argv[1]) === decodeURIComponent(new URL(import.meta.url).pathname);
if (isMain) {
  main().then(
    () => process.exit(0),
    (e) => {
      const line = swarmErrorLine(e);
      console.error(line);
      // The cycle log keeps the reason the run ended, not only the lines before it.
      if (logFile) { try { appendFileSync(logFile, `[${ts()}] ${line}\n`); } catch {} }
      process.exit(e && e.code === INFRA_CODE ? 3 : 1);
    },
  );
}
