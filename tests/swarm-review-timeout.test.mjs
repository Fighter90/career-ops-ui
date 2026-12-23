// The swarm's review gate (CAR-371) — a reviewer killed by its clock is not an approval.
//
// Regression: round 3/3 of the CAR-366 cycle (2026-12-05) logged `[reviewer] finished
// code=null` — the 12-minute clock killed the reviewer — and the cycle went on: reviewer →
// clerk → documenter → release manager: PR. The killed reviewer had printed no verdict, so
// the verdict was "missing"; and the one edge from a verdict-less review to the documenter is
// the verdict clerk's ACCEPT (the v1.9 meta-verdict pass, run on an analysis that did not
// exist). The branch reached a release with no review verdict at all.
//
// The gate is exercised, not grepped: the reviewer runs through a scripted worker — every
// call is recorded (role, variables, clock) and answered from a per-role script. What runs
// only inside main() (the wiring of the cycle) is pinned on the source, like its other phases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as swarm from '../scripts/swarm/orchestrator.mjs';

const ORCHESTRATOR = new URL('../scripts/swarm/orchestrator.mjs', import.meta.url);
const README = new URL('../scripts/swarm/README.md', import.meta.url);

// A scripted worker, keyed by role: a call takes the next answer of its role's script and —
// once that script is spent — keeps getting its last answer (a reviewer that is always
// killed is `[KILLED]`). Every call is recorded: role, variables, clock.
const SCRIPTED = (script) => {
  const calls = [];
  const taken = {};
  const run = async (role, vars, { timeoutMs } = {}) => {
    calls.push({ role, vars, timeoutMs });
    const line = script[role] || [];
    const next = (taken[role] = (taken[role] ?? -1) + 1);
    return line[Math.min(next, line.length - 1)];
  };
  return { calls, run };
};
const roles = (shell) => shell.calls.map((c) => c.role);
const clocks = (shell) => shell.calls.map((c) => c.timeoutMs);

// What `run()` reports for a worker its clock killed: `close` with no exit code (the process
// was signalled) and nothing printed — the `finished code=null` of the CAR-366 log.
const KILLED = { code: null, out: '', err: '', all: '', tail: '' };
// …and what run()'s own fallback reports when orphaned grandchildren kept the pipes open.
const KILLED_LATE = { ...KILLED, code: -999 };
// A worker that exited with `code` having printed `text`.
const SAID = (text, code = 0) => ({ code, out: text, err: '', all: text, tail: text });

const ACCEPT = 'The diff is sound.\nVERDICT: ACCEPT\nstyle: none';
const RETURN = 'VERDICT: RETURN\nnotes: 1. tests/x.test.mjs: the oracle is derived from the code under test.\nstyle: none';
// A finished review that analyzed but skipped the verdict block (the v1.9 case).
const ANALYSIS = 'I read the diff top to bottom: the guard covers the empty input and the test fails on the old code first. Nothing blocks the merge.';
// The verdict clerk answers on the last line, below the clerk's own result marker.
const CLERK = (line) => `CLERK_OK\n${line}`;
// A verdict clerk that approves whatever it is handed — the CAR-366 hole.
const APPROVING_CLERK = SAID(CLERK('VERDICT: ACCEPT'));

const VARS = {
  IDENTIFIER: 'CAR-371', TITLE: 'a reviewer timeout is not an approval',
  DESCRIPTION: '(judge the diff below)', DIFF: 'diff --git a/f b/f\n+1',
};
const MIN = 60_000;
const ISSUE = { id: 'uuid-371', identifier: 'CAR-371', title: 'a reviewer timeout is not an approval' };

// ── The gate itself ──

// The red-first case of the issue: the reviewer returns `null` on the round — and the one
// allowed retry dies the same way. Before the fix the cycle ran reviewer → clerk →
// documenter → the release push.
test('review: a reviewer killed by its clock is not an approval — one retry, then the cycle stops before the release tail', async () => {
  const shell = SCRIPTED({ reviewer: [KILLED], clerk: [APPROVING_CLERK], documenter: [SAID('STORY: a story.')] });
  // The cycle's tail as main() runs it: only an ACCEPT leaves the round for the documenter,
  // and the release tail's first side effect is the branch push.
  const cycle = async () => {
    const verdict = await swarm.reviewVerdict(VARS, { run: shell.run });
    if (verdict.verdict !== 'ACCEPT') return 'back to the executor';
    await shell.run('documenter', {});
    swarm.assertReviewed(verdict);
    return 'pushed';
  };
  const outcome = await cycle().then((where) => where, (e) => e);
  assert.ok(outcome instanceof Error, `the cycle went on — "${outcome}"; workers run: ${roles(shell).join(' → ')}`);
  assert.match(outcome.message, /^review timeout/, 'the stop is the explicit error the issue names');
  assert.equal(outcome.code, 'SWARM_REVIEW_TIMEOUT', '…tagged, so it is told apart from a defect of the task');
  assert.deepEqual(roles(shell), ['reviewer', 'reviewer'], 'the reviewer ran twice; no verdict clerk, no documenter, no push');
});

test('review: the retry gets a doubled clock, judges the same review, and its verdict is the verdict', async () => {
  for (const [first, text, expected] of [[KILLED, ACCEPT, 'ACCEPT'], [KILLED, RETURN, 'RETURN'], [KILLED_LATE, ACCEPT, 'ACCEPT']]) {
    const shell = SCRIPTED({ reviewer: [first, SAID(text)] });
    const v = await swarm.reviewVerdict(VARS, { run: shell.run });
    assert.equal(v.verdict, expected, `a kill reported as ${first.code}, then ${expected}`);
    assert.deepEqual(roles(shell), ['reviewer', 'reviewer'], 'exactly one retry — never a third run');
    assert.deepEqual(clocks(shell), [12 * MIN, 24 * MIN], '12 minutes, then 24');
    assert.deepEqual(shell.calls[1].vars, VARS, 'the same review: the retry sees what the first run saw');
    if (expected === 'RETURN') assert.match(v.notes, /tests\/x\.test\.mjs/, 'the findings travel to the next executor round');
  }
});

test('review: a killed review is never read for a verdict — not even for the template’s own ACCEPT line', async () => {
  // The reviewer prompt itself ends with the literal `VERDICT: ACCEPT` (roles/reviewer.md): a
  // killed worker's partial text can restate it. It is not a verdict.
  const shell = SCRIPTED({ reviewer: [{ ...KILLED, out: ACCEPT, all: ACCEPT, tail: ACCEPT }, SAID(RETURN)] });
  const v = await swarm.reviewVerdict(VARS, { run: shell.run });
  assert.equal(v.verdict, 'RETURN', 'the retry’s verdict is the verdict');
  assert.match(v.notes, /tests\/x\.test\.mjs/, '…with its findings');
  assert.deepEqual(roles(shell), ['reviewer', 'reviewer']);
});

test('review: a review that finished is judged as before — its own verdict, else the verdict clerk’s reading of its analysis', async () => {
  // Its own verdict: one run, no clerk.
  for (const [text, expected] of [[ACCEPT, 'ACCEPT'], [RETURN, 'RETURN']]) {
    const shell = SCRIPTED({ reviewer: [SAID(text)], clerk: [APPROVING_CLERK] });
    assert.equal((await swarm.reviewVerdict(VARS, { run: shell.run })).verdict, expected);
    assert.deepEqual(roles(shell), ['reviewer']);
  }
  // Analyzed, skipped the verdict block: the clerk reads the analysis.
  for (const [line, expected] of [['VERDICT: ACCEPT', 'ACCEPT'], ['VERDICT: RETURN', 'RETURN']]) {
    const shell = SCRIPTED({ reviewer: [SAID(ANALYSIS)], clerk: [SAID(CLERK(line))] });
    assert.equal((await swarm.reviewVerdict(VARS, { run: shell.run })).verdict, expected);
    assert.deepEqual(roles(shell), ['reviewer', 'clerk']);
    assert.ok(shell.calls[1].vars.OP.includes(ANALYSIS), 'the clerk is handed the review’s analysis');
  }
});

test('review: a finished review that printed nothing is no analysis to approve — the verdict clerk is not consulted', async () => {
  for (const code of [0, 1]) {
    const shell = SCRIPTED({ reviewer: [SAID('', code)], clerk: [APPROVING_CLERK] });
    const v = await swarm.reviewVerdict(VARS, { run: shell.run });
    assert.equal(v.verdict, 'RETURN', `a worker that exited ${code} without a word`);
    assert.match(v.notes, /no verdict/i);
    assert.deepEqual(roles(shell), ['reviewer'], 'the clerk that approves everything was never asked');
  }
});

test('review: a retry that finishes without a verdict stops the cycle the same way', async () => {
  const stops = (e) => /^review timeout/.test(e.message) && e.code === 'SWARM_REVIEW_TIMEOUT';
  // Finished, and said nothing: an empty output is no analysis — the clerk is not asked.
  const silent = SCRIPTED({ reviewer: [KILLED, SAID('')], clerk: [APPROVING_CLERK] });
  await assert.rejects(swarm.reviewVerdict(VARS, { run: silent.run }), stops);
  assert.deepEqual(roles(silent), ['reviewer', 'reviewer']);
  // Finished with an analysis, but neither the reviewer nor the clerk printed a verdict line.
  const unread = SCRIPTED({ reviewer: [KILLED, SAID(ANALYSIS)], clerk: [SAID('CLERK_OK')] });
  await assert.rejects(swarm.reviewVerdict(VARS, { run: unread.run }), (e) => stops(e) && /finished/.test(e.message));
  assert.deepEqual(roles(unread), ['reviewer', 'reviewer', 'clerk']);
});

// ── (в) the release tail checks for itself ──

test('assertReviewed: the release tail refuses without an ACCEPT verdict', () => {
  for (const none of [null, undefined, {}, { verdict: 'RETURN', notes: '1. a finding' }]) {
    assert.throws(
      () => swarm.assertReviewed(none),
      (e) => /^release refused: no ACCEPT review verdict/.test(e.message),
      String(none),
    );
  }
  assert.equal(swarm.assertReviewed({ verdict: 'ACCEPT', notes: '' }), undefined, 'an ACCEPT verdict opens the tail');
});

// ── (б) the issue returns to Todo ──

test('reportCycleFailure: a review timeout returns the issue to Todo; every other failure keeps its failed-step comment', async () => {
  const ran = [];
  const requeue = async (i, why) => { ran.push(['requeue', i.identifier, why]); };
  const fail = async (i, step, msg) => { ran.push(['fail', i.identifier, step, msg]); };
  const timeout = Object.assign(new Error('review timeout — the reviewer gave no verdict in two runs (12m, then 24m)'), { code: 'SWARM_REVIEW_TIMEOUT' });
  await swarm.reportCycleFailure(ISSUE, timeout, { requeue, fail });
  assert.deepEqual(ran, [['requeue', 'CAR-371', timeout.message]], 'the reason travels to the issue; nothing is filed as a failed step');
  // The clerk cannot reach Linear: the failure is still reported, never lost.
  ran.length = 0;
  await swarm.reportCycleFailure(ISSUE, timeout, { requeue: async () => { throw new Error('clerk failed: no CLERK_OK'); }, fail });
  assert.deepEqual(ran, [['fail', 'CAR-371', 'review', timeout.message]]);
  // Any other failure: the comment it always got.
  ran.length = 0;
  await swarm.reportCycleFailure(ISSUE, new Error('gates failed after 3 rounds'), { requeue, fail });
  assert.deepEqual(ran, [['fail', 'CAR-371', 'pipeline', 'Error: gates failed after 3 rounds']]);
});

test('requeueIssue: the clerk is told to set the state to Todo, and to say why', async () => {
  let op = '';
  const run = async (role, vars) => { assert.equal(role, 'clerk'); op = vars.OP; return SAID('CLERK_OK\nSWARM_TODO::CAR-371'); };
  await swarm.requeueIssue(ISSUE, 'review timeout — twice', run);
  assert.match(op, /for issue CAR-371 set state "Todo" and add comment: "↩️ Swarm: review timeout — twice — returned to Todo/, 'the state change and the reason, in one operation');
  assert.match(op, /the branch is kept, the next run continues it/, '…and what becomes of the branch');
  // A clerk that prints no CLERK_OK is a failure (the clerk() contract).
  await assert.rejects(swarm.requeueIssue(ISSUE, 'why', async () => SAID('SWARM_TODO::CAR-371')), /clerk failed/);
});

// ── the explicit error line ──

test('swarmErrorLine: a failed cycle ends with the error itself — no `Error:` between the marker and its cause', () => {
  const why = 'review timeout — the reviewer gave no verdict in two runs (12m, then 24m)';
  assert.equal(swarm.swarmErrorLine(new Error(why)), `SWARM ERROR: ${why}`);
  assert.equal(swarm.swarmErrorLine('a bare string'), 'SWARM ERROR: a bare string');
  assert.equal(swarm.swarmErrorLine(new Error('x'.repeat(600))).length, 'SWARM ERROR: '.length + 500, 'bounded, as before');
});

// ── the wiring inside main() ──

const source = () => readFileSync(ORCHESTRATOR, 'utf8');
const at = (src, needle) => {
  const i = src.indexOf(needle);
  assert.ok(i !== -1, `the orchestrator must contain: ${needle}`);
  return i;
};

test('orchestrator source: the release tail checks the verdict itself — after its HEAD sentinel, before the push, the PR and the tag', () => {
  const src = source();
  // The call ends in a semicolon; the sentinel's declaration and its call differ the same way.
  const sentinel = at(src, "await assertOnBranch(branch, 'release')");
  const guard = at(src, 'assertReviewed(verdict);');
  assert.ok(sentinel < guard, 'after the release HEAD sentinel');
  assert.ok(guard < at(src, 'git push -u origin ${branch}'), 'before the first side effect of the cycle');
  assert.ok(guard < at(src, 'gh pr create --head'), '…before the PR');
  assert.ok(guard < at(src, 'git tag v${ver} && git push origin v${ver}'), '…and before the tag');
});

test('orchestrator source: a failed cycle is reported through reportCycleFailure and still ends the run with the swarm error line', () => {
  const src = source();
  const report = at(src, 'await reportCycleFailure(issue, e);');
  assert.ok(/await reportCycleFailure\(issue, e\);\s*throw e;/.test(src.slice(report)), 'reported, then rethrown: nothing after a failure continues the cycle');
  assert.match(
    src.slice(at(src, 'if (isMain) {')),
    /main\(\)\.then\([\s\S]*?swarmErrorLine\(e\)[\s\S]*?process\.exit\(/,
    'the run ends with the explicit error line (and its exit code: 1, or 3 for an infrastructure failure — tests/swarm-watchdog.test.mjs)',
  );
});

test('the swarm README documents the rule: a reviewer timeout is not an approval', () => {
  const readme = readFileSync(README, 'utf8');
  assert.match(readme, /code=null/, 'the symptom, as the cycle log prints it');
  assert.match(readme, /## A reviewer timeout is not an approval/, 'the rule has its own section');
  assert.match(readme, /doubled timeout|twice the timeout/i, '(а) the one retry');
  assert.match(readme, /SWARM ERROR: review timeout/, '(б) the explicit stop');
  assert.match(readme, /returns to Todo/i, '(б) …and where the issue goes');
  assert.match(readme, /assertReviewed/, '(в) the release tail’s own check');
});
