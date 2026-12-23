// The swarm's pipeline (CAR-374) — N tasks prepared at once, the release tail one at a time.
//
// The train ran one task at a time: about an hour each, half of it the gates, the review and
// the release tail, while the develop fleet cut its branches in parallel. With ~50 tasks in
// the queue that is two days. Now the phases before the tail — executor → gates → review →
// documenter — run for up to `SWARM_PIPELINE_WIDTH` tasks at once, each in a tree of its own,
// and the tails take turns through `.task-board/release.lock`: two tails at once bump the
// same version and tag the same commit.
//
// The conveyor, the lock, the width and the fresh-main sync are exercised on scripted
// steps — what runs only inside main() is pinned on the source, like the other phases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readlinkSync, realpathSync, symlinkSync, rmSync, utimesSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  freeSpaceKb, pipelineWidth, namesWorktree, taskTreePath, openTaskTree, removeTaskTree, retireTaskTree, carryJournal,
  withReleaseLock, syncWithMain, runBatch, prepareLane, laneTree, assertOnBranch, requeueIssue,
} from '../scripts/swarm/orchestrator.mjs';

const ORCHESTRATOR = new URL('../scripts/swarm/orchestrator.mjs', import.meta.url);
const README = new URL('../scripts/swarm/README.md', import.meta.url);
const MINUTE = 60_000;

// ── (d) the width of the pipeline, by the free space ──

test('freeSpaceKb: a positive number of KB on a disk that answers, null on one that cannot be asked', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-disk-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const free = freeSpaceKb(dir);
  assert.ok(Number.isInteger(free) && free > 0, `a measured disk answers KB (${free})`);
  assert.equal(freeSpaceKb(join(dir, 'no-such-volume')), null, 'never a guess');
});

test('pipelineWidth: a lane for each SWARM_MIN_FREE_KB of free space, at most SWARM_PIPELINE_WIDTH, never fewer than one', () => {
  const GIB = 1048576;
  assert.equal(pipelineWidth({ width: 4, minFreeKb: GIB, freeKb: 10 * GIB }), 4, 'space for all four');
  assert.equal(pipelineWidth({ width: 4, minFreeKb: GIB, freeKb: 2.5 * GIB }), 2, 'space for two');
  assert.equal(pipelineWidth({ width: 2, minFreeKb: GIB, freeKb: 1.5 * GIB }), 1, 'less than two lanes: narrowed to one');
  assert.equal(pipelineWidth({ width: 2, minFreeKb: GIB, freeKb: 10_000 }), 1, 'short of even one lane: the train still runs');
  assert.equal(pipelineWidth({ width: 2, minFreeKb: GIB, freeKb: null }), 1, 'a disk that cannot be measured counts as short');
  assert.equal(pipelineWidth({ width: 2, minFreeKb: GIB, freeKb: undefined }), 1);
  assert.equal(pipelineWidth({ width: 3, minFreeKb: 2 * GIB, freeKb: 5 * GIB }), 2, 'the threshold is the environment’s');
  assert.equal(pipelineWidth({ width: 0, minFreeKb: GIB, freeKb: 50 * GIB }), 2, 'a width that is not positive is the default (2)');
  assert.equal(pipelineWidth({ width: 'x', minFreeKb: GIB, freeKb: 50 * GIB }), 2);
  assert.equal(pipelineWidth({ width: 5, minFreeKb: -1, freeKb: 50 * GIB }), 5, 'a threshold that is not positive falls back to 1 GiB a lane');
  assert.equal(pipelineWidth({ width: 5, minFreeKb: -1, freeKb: 3 * GIB }), 3);
});

test('pipelineWidth: the defaults are read from the environment — SWARM_PIPELINE_WIDTH=2, SWARM_MIN_FREE_KB=1 GiB', () => {
  const saved = { w: process.env.SWARM_PIPELINE_WIDTH, m: process.env.SWARM_MIN_FREE_KB };
  try {
    delete process.env.SWARM_PIPELINE_WIDTH;
    delete process.env.SWARM_MIN_FREE_KB;
    assert.equal(pipelineWidth({ freeKb: 1048576 }), 1, 'unset: one GiB of free space is exactly one lane');
    assert.equal(pipelineWidth({ freeKb: 2 * 1048576 }), 2, '…and two GiB the default two');
    process.env.SWARM_PIPELINE_WIDTH = '3';
    process.env.SWARM_MIN_FREE_KB = '524288';
    assert.equal(pipelineWidth({ freeKb: 1.5 * 1048576 }), 3, 'a 512 MB threshold: three lanes fit');
    assert.equal(pipelineWidth({ width: 1, freeKb: 9 * 1048576 }), 1, 'an explicit width wins over the environment');
  } finally {
    for (const [k, v] of [['SWARM_PIPELINE_WIDTH', saved.w], ['SWARM_MIN_FREE_KB', saved.m]]) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
});

// ── the task's own tree ──

test('taskTreePath: beside the train’s checkout, named after the task in lower case — or nothing', () => {
  assert.equal(taskTreePath('CAR-374', '/sandbox/scratch/train/parent/web-ui'), '/sandbox/scratch/train/parent/web-ui-car-374');
  for (const bad of ['', 'CAR-', 'car-374', 'CAR-374; rm -rf /', undefined]) {
    assert.equal(taskTreePath(bad, '/sandbox/scratch/train/parent/web-ui'), null, JSON.stringify(bad));
  }
});

// A scripted shell: every call is recorded with its options and answered from the script.
const SCRIPTED = (...answers) => {
  const ran = [];
  const exec = async (cmd, opts) => { ran.push([cmd, opts]); return answers[ran.length - 1]; };
  return { ran, exec };
};
const OK = { code: 0, out: '', err: '' };

test('openTaskTree: an absent tree is created as a worktree at origin/main and shares the train’s install', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const train = join(dir, 'parent', 'web-ui');
  mkdirSync(train, { recursive: true });
  const tree = join(dir, 'parent', 'web-ui-car-374');
  const install = join(train, 'node_modules');
  mkdirSync(install);
  const links = [];
  const shell = SCRIPTED(OK, OK);
  assert.equal(await openTaskTree(tree, { exec: shell.exec, modules: install, link: (a, b) => links.push([a, b]) }), tree);
  assert.deepEqual(shell.ran, [
    ['git worktree prune', { cwd: process.cwd() }],
    [`git worktree add -q --detach '${tree}' origin/main`, { cwd: process.cwd() }],
  ], 'the stale registrations go first, then the worktree — both from the train’s checkout: the lane may be entered already, and the tree does not exist yet');
  assert.deepEqual(links, [[install, join(tree, 'node_modules')]], 'the install is linked, not copied and not installed');
});

// `git worktree list --porcelain` as git prints it: the main worktree first, then the linked ones.
const porcelain = (...paths) => paths.map((p) => `worktree ${p}\nHEAD 1234567\n\n`).join('');

test('openTaskTree: the task’s own worktree is reused as it is — the worktree list is read, nothing is added — and the journal of an interrupted cycle survives', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const train = join(dir, 'web-ui');
  mkdirSync(train);
  const tree = join(dir, 'web-ui-car-374');
  mkdirSync(tree);
  mkdirSync(join(tree, '.swarm'));
  writeFileSync(join(tree, '.swarm', 'progress.md'), '# Progress journal — CAR-374');
  const install = join(train, 'node_modules');
  mkdirSync(install);
  const shell = SCRIPTED({ code: 0, out: porcelain('/sandbox/human', tree) });
  assert.equal(await openTaskTree(tree, { exec: shell.exec, modules: install }), tree);
  assert.deepEqual(shell.ran, [['git worktree list --porcelain', { cwd: process.cwd() }]], 'no second add: the tree is the task’s own worktree');
  assert.ok(existsSync(join(tree, '.swarm', 'progress.md')), 'the journal is where it was');
  assert.equal(readlinkSync(join(tree, 'node_modules')), install, 'the install is a symlink');
  // An install that is already linked is left alone — and a train checkout without one links nothing.
  const again = join(dir, 'web-ui-car-371');
  mkdirSync(again);
  const listed = SCRIPTED({ code: 0, out: porcelain(again) });
  await openTaskTree(again, { exec: listed.exec, modules: join(train, 'no-install') });
  assert.deepEqual(listed.ran.map(([c]) => c), ['git worktree list --porcelain']);
  assert.equal(existsSync(join(again, 'node_modules')), false, 'nothing to link: nothing is linked');
});

test('openTaskTree: a directory that is no worktree of this repository is refused by name — never reused, never removed, nothing linked', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tree = join(dir, 'web-ui-car-374');
  mkdirSync(tree);
  writeFileSync(join(tree, 'not-mine.txt'), 'someone else’s directory');
  const install = join(dir, 'node_modules');
  mkdirSync(install);
  const links = [];
  const foreign = SCRIPTED({ code: 0, out: porcelain('/sandbox/human', '/sandbox/elsewhere/web-ui-car-374') });
  await assert.rejects(
    openTaskTree(tree, { exec: foreign.exec, modules: install, link: (a, b) => links.push([a, b]) }),
    (e) => e.message.startsWith(`${tree} is there and is not a worktree of this repository`),
  );
  assert.deepEqual(foreign.ran.map(([c]) => c), ['git worktree list --porcelain'], 'nothing is added, pruned or removed');
  assert.deepEqual(links, []);
  assert.equal(existsSync(join(tree, 'not-mine.txt')), true, 'left exactly as it was');
  // The list itself unreadable is its own error, never "not a worktree".
  const blind = SCRIPTED({ code: 128, out: '', err: 'fatal: not a git repository' });
  await assert.rejects(openTaskTree(tree, { exec: blind.exec, modules: install }), /cannot read the worktree list/);
});

test('openTaskTree: a tree git refuses to create is an error naming it — nothing is linked', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tree = join(dir, 'web-ui-car-374');
  const install = join(dir, 'node_modules');
  mkdirSync(install);
  const links = [];
  const shell = SCRIPTED(OK, { code: 128, out: '', err: "fatal: '/sandbox/x' already exists" });
  await assert.rejects(
    openTaskTree(tree, { exec: shell.exec, modules: install, link: (a, b) => links.push([a, b]) }),
    (e) => /cannot create the task tree/.test(e.message) && /already exists/.test(e.message),
  );
  assert.deepEqual(links, []);
});

test('removeTaskTree: the finished task’s tree is removed from the train’s checkout — pruned, removed, pruned again', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tree = join(dir, 'web-ui-car-374');
  mkdirSync(tree);
  const shell = SCRIPTED(OK, OK, OK);
  const summary = await removeTaskTree(tree, shell.exec);
  assert.deepEqual(shell.ran, [
    ['git worktree prune', { cwd: process.cwd() }],
    [`git worktree remove --force '${tree}'`, { cwd: process.cwd() }],
    ['git worktree prune', { cwd: process.cwd() }],
  ], 'never from inside the tree it removes');
  assert.equal(summary, `task tree ${tree} removed`);
  // …and a path with a space and a quote reaches the shell as ONE argument.
  const odd = join(dir, "od d'sk", 'web-ui-car-374');
  mkdirSync(odd, { recursive: true });
  const quoted = SCRIPTED(OK, OK);
  await removeTaskTree(odd, quoted.exec);
  const arg = quoted.ran[1][0].slice('git worktree remove --force '.length);
  assert.equal(spawnSync('bash', ['-c', `printf '%s' ${arg}`], { encoding: 'utf8' }).stdout, odd);
});

test('removeTaskTree: already gone, refused, or the train’s own checkout — reported, never thrown', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tree = join(dir, 'web-ui-car-374');
  const gone = SCRIPTED(OK);
  assert.equal(await removeTaskTree(tree, gone.exec), 'no task tree', 'only the prune ran');
  assert.deepEqual(gone.ran.map(([c]) => c), ['git worktree prune']);
  mkdirSync(tree);
  const refused = SCRIPTED(OK, { code: 1, out: '', err: `fatal: '${tree}' is not a working tree` });
  assert.match(await removeTaskTree(tree, refused.exec), /NOT removed \(fatal: .*is not a working tree\)/, 'a directory that is no worktree stays');
  assert.deepEqual(refused.ran.map(([c]) => c).slice(2), [], 'nothing is pruned again after a refusal');
  assert.equal(await removeTaskTree(process.cwd()), null, 'the train’s own checkout is never a target');
  assert.equal(await removeTaskTree(null), null);
});

// A REAL repository, the way the operator's train is laid out: a bare origin, a clone, and the
// train as a linked worktree of that clone. The orchestrator reads its root from the working
// directory and its role prompts under it, so the repository carries them; the orchestrator
// itself is imported from this repository by its URL.
function trainRepo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-repo-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (cwd, ...args) => {
    const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const origin = join(dir, 'origin.git');
  mkdirSync(origin);
  git(origin, 'init', '-q', '--bare');
  const human = join(dir, 'human');
  mkdirSync(join(human, 'scripts', 'swarm', 'roles'), { recursive: true });
  git(human, 'init', '-q');
  writeFileSync(join(human, 'package.json'), `${JSON.stringify({ name: 'web-ui', scripts: { 'test:ci': 'node -e 0' } })}\n`);
  // …and ignores what a run creates in the train: the board, the journal, the linked install.
  writeFileSync(join(human, '.gitignore'), 'node_modules\n.task-board/\n.swarm/\n');
  for (const role of ['executor', 'reviewer', 'documenter', 'clerk']) {
    writeFileSync(join(human, 'scripts', 'swarm', 'roles', `${role}.md`), readFileSync(new URL(`../scripts/swarm/roles/${role}.md`, import.meta.url)));
  }
  mkdirSync(join(human, 'node_modules'));
  git(human, 'add', '.');
  git(human, '-c', 'user.name=t', '-c', 'user.email=t@example.org', 'commit', '-qm', 'init');
  git(human, 'branch', '-M', 'main');
  git(human, 'remote', 'add', 'origin', origin);
  git(human, 'push', '-q', '-u', 'origin', 'main');
  // The train: a linked worktree of the clone, nested in a directory of the parent — the
  // task trees go beside it. Its install is a symlink, as the operator's bootstrap makes it.
  const train = join(dir, 'parent', 'web-ui');
  mkdirSync(join(dir, 'parent'));
  git(human, 'worktree', 'add', '-q', '--detach', train, 'origin/main');
  symlinkSync(join(human, 'node_modules'), join(train, 'node_modules'));
  return { dir, human, train, git };
}

// The orchestrator run from the train's checkout, as the train runs it: a child process whose
// working directory is the train; its last output line is whatever the script prints as JSON.
const inTrain = (train, script) => spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: train, encoding: 'utf8', timeout: 60_000 });
const lastLine = (child) => {
  assert.equal(child.status, 0, `${child.stdout}\n${child.stderr}`);
  return JSON.parse(child.stdout.trim().split('\n').pop());
};

// The tree's lifecycle on that repository.
test('openTaskTree / removeTaskTree: on a real repository the task gets a linked worktree beside the train sharing its install — gone once the task is over', async (t) => {
  const { dir, human, train, git } = trainRepo(t);

  const script = [
    `import * as swarm from ${JSON.stringify(ORCHESTRATOR.href)};`,
    "import { existsSync, readlinkSync, readdirSync } from 'node:fs';",
    "const tree = swarm.taskTreePath('CAR-374');",
    "await swarm.openTaskTree(tree);",
    "const out = { tree, existed: existsSync(tree), install: readlinkSync(tree + '/node_modules'), beside: readdirSync(tree + '/..').sort() };",
    "await swarm.removeTaskTree(tree);",
    "console.log(JSON.stringify({ ...out, gone: !existsSync(tree) }));",
  ].join('\n');
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: train, encoding: 'utf8', timeout: 60_000 });
  assert.equal(child.status, 0, `${child.stdout}\n${child.stderr}`);
  const out = JSON.parse(child.stdout.trim().split('\n').pop());
  // The working directory git and node report is the physical path (a temp dir may sit behind
  // a symbolic link), and the task's install is the train's — itself a link to the clone's.
  const real = realpathSync(dir);
  assert.deepEqual(out, {
    tree: join(real, 'parent', 'web-ui-car-374'),
    existed: true,
    install: join(real, 'parent', 'web-ui', 'node_modules'),
    beside: ['web-ui', 'web-ui-car-374'],
    gone: true,
  }, 'a worktree at the task’s path, the train’s install linked, and nothing left after the task');
  assert.equal(realpathSync(join(dir, 'parent', 'web-ui', 'node_modules')), realpathSync(join(human, 'node_modules')), 'the linked install resolves to the clone’s');
  assert.equal(git(train, 'worktree', 'list', '--porcelain').includes('web-ui-car-374'), false, 'no registration left behind');
});

test('namesWorktree: what `git worktree list --porcelain` names, compared as the disk has it', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-listed-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const linked = join(dir, 'parent', 'web-ui-car-374');
  mkdirSync(linked, { recursive: true });
  const list = porcelain('/sandbox/human', realpathSync(linked), '/sandbox/other/web-ui-car-375');
  assert.equal(namesWorktree(list, linked), true, 'a temp dir may sit behind a symbolic link: the same directory');
  assert.equal(namesWorktree(list, '/sandbox/human'), true);
  assert.equal(namesWorktree(list, join(dir, 'parent', 'web-ui-car-374', '..')), false, 'another directory');
  assert.equal(namesWorktree(list, join(dir, 'web-ui-car-374')), false, 'the same name elsewhere is another directory');
  assert.equal(namesWorktree(porcelain('/sandbox/human'), linked), false);
  assert.equal(namesWorktree('', linked), false);
  assert.equal(namesWorktree(null, linked), false);
  assert.equal(namesWorktree(list, null), false);
});

test('openTaskTree / retireTaskTree: on a real repository a plain directory at the task’s path is refused by name and left alone — it holds no branch, so a lone cycle goes on', async (t) => {
  const { train, git } = trainRepo(t);
  const script = [
    `import * as swarm from ${JSON.stringify(ORCHESTRATOR.href)};`,
    "import { spawnSync } from 'node:child_process';",
    "import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';",
    "const sh = (cwd, cmd) => { const r = spawnSync('bash', ['-lc', cmd], { cwd, encoding: 'utf8' }); return { code: r.status, out: r.stdout.trim() }; };",
    "const tree = swarm.taskTreePath('CAR-375');",
    "mkdirSync(tree);",
    "writeFileSync(tree + '/not-mine.txt', 'the operator’s');",
    "const out = { refused: null };",
    "try { await swarm.openTaskTree(tree); } catch (e) { out.refused = e.message; }",
    "out.left = existsSync(tree + '/not-mine.txt');",
    'out.linked = existsSync(tree + "/node_modules");',
    "out.retired = await swarm.retireTaskTree({ identifier: 'CAR-375' });",
    'out.stillThere = existsSync(tree + "/not-mine.txt");',
    "rmSync(tree, { recursive: true, force: true });",
    'out.opened = (await swarm.openTaskTree(tree)) === tree;',
    "out.detached = sh(tree, 'git symbolic-ref -q HEAD').code !== 0;",
    "await swarm.removeTaskTree(tree);",
    "console.log(JSON.stringify(out));",
  ].join('\n');
  const out = lastLine(inTrain(train, script));
  assert.ok(out.refused.startsWith(`${join(realpathSync(train), '..', 'web-ui-car-375')} is there and is not a worktree of this repository`), out.refused);
  assert.deepEqual([out.left, out.linked, out.retired, out.stillThere], [true, false, null, true], 'never reused, never removed, never a tree to retire');
  assert.deepEqual([out.opened, out.detached], [true, true], 'the same path, once the task’s own worktree, is its tree');
  assert.equal(git(train, 'worktree', 'list', '--porcelain').includes('web-ui-car-375'), false, 'no registration left behind');
});

// ── a tree an earlier run left ──

// A lane that failed, was parked, or was killed keeps its tree — with the task's branch in
// it: git checks a branch out in one worktree at a time. The next run of that task may be a
// LONE one, in the train's checkout, where that checkout is then refused. The tree is retired
// before such a cycle, and the journal — which the executor reads where it works — moves with
// the task.
const JOURNAL = (id) => `# Progress journal — ${id}\n\n## State\n- half a round is committed\n`;
const journalAt = (root) => { try { return readFileSync(join(root, '.swarm', 'progress.md'), 'utf8'); } catch { return null; } };
const writeJournal = (root, text) => { mkdirSync(join(root, '.swarm'), { recursive: true }); writeFileSync(join(root, '.swarm', 'progress.md'), text); };
const aged = (file, ms) => { const past = new Date(Date.now() - ms); utimesSync(file, past, past); };

test('carryJournal: the journal of THIS task follows the task — whole, and only the newer one', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-journal-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const checkout = join(dir, 'web-ui');
  const tree = join(dir, 'web-ui-car-374');
  mkdirSync(checkout);
  mkdirSync(tree);
  assert.equal(carryJournal(tree, checkout, 'CAR-374'), false, 'no journal anywhere: nothing moves');
  assert.equal(journalAt(checkout), null, '…and nothing is written');
  assert.equal(carryJournal(tree, tree, 'CAR-374'), false, 'the same directory');
  // Whole: the prompt carries a 4000-character slice of a journal, the file carries all of it.
  const long = JOURNAL('CAR-374') + '- a rejected approach\n'.repeat(400);
  assert.ok(long.length > 4000);
  writeJournal(tree, long);
  aged(join(tree, '.swarm', 'progress.md'), 5 * MINUTE);
  assert.equal(carryJournal(tree, checkout, 'CAR-374'), true, 'the checkout holds no journal of the task: it moves');
  assert.equal(journalAt(checkout), long, 'the file, not the slice');
  assert.equal(carryJournal(tree, checkout, 'CAR-374'), false, 'an older journal never replaces the task’s newer one');
  assert.equal(journalAt(checkout), long);
  const newer = JOURNAL('CAR-374') + '\n## Next step\n- the gates\n';
  writeJournal(tree, newer);
  assert.equal(carryJournal(tree, checkout, 'CAR-374'), true, 'the tree’s is the newer one now: it replaces the checkout’s');
  assert.equal(journalAt(checkout), newer);
  // Another task's journal is never this task's to move.
  writeJournal(tree, JOURNAL('CAR-287'));
  assert.equal(carryJournal(tree, checkout, 'CAR-374'), false, 'the tree holds CAR-287’s journal');
  assert.equal(journalAt(checkout), newer, 'the task’s own journal stays where it was');
  // …and a file naming another task is no journal of this task either: it is replaced, however new.
  const fresh = join(dir, 'web-ui-car-374-fresh');
  mkdirSync(fresh);
  writeJournal(fresh, JOURNAL('CAR-287'));
  assert.equal(carryJournal(checkout, fresh, 'CAR-374'), true, 'a tree prepared for the task takes the checkout’s journal along');
  assert.equal(journalAt(fresh), newer);
  assert.equal(carryJournal(null, checkout, 'CAR-374'), false);
  assert.equal(carryJournal(tree, checkout, ''), false, 'no task: nothing moves');
});

test('a tree left by an earlier run holds the task’s branch — retired before a lone cycle, its journal carried into the checkout', async (t) => {
  const { train, git } = trainRepo(t);
  const BRANCH = 'swarm/car-374';
  const JOURNAL_TEXT = JOURNAL('CAR-374');
  const script = [
    `import * as swarm from ${JSON.stringify(ORCHESTRATOR.href)};`,
    "import { spawnSync } from 'node:child_process';",
    "import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';",
    "const sh = (cwd, cmd) => { const r = spawnSync('bash', ['-lc', cmd], { cwd, encoding: 'utf8' }); return { code: r.status, out: r.stdout.trim() }; };",
    `const branch = ${JSON.stringify(BRANCH)};`,
    "const checkout = process.cwd();",
    "const tree = await swarm.openTaskTree(swarm.taskTreePath('CAR-374'));",
    // The lane checks the branch out as every lane does; a round that was interrupted leaves a
    // commit on it, an untracked leftover, and the journal.
    "const laneCheckout = sh(tree, swarm.developCheckout(branch, 0)).code;",
    "sh(tree, 'git -c user.name=t -c user.email=t@example.org commit -q --allow-empty -m wip');",
    "writeFileSync(tree + '/leftover.txt', 'untracked');",
    "mkdirSync(tree + '/.swarm');",
    `writeFileSync(tree + '/.swarm/progress.md', ${JSON.stringify(JOURNAL_TEXT)});`,
    "const refusedWhileHeld = [sh(checkout, swarm.developCheckout(branch, 1)).code, sh(checkout, swarm.developCheckout(branch, 0)).code];",
    "console.log(JSON.stringify({ hazard: refusedWhileHeld }));",
    "const retired = await swarm.retireTaskTree({ identifier: 'CAR-374' });",
    "const checkoutNow = sh(checkout, swarm.developCheckout(branch, 1));",
    "const out = {",
    '  laneCheckout, retired, checkoutNow: checkoutNow.code,',
    "  head: sh(checkout, 'git symbolic-ref --short HEAD').out,",
    "  ahead: sh(checkout, 'git rev-list --count origin/main..HEAD').out,",
    "  journal: readFileSync(checkout + '/.swarm/progress.md', 'utf8'),",
    '  gone: !existsSync(tree),',
    "  again: await swarm.retireTaskTree({ identifier: 'CAR-374' }),",
    '};',
    // …and back the other way: the next run prepares the task in a fresh tree, and the journal goes along.
    "await swarm.openTaskTree(tree);",
    "out.carriedBack = swarm.carryJournal(checkout, tree, 'CAR-374');",
    "out.inTree = existsSync(tree + '/.swarm/progress.md') ? readFileSync(tree + '/.swarm/progress.md', 'utf8') : null;",
    "await swarm.removeTaskTree(tree);",
    "console.log(JSON.stringify(out));",
  ].join('\n');
  const child = inTrain(train, script);
  const out = lastLine(child);
  // The fixture must be the blocked state, or the rest would pass for nothing: git checks a
  // branch out in one worktree at a time, so while the lane holds it the train's checkout is
  // refused — in both forms the develop checkout takes.
  const hazard = JSON.parse(child.stdout.split('\n').find((l) => l.startsWith('{"hazard"')));
  assert.equal(out.laneCheckout, 0);
  assert.ok(hazard.hazard.every((code) => code !== 0), `the fixture must reproduce the block: the checkout in the train is refused while the lane holds the branch, got ${hazard.hazard}`);
  assert.match(out.retired, /task tree .* removed/, 'the tree is gone before the cycle enters the checkout');
  assert.equal(out.checkoutNow, 0, '…and the same checkout that was refused succeeds');
  assert.equal(out.head, BRANCH, 'HEAD is the task branch where the executor will work');
  assert.equal(out.ahead, '1', 'the branch and its commits are not the tree’s: they survive it');
  assert.equal(out.journal, JOURNAL_TEXT, 'the journal of the interrupted round is in the checkout, where the next executor reads');
  assert.equal(out.gone, true);
  assert.equal(out.again, null, 'nothing left to retire: a second call is nothing, and never an error');
  assert.equal(out.carriedBack, true, 'prepared in a tree next time, the task takes its journal along');
  assert.equal(out.inTree, JOURNAL_TEXT);
  assert.equal(git(train, 'worktree', 'list', '--porcelain').includes('web-ui-car-374'), false, 'no registration left behind');
});

// ── (б) the release lock ──

// A clock the lock polls on: every wait advances it by the time slept, without sleeping.
const lockClock = () => {
  const waits = [];
  let clock = Date.now();
  return { waits, sleep: async (ms) => { waits.push(ms); clock += ms; await turn(); }, now: () => clock };
};
const turn = () => new Promise((r) => setImmediate(r));
const lockDir = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'release.lock');
};

test('withReleaseLock: two tails that arrive together run one at a time — the second waits for the first, then runs', async (t) => {
  const lock = lockDir(t);
  const order = [];
  const c = lockClock();
  const first = withReleaseLock(lock, async () => {
    order.push('A in', readFileSync(join(lock, 'pid'), 'utf8'));
      order.push('A out');
    return 'a';
  }, c);
  const second = withReleaseLock(lock, async () => { order.push('B in', 'B out'); return 'b'; }, c);
  assert.deepEqual(await Promise.all([first, second]), ['a', 'b']);
  assert.deepEqual(order, ['A in', String(process.pid), 'A out', 'B in', 'B out'], 'never both inside; the lock names its holder');
  assert.ok(c.waits.length >= 1, 'the second polled while the first held the lock');
  assert.equal(existsSync(lock), false, 'released at the end');
});

test('withReleaseLock: the lock is released when the tail throws — the next tail is not locked out', async (t) => {
  const lock = lockDir(t);
  await assert.rejects(withReleaseLock(lock, async () => { throw new Error('PR gate failed'); }, lockClock()), /PR gate failed/);
  assert.equal(existsSync(lock), false, 'released in finally');
  assert.equal(await withReleaseLock(lock, () => 'next', lockClock()), 'next');
});

test('withReleaseLock: a lock whose holder is dead is taken over at once — no poll', async (t) => {
  const lock = lockDir(t);
  mkdirSync(lock);
  const deadPid = spawnSync('true').pid; // a process that has exited by now
  writeFileSync(join(lock, 'pid'), String(deadPid));
  const c = lockClock();
  assert.equal(await withReleaseLock(lock, () => 'took over', c), 'took over');
  assert.deepEqual(c.waits, [], 'a dead holder is not waited for');
  assert.equal(existsSync(lock), false);
  // A PID that is not a number at all, in a lock older than the grace period, is dead too.
  mkdirSync(lock);
  writeFileSync(join(lock, 'pid'), 'garbage');
  const old = new Date(Date.now() - 10 * MINUTE);
  utimesSync(lock, old, old);
  assert.equal(await withReleaseLock(lock, () => 'took over', { ...c, now: Date.now }), 'took over');
});

test('withReleaseLock: a lock without a PID is given its grace period, then taken over', async (t) => {
  const lock = lockDir(t);
  mkdirSync(lock); // its maker is between the mkdir and the write
  let clock = Date.now();
  const c = { waits: [], sleep: async (ms) => { c.waits.push(ms); clock += ms; await turn(); }, now: () => clock };
  const run = withReleaseLock(lock, () => 'in', { ...c, graceMs: MINUTE });
  const result = await run;
  assert.equal(result, 'in', 'stale after the grace period (60 s): taken over on a poll after it');
  assert.ok(c.waits.length >= 4 && c.waits.length <= 5, `a fresh lock is waited for through the grace period, not judged stale (${c.waits.length} polls)`);
  assert.ok(c.waits.every((ms) => ms === 15_000), '…every 15 s');
  assert.equal(existsSync(lock), false);
});

test('withReleaseLock: a live holder is waited for up to the limit, and the wait names it', async (t) => {
  const lock = lockDir(t);
  mkdirSync(lock);
  writeFileSync(join(lock, 'pid'), String(process.pid)); // this test process is alive
  const c = lockClock();
  await assert.rejects(
    withReleaseLock(lock, () => 'never', { ...c, maxWaitMs: MINUTE }),
    (e) => /the release lock is held by PID \d+ for more than 1 min/.test(e.message),
  );
  assert.equal(c.waits.length, 4, 'polled at 0, 15, 30, 45 s — then the limit is reached');
  assert.equal(existsSync(lock), true, 'a lock this process does not hold is left where it is');
});

test('withReleaseLock: the lock is released only when the PID in it is still this process’s own', async (t) => {
  const lock = lockDir(t);
  const out = await withReleaseLock(lock, async () => {
    assert.equal(existsSync(lock), true);
    writeFileSync(join(lock, 'pid'), String(process.ppid), 'utf8'); // someone else's now
    return 'done';
  }, lockClock());
  assert.equal(out, 'done');
  assert.equal(existsSync(lock), true, 'not ours any more: not removed');
});

// ── (в) the fresh main ──

const ON = (branch) => ({ code: 0, out: `${branch}\n` });
const GATES = { code: 0, out: '# pass 9100', err: '' };

test('syncWithMain: a branch that has all of main is released as it is — no merge, no second gates', async () => {
  const shell = SCRIPTED(OK, { code: 0, out: '0\n' });
  const gates = [];
  const r = await syncWithMain('swarm/car-374', async () => { gates.push(1); return GATES; }, { exec: shell.exec });
  assert.deepEqual(r, { behind: 0, gates: null });
  assert.deepEqual(shell.ran.map(([c]) => c), ['git fetch origin -q', 'git rev-list --count HEAD..origin/main']);
  assert.deepEqual(gates, []);
});

test('syncWithMain: main moved on — the branch takes it in and the gates run again, on the merged tree', async () => {
  const shell = SCRIPTED(OK, { code: 0, out: '3\n' }, ON('swarm/car-374'), { code: 0, out: 'Merge made by the ort strategy.' }, ON('swarm/car-374'));
  const r = await syncWithMain('swarm/car-374', async () => GATES, { exec: shell.exec });
  assert.deepEqual(r, { behind: 3, gates: GATES });
  assert.deepEqual(shell.ran.map(([c]) => c), [
    'git fetch origin -q', 'git rev-list --count HEAD..origin/main',
    'git symbolic-ref --short HEAD', 'git merge --no-edit origin/main',
    'git symbolic-ref --short HEAD',
  ], 'the HEAD sentinel before the merge and before the gates');
});

test('syncWithMain: a merge that does not go in is aborted and is an error — the gates never run', async () => {
  const shell = SCRIPTED(OK, { code: 0, out: '2\n' }, ON('swarm/car-374'), { code: 1, out: 'CONFLICT (content): Merge conflict in tests/x.test.mjs', err: '', all: 'CONFLICT (content): Merge conflict in tests/x.test.mjs' });
  const gates = [];
  await assert.rejects(
    syncWithMain('swarm/car-374', async () => { gates.push(1); return GATES; }, { exec: shell.exec }),
    (e) => /the fresh main does not merge into swarm\/car-374/.test(e.message) && /CONFLICT/.test(e.message),
  );
  assert.equal(shell.ran.at(-1)[0], 'git merge --abort', 'the tree is put back');
  assert.deepEqual(gates, []);
});

test('syncWithMain: red gates on the merged main stop the release; so do a foreign HEAD and a failed fetch', async () => {
  const red = SCRIPTED(OK, { code: 0, out: '1\n' }, ON('swarm/car-374'), OK, ON('swarm/car-374'));
  await assert.rejects(syncWithMain('swarm/car-374', async () => ({ code: 1 }), { exec: red.exec }), /gates failed on the fresh main/);
  // The HEAD is not the task branch: the sentinel stops it before anything is merged.
  const foreign = SCRIPTED(OK, { code: 0, out: '1\n' }, ON('swarm/car-287'));
  await assert.rejects(syncWithMain('swarm/car-374', async () => GATES, { exec: foreign.exec }), /HEAD sentinel \(merge\)/);
  assert.ok(!foreign.ran.some(([c]) => c.startsWith('git merge')), 'no merge on a foreign checkout');
  // The fetch itself failed: the answer about main cannot be trusted.
  const offline = SCRIPTED({ code: 1, out: '', err: 'fatal: unable to access' });
  await assert.rejects(syncWithMain('swarm/car-374', async () => GATES, { exec: offline.exec }), /cannot fetch origin before the release/);
});

// ── (a) the conveyor ──

// A conveyor with everything observable replaced: a prepare and a release of `units` turns of
// the event loop each, recording when each step of each task starts and ends on a shared clock.
function conveyor() {
  const events = [];
  let clock = 0;
  const turn = () => new Promise((r) => setImmediate(() => { clock++; r(); }));
  const step = (name, units) => async (...args) => {
    const task = args.at(-1); // prepare(task) and release(ready, task) alike
    events.push([`${name} ${task} start`, clock]);
    for (let i = 0; i < units; i++) await turn();
    events.push([`${name} ${task} end`, clock]);
    return { ready: true, task };
  };
  const at = (name) => { const e = events.find(([n]) => n === name); assert.ok(e, `the conveyor must reach: ${name}`); return e[1]; };
  return { events, at, prepare: step('prepare', 3), release: step('release', 3) };
}

// The red-first case of the issue: two tasks reach the release together. Before, the second
// waited for the first's whole cycle; now it waits only for the tail.
test('runBatch: two tasks that reach the release together — the second is prepared beside the first and waits only for its tail', async () => {
  const c = conveyor();
  await runBatch(['CAR-1', 'CAR-2'], { prepare: c.prepare, release: c.release });
  assert.ok(c.at('prepare CAR-2 start') < c.at('prepare CAR-1 end'), 'the second task is prepared while the first still is — not after its release');
  assert.ok(c.at('prepare CAR-2 end') < c.at('release CAR-1 end'), 'the second is ready before the first tail is over');
  assert.ok(c.at('release CAR-1 end') <= c.at('release CAR-2 start'), '…and its tail waits for the first tail');
  assert.ok(c.at('prepare CAR-2 end') <= c.at('release CAR-1 start'), 'every task of the batch is prepared before any tail starts');
  const [a0, a1] = [c.at('release CAR-1 start'), c.at('release CAR-1 end')];
  const [b0, b1] = [c.at('release CAR-2 start'), c.at('release CAR-2 end')];
  assert.ok(a1 <= b0 || b1 <= a0, 'two tails never run at once');
  assert.ok(c.at('release CAR-2 start') < c.at('release CAR-1 end') + 3 + 1, 'the second tail starts as soon as the first is over — nothing is prepared in between');
});

test('runBatch: a lane that fails is reported and releases nothing — the lane beside it still ships, and the failure is not lost', async () => {
  const released = [];
  const boom = new Error('gates failed after 3 rounds');
  const prepare = async (task) => { if (task === 'CAR-1') throw boom; return { ready: true, task }; };
  await assert.rejects(
    runBatch(['CAR-1', 'CAR-2'], { prepare, release: async (ready) => { released.push(ready.task); } }),
    (e) => e === boom,
    'the first failure of the batch ends the run with its own error',
  );
  assert.deepEqual(released, ['CAR-2'], 'a failed lane does not stop the task prepared beside it');
  released.length = 0;
  // A tail that fails does not lock the next one out either.
  await assert.rejects(
    runBatch(['CAR-1', 'CAR-2'], {
      prepare: async (task) => ({ ready: true, task }),
      release: async (ready) => { released.push(ready.task); if (ready.task === 'CAR-1') throw boom; },
    }),
    (e) => e === boom,
  );
  assert.deepEqual(released, ['CAR-1', 'CAR-2']);
});

test('runBatch: a task with nothing to release — parked, merged, canceled — releases nothing and fails nobody', async () => {
  const released = [];
  await runBatch(['CAR-1', 'CAR-2', 'CAR-3'], {
    prepare: async (task) => ({ ready: task !== 'CAR-2', task }),
    release: async (ready) => { released.push(ready.task); },
  });
  assert.deepEqual(released, ['CAR-1', 'CAR-3']);
  await runBatch([], { prepare: async () => assert.fail('nothing to prepare'), release: async () => assert.fail('nothing to release') });
});

test('runBatch: answers what its lanes answered — a task parked by --no-release is visible to the run', async () => {
  const outs = await runBatch(['CAR-1', 'CAR-2', 'CAR-3'], {
    prepare: async (task) => ({ ready: false, parked: task === 'CAR-2', done: task !== 'CAR-2' }),
    release: async () => assert.fail('nothing is ready'),
  });
  assert.deepEqual(outs, [
    { ready: false, parked: false, done: true },
    { ready: false, parked: true, done: false },
    { ready: false, parked: false, done: true },
  ], 'each lane’s answer, in the order of the batch');
  // A lane that failed answers nothing; its failure is still the run’s.
  const boom = new Error('gates failed after 3 rounds');
  await assert.rejects(
    runBatch(['CAR-1', 'CAR-2'], { prepare: async (task) => { if (task === 'CAR-1') throw boom; return { ready: false, parked: true }; }, release: async () => assert.fail('nothing is ready') }),
    (e) => e === boom,
  );
});

// A lane's cycle as main() runs it: the checkout is made ready, then the phases — both inside the
// lane, both REPORTED. The steps are scripted; `report` is what a failure reaches.
const LANE_STEPS = (over) => ({ report: async () => assert.fail('nothing failed'), ...over });

test('prepareLane: alone, the tree an earlier run left is retired before the cycle enters the checkout; beside another, the tree is opened and takes the checkout’s journal along', async () => {
  const issue = { identifier: 'CAR-374', title: 'a task' };
  const answer = { ready: true };
  const alone = [];
  assert.equal(await prepareLane(issue, process.cwd(), LANE_STEPS({
    retire: async (i) => { alone.push(['retire', i]); },
    open: async () => assert.fail('alone: no tree of its own'),
    carry: () => assert.fail('alone: no journal to carry'),
    cycle: async (i, tree) => { alone.push(['cycle', i, tree]); return answer; },
  })), answer);
  assert.deepEqual(alone, [['retire', issue], ['cycle', issue, process.cwd()]]);
  const tree = '/sandbox/parent/web-ui-car-374';
  const beside = [];
  await prepareLane(issue, tree, LANE_STEPS({
    retire: async () => assert.fail('beside another: nothing to retire'),
    open: async (t) => { beside.push(['open', t]); },
    carry: (from, to, id) => { beside.push(['carry', from, to, id]); },
    cycle: async (i, t) => { beside.push(['cycle', t]); return answer; },
  }));
  assert.deepEqual(beside, [['open', tree], ['carry', process.cwd(), tree, 'CAR-374'], ['cycle', tree]], 'the tree, then the journal, then the cycle — in that order');
});

test('prepareLane: a checkout that cannot be made ready is reported on its issue like a failed phase — and the cycle never starts', async () => {
  const issue = { identifier: 'CAR-374', title: 'a task' };
  for (const [tree, step, message] of [
    [process.cwd(), 'retire', 'the tree an earlier run left for CAR-374 could not be removed'],
    ['/sandbox/parent/web-ui-car-374', 'open', 'cannot create the task tree /sandbox/parent/web-ui-car-374: No space left on device'],
  ]) {
    const boom = new Error(message);
    const reports = [];
    await assert.rejects(
      prepareLane(issue, tree, {
        report: async (i, e) => { reports.push([i, e]); },
        [step]: async () => { throw boom; },
        cycle: async () => assert.fail(`${step}: no executor runs on a checkout that is not ready`),
      }),
      (e) => e === boom,
      `${step}: the run still ends with the error`,
    );
    assert.deepEqual(reports, [[issue, boom]], `${step}: the failure reaches the issue, as every failure after the claim always did`);
  }
});

// The report itself is a clerk's worker, and a worker is a process started in a directory. A
// lane whose tree git could not create has none — so the clerk is never started in a lane's
// tree: from the train's own checkout, whatever lane asks for it.
test('a clerk asked from inside a lane starts its worker in the train’s checkout — never in the lane’s tree, which may not be there to start a process in', async () => {
  const asked = [];
  const answer = { code: 0, out: '', err: '', all: 'CLERK_OK SWARM_TODO::CAR-374', tail: 'CLERK_OK SWARM_TODO::CAR-374' };
  await laneTree({ identifier: 'CAR-374' }, '/sandbox/parent/web-ui-car-374', () => requeueIssue(
    { identifier: 'CAR-374' }, 'a review timeout',
    async (role, vars, opts) => { asked.push([role, opts]); return answer; },
  ));
  assert.deepEqual(asked, [['clerk', { timeoutMs: 6 * 60_000, cwd: process.cwd() }]], 'the directory is the train’s checkout, not the lane the clerk was asked from');
});

// The lane itself, on a real repository: a step's shell commands run in the lane's tree. The
// HEAD sentinel reads `git symbolic-ref` through the cycle's own shell, so it is the probe.
test('laneTree: a cycle step’s commands run in the lane’s tree — not in the checkout the train was started from', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-lane-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: dir }).status, 0);
  assert.equal(spawnSync('git', ['checkout', '-q', '-b', 'swarm/car-999'], { cwd: dir }).status, 0);
  // Outside any lane the same sentinel reads this repository's HEAD — not that branch.
  await assert.rejects(assertOnBranch('swarm/car-999', 'tester'), /HEAD sentinel \(tester\)/);
  await laneTree({ identifier: 'CAR-999' }, dir, () => assertOnBranch('swarm/car-999', 'tester'));
  // …and what the lane answers is what its step answered.
  assert.equal(await laneTree({ identifier: 'CAR-999' }, dir, async () => 42), 42);
  await assert.rejects(laneTree({ identifier: 'CAR-999' }, dir, async () => { throw new Error('a failed step'); }), /a failed step/);
});

// ── the wiring inside main() ──

const source = () => readFileSync(ORCHESTRATOR, 'utf8');
const at = (src, needle) => {
  const i = src.indexOf(needle);
  assert.ok(i !== -1, `the orchestrator must contain: ${needle}`);
  return i;
};

test('orchestrator source: a task prepared beside another gets a tree of its own; alone, it runs in the train’s checkout', () => {
  const src = source();
  assert.ok(src.includes('batch.length === 1 ? ROOT : taskTreePath(issue.identifier)'), 'alone in the train’s checkout, side by side in a tree per task');
  assert.ok(src.includes('if (tree !== ROOT) await open(tree);'), 'the tree is opened before the cycle enters it');
  assert.equal([...src.matchAll(/laneTree\(issue, /g)].length, 2, 'both cycle steps run in the lane of their task');
  assert.ok(/cwd = LANE\.getStore\(\)\?\.tree \?\? ROOT/.test(src), 'a command without an explicit directory runs in the lane’s tree');
  assert.equal([...src.matchAll(/await removeTaskTree\(/g)].length, 3, 'the tree is removed on the exits that finish a task — prepared-and-closed, and shipped — and ahead of a lone cycle, when an earlier run left one');
  assert.ok(src.includes('if (out.done && tree !== ROOT) await removeTaskTree(tree);'), '…only when the task is finished, never on a failure or a parking');
});

test('orchestrator source: a lane’s whole cycle — its checkout made ready, then the phases — is one reported step', () => {
  const src = source();
  const lane = at(src, 'const out = await prepareLane(issue, tree);');
  assert.ok(at(src, 'prepare: async (issue) => {') < lane && lane < at(src, 'if (out.done && tree !== ROOT) await removeTaskTree(tree);'), 'every lane of the batch goes through prepareLane');
  const start = at(src, 'return laneTree(issue, tree, () => reported(issue, async () => {');
  const reported = at(src, '}, report));', start);
  const cycle = at(src, 'return cycle(issue, tree);');
  for (const step of ['if (tree === ROOT) await retire(issue);', 'if (tree !== ROOT) await open(tree);', 'carry(ROOT, tree, issue.identifier);']) {
    assert.ok(start < at(src, step) && at(src, step) < cycle, `inside the lane and inside reported, before the cycle: ${step}`);
  }
  assert.ok(cycle < reported, 'the cycle too runs inside reported');
});

test('orchestrator source: no file is reached through a path relative to the working directory — what a lane writes lands in the lane’s tree', () => {
  const src = source();
  // A relative path is resolved against the PROCESS's working directory — the train's checkout,
  // whatever tree the lane runs in. The English changelog was written that way once: read from
  // the lane's tree and saved into the train's, so a release prepared beside another shipped
  // without its entry and left the train's checkout dirty.
  const FS = 'readFileSync|writeFileSync|appendFileSync|readdirSync|unlinkSync|rmSync|statSync|lstatSync|existsSync|mkdirSync|statfsSync|openSync|copyFileSync|cpSync';
  const firstArgument = new RegExp('\\b(?:' + FS + ')\\(\\s*([\'"`])(?![/])', 'g');
  const secondArgument = /\b(?:renameSync|copyFileSync)\(\s*[^,()]+,\s*(['"`])(?![/])/g;
  const offenders = [...src.matchAll(firstArgument), ...src.matchAll(secondArgument)]
    .map((m) => `line ${src.slice(0, m.index).split('\n').length}: ${m[0]}`);
  assert.deepEqual(offenders, [], 'a file reached by a relative path is read or written in the train’s checkout, not in the lane’s tree');
  assert.ok(!/\bprocess\.chdir\(/.test(src), 'the working directory stays the train’s: a lane is bound by its store, never by a chdir');
});

test('orchestrator source: the release tail runs under the release lock, and the fresh main is its first step — before the sentinel, the push, the PR and the tag', () => {
  const src = source();
  const lock = at(src, 'await withReleaseLock(resolve(STATE, \'release.lock\')');
  assert.ok(at(src, 'const qa = await remoteQa(') < at(src, "log(`=== DONE:"), 'the tail ends before Linear Done');
  assert.ok(lock < at(src, 'await syncWithMain(branch,'), 'the fresh main is checked inside the lock');
  assert.ok(at(src, 'await syncWithMain(branch,') < at(src, "await assertOnBranch(branch, 'release')"), '…before the release sentinel');
  const closed = at(src, 'return { ver, prUrl, qa, today };\n  });');
  assert.ok(at(src, 'const qa = await remoteQa(') < closed && closed < at(src, 'await doneIssue(issue, evidence)'), 'the lock is released before Linear Done');
});

test('orchestrator source: the width is the pipeline’s — a pinned run is one lane — and the picks follow the clean tree and the checkout', () => {
  const src = source();
  assert.ok(src.includes('const width = PIN ? 1 : pipelineWidth({ freeKb: freeSpaceKb() });'), 'the width of the batch, from the free space the train’s disk has');
  assert.ok(at(src, "sh('git status --porcelain')") < at(src, 'await pickIssue()'), 'a clean tree is required before the pick');
  assert.ok(at(src, 'git fetch origin -q && git checkout -q --detach origin/main') < at(src, 'await pickIssue()'), '…and the train’s checkout is reset first');
  assert.ok(at(src, 'await pickIssue()') < at(src, 'await claimIssue(issue)'), 'each task is claimed before the next is picked');
  assert.ok(at(src, 'await claimIssue(issue)') < at(src, 'await runBatch(batch,'), '…and the batch is prepared only when it is picked');
  assert.ok(src.includes('const out = await prepareLane(issue, tree);') && src.includes('reported(issue, () => ship(out, issue))'), 'a failure of either step is reported on its issue');
});

test('orchestrator source: the width is measured for every batch, from the disk as it is then', () => {
  const src = source();
  const measured = at(src, 'pipelineWidth({ freeKb: freeSpaceKb() })');
  const batch = at(src, 'await runBatch(batch,');
  const loop = src.lastIndexOf('for (let done = 0; done < MAX_TASKS;)', measured);
  assert.ok(loop !== -1 && loop < measured, 'inside the batch loop');
  assert.ok(src.indexOf('for (let done = 0; done < MAX_TASKS;)') < measured && src.indexOf('await pickIssue()') > measured, 'ahead of the pick that fills the batch');
  assert.equal([...src.matchAll(/pipelineWidth\(/g)].length, 2, 'the width is asked in exactly one place — the run — and defined in one');
  assert.ok(!/pipelineWidth\(\)/.test(src), 'never without the measurement: unmeasured space is zero lanes');
});

test('orchestrator source: --no-release still ends the run — a parked task is never followed by another batch', () => {
  const src = source();
  assert.ok(src.includes("if (NO_RELEASE) { log('--no-release: parked after ACCEPT + document.'); return { ready: false, parked: true }; }"), 'a parked task says so');
  const stop = at(src, 'if (parked.some((out) => out && out.parked))');
  assert.ok(at(src, 'await runBatch(batch,') < stop && stop < at(src, 'done += batch.length;'), 'the run stops with the batch that parked a task, before the next is picked');
});

test('orchestrator source: a checkout git refuses stops the round before an executor starts', () => {
  const src = source();
  const checkout = at(src, 'const checkedOut = await sh(developCheckout(branch, salvage));');
  const refused = at(src, 'if (checkedOut.code !== 0) throw new Error(`cannot check out ${branch}');
  assert.ok(checkout < refused && refused < at(src, "const dev = await worker('executor',"), 'the exit code of the checkout is read before the executor is started');
});

// The orchestrator run for real, as the train runs it — in a fixture train, with a stand-in for
// the workers' CLI on the child's PATH. Its own log answers what the run decided; the stand-in
// notes every call it got (one line each) and where each executor ran.
function runTrain(t, { args = [], env = {}, picks = [], script = A_CYCLE, before = () => {} } = {}) {
  const repo = trainRepo(t);
  before(repo);
  const bin = mkdtempSync(join(tmpdir(), 'swarm-cli-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  const cli = join(bin, 'opencode');
  const notes = (name) => (existsSync(`${cli}.${name}`) ? readFileSync(`${cli}.${name}`, 'utf8').split('\n').filter(Boolean) : []);
  writeFileSync(`${cli}.answers`, picks.length ? `${picks.join('\n')}\n` : '');
  // One line per call (`opencode run <prompt>`: the prompt is the second argument), its newlines folded.
  writeFileSync(cli, ['#!/bin/sh', 'printf \'%s\n\' "$(printf \'%s\' "$2" | tr \'\\n\' \' \')" >> "$0.calls"', script, 'echo CLERK_OK', ''].join('\n'), { mode: 0o755 });
  const child = spawnSync(process.execPath, [fileURLToPath(ORCHESTRATOR), ...args], {
    cwd: repo.train, encoding: 'utf8', timeout: 120_000,
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SWARM_MIN_FREE_KB: '1', SWARM_PIPELINE_WIDTH: '', ...env },
  });
  return { ...repo, child, calls: notes('calls'), lanes: notes('lanes') };
}

// The stand-in a whole cycle can run on: the clerk picks from a list in turn and acknowledges
// its other operations; an executor commits one empty round on the branch it finds checked out
// and reports done; the reviewer accepts; the documenter writes its three blocks.
const A_CYCLE = [
  'case "$2" in',
  '  *"Read-only. In Linear team"*)',
  '    k=$(( $(cat "$0.picks" 2>/dev/null || echo 0) + 1 )); echo "$k" > "$0.picks"',
  '    answer=$(sed -n "${k}p" "$0.answers"); printf \'CLERK_OK %s\n\' "${answer:-SWARM_PICK::NONE}"',
  '    ;;',
  '  *"You are the EXECUTOR agent"*)',
  '    id=$(printf \'%s\' "$2" | sed -n \'s/^.*ISSUE: \\([A-Z][A-Z0-9]*-[0-9]*\\) — .*$/\\1/p\' | head -n 1)',
  '    printf \'executor %s %s\n\' "$id" "$(pwd -P)" >> "$0.lanes"',
  '    git -c user.name=t -c user.email=t@example.org commit -q --allow-empty -m "fix(x): a round on the branch — $id"',
  '    printf \'DEV_SUMMARY:\nstatus: done\ntests: none\nrisk: none\n\'',
  '    ;;',
  '  *"You are the REVIEWER agent"*) printf \'Analysis.\n\nVERDICT: ACCEPT\n\' ;;',
  '  *"You are the DOCUMENTER"*) printf \'CHLOG_FIXED:\n- the pipeline\nCHLOG_NOTES:\n- nothing else\nSTORY:\nA story.\nPR_TITLE:\nA pipeline test title\n\' ;;',
  'esac',
].join('\n');
const PICK = /Read-only\. In Linear team/;
const CLAIM = /Operation: for issue (CAR-\d+) \(id [^)]+\) set state to "In Progress"/;
const UNPINNED = { SWARM_PIN_ISSUE: '' };
const taskTree = (train, id) => join(train, '..', `web-ui-${id.toLowerCase()}`);

test('a run opens as many lanes as the disk has room for — the width is the measured one, not one by default', (t) => {
  const { child, calls } = runTrain(t, { args: ['--dry-run', '--max', '2'], env: UNPINNED });
  assert.equal(child.status, 0, `${child.stdout}\n${child.stderr}`);
  assert.match(child.stdout, /\] pipeline: 2 lane\(s\)$/m, 'two lanes by default on a disk with room for them');
  assert.equal(calls.filter((c) => PICK.test(c)).length, 1, '…and the run went on to its pick — one, then the empty queue ends the dry run');
  assert.match(child.stdout, /\] queue empty — no Todo issues labeled `swarm`\.$/m, '…and says so: a dry run ends at its first answer, so the empty queue is named where the pick loop stops for it');
  // Short of space the pipeline narrows: one lane, whatever the width says.
  const narrow = runTrain(t, { args: ['--dry-run', '--max', '2'], env: { ...UNPINNED, SWARM_MIN_FREE_KB: String(2 ** 40) } });
  assert.equal(narrow.child.status, 0, narrow.child.stdout);
  assert.match(narrow.child.stdout, /\] pipeline: 1 lane\(s\)$/m);
  // …and a pinned run is one lane wide whatever the disk has.
  const pinned = runTrain(t, { args: ['--dry-run', '--max', '2'], env: { SWARM_PIN_ISSUE: 'CAR-374' } });
  assert.equal(pinned.child.status, 0, pinned.child.stdout);
  assert.match(pinned.child.stdout, /\] pipeline: 1 lane\(s\) — pinned to CAR-374$/m);
});

// The conveyor as the issue tells it: two tasks are prepared at once, each in a tree of its own,
// and `--no-release` still ends the run with the batch that parked them.
test('two tasks are prepared side by side, each executor in the tree of its own task — the train’s checkout untouched — and a parked batch ends the run', (t) => {
  const { train, git, child, calls, lanes } = runTrain(t, {
    args: ['--max', '3', '--no-release'],
    env: UNPINNED,
    picks: ['SWARM_PICK::id-374::CAR-374::First task', 'SWARM_PICK::id-375::CAR-375::Second task', 'SWARM_PICK::id-376::CAR-376::Third task'],
  });
  assert.equal(child.status, 0, `${child.stdout}\n${child.stderr}`);
  assert.match(child.stdout, /\] pipeline: 2 lane\(s\)$/m);
  const lines = child.stdout.trim().split('\n');
  assert.match(lines.at(-1), /\] --no-release: a task of this batch is parked after ACCEPT \+ document — the run stops here, as a parked task always ended it\.$/, '…and the parked batch is the run’s last');
  assert.equal(lines.filter((l) => l.endsWith('--no-release: parked after ACCEPT + document.')).length, 2, 'both lanes parked');
  const real = realpathSync(train);
  for (const id of ['CAR-374', 'CAR-375']) {
    const tree = taskTree(real, id);
    assert.equal(git(tree, 'symbolic-ref', '--short', 'HEAD'), `swarm/${id.toLowerCase()}`, `${id}: its tree, on its branch`);
    assert.match(git(tree, 'log', '-1', '--format=%s'), new RegExp(`— ${id}$`), `${id}: the executor's round is committed on the branch`);
    assert.ok(lanes.includes(`executor ${id} ${tree}`), `${id}: the executor ran in the tree of its own task (${lanes.join(' | ')})`);
    assert.equal(git(tree, 'rev-list', '--count', 'origin/main..HEAD'), '1', `${id}: nothing of another task is on its branch`);
  }
  assert.equal(calls.filter((c) => PICK.test(c)).length, 2, 'two picks — the third task is never picked: the parked batch ended the run');
  assert.deepEqual(calls.filter((c) => CLAIM.test(c)).map((c) => c.match(CLAIM)[1]), ['CAR-374', 'CAR-375'], '…two claims, and nothing of CAR-376');
  assert.equal(existsSync(taskTree(real, 'CAR-376')), false);
  assert.equal(git(train, 'status', '--porcelain'), '', 'the train’s checkout is as clean as it began');
  assert.equal(spawnSync('git', ['symbolic-ref', '-q', 'HEAD'], { cwd: train }).status, 1, '…and detached at origin/main: no lane ran there');
});

// A directory at a lane's path that is no worktree of this repository: the lane fails before any
// executor starts, the failure is on its issue, and the lane beside it still runs its cycle.
test('a lane whose path is no worktree fails before an executor starts, is reported on its issue — and the lane beside it still runs', (t) => {
  const notMine = (dir) => { mkdirSync(join(dir, 'parent', 'web-ui-car-375')); writeFileSync(join(dir, 'parent', 'web-ui-car-375', 'not-mine.txt'), 'the operator’s'); };
  const { train, dir, git, child, calls, lanes } = runTrain(t, {
    args: ['--max', '2', '--no-release'], env: UNPINNED, before: (repo) => notMine(repo.dir),
    picks: ['SWARM_PICK::id-374::CAR-374::First task', 'SWARM_PICK::id-375::CAR-375::Second task'],
  });
  assert.equal(child.status, 1, `${child.stdout}\n${child.stderr}`);
  assert.match(child.stderr, /SWARM ERROR: .*web-ui-car-375 is there and is not a worktree of this repository/);
  const failed = calls.find((c) => c.includes('add comment to issue CAR-375'));
  assert.ok(failed && /⚠️ Swarm failed at step pipeline: .*is not a worktree of this repository/.test(failed), `the failure is commented on the issue of the lane (${calls.filter((c) => /add comment/.test(c)).join(' | ')})`);
  assert.ok(!lanes.some((l) => l.startsWith('executor CAR-375 ')), 'no executor ran for the refused lane');
  assert.ok(lanes.some((l) => l.startsWith('executor CAR-374 ')), 'the lane beside it still ran its cycle');
  assert.equal(existsSync(join(dir, 'parent', 'web-ui-car-375', 'not-mine.txt')), true, 'the directory is left as it was');
  assert.equal(git(train, 'status', '--porcelain'), '', 'the train’s checkout is untouched');
});

// A lane whose tree git cannot CREATE — a disk that fills mid-checkout, any git error. Git
// answers non-zero and removes the half-made tree: nothing is left at the lane's path. The
// failure report is a clerk's worker, and no process starts in a directory that is not there —
// the issue would have stayed In Progress with nothing but its "claimed" comment.
test('a lane whose tree cannot be created — nothing left at its path — is reported on its issue, from the train’s checkout; the lane beside it still runs', (t) => {
  const { train, dir, git, child, calls, lanes } = runTrain(t, {
    args: ['--max', '2', '--no-release'], env: UNPINNED,
    picks: ['SWARM_PICK::id-374::CAR-374::First task', 'SWARM_PICK::id-375::CAR-375::Second task'],
    // The checkout of one lane dies the way it does on a full disk: the tree gains a file that
    // needs a filter, and the filter fails in that lane's tree alone — git exits 128, removes
    // the half-made tree and its registration. (Real git, both 2.36 and 2.54.)
    before: ({ human, git: inClone }) => {
      writeFileSync(join(human, '.gitattributes'), 'leftover.txt filter=swarm-disk\n');
      writeFileSync(join(human, 'leftover.txt'), 'a file of the tree\n');
      inClone(human, 'add', '.');
      inClone(human, '-c', 'user.name=t', '-c', 'user.email=t@example.org', 'commit', '-qm', 'a filtered file');
      inClone(human, 'push', '-q', 'origin', 'main');
      inClone(human, 'config', 'filter.swarm-disk.clean', 'cat');
      inClone(human, 'config', 'filter.swarm-disk.required', 'true');
      inClone(human, 'config', 'filter.swarm-disk.smudge', 'case "$(pwd)" in *web-ui-car-375*) echo "fatal: No space left on device" >&2; exit 128;; esac; cat');
    },
  });
  assert.equal(existsSync(join(dir, 'parent', 'web-ui-car-375')), false, 'the state of the finding: git failed, and nothing is left at the lane’s path');
  assert.equal(child.status, 1, `${child.stdout}\n${child.stderr}`);
  assert.match(child.stderr, /SWARM ERROR: cannot create the task tree .*web-ui-car-375: .*No space left on device/);
  const failed = calls.find((c) => c.includes('add comment to issue CAR-375'));
  assert.ok(failed && /⚠️ Swarm failed at step pipeline: .*cannot create the task tree/.test(failed), `the failure is commented on the issue of the lane, from a directory that exists (${calls.filter((c) => /add comment/.test(c)).join(' | ')}\n${child.stdout})`);
  assert.ok(!lanes.some((l) => l.startsWith('executor CAR-375 ')), 'no executor ran for the lane');
  assert.ok(lanes.some((l) => l.startsWith('executor CAR-374 ')), 'the lane beside it still ran its cycle');
  assert.equal(git(train, 'status', '--porcelain'), '', 'the train’s checkout is untouched');
});

test('the swarm README documents the pipeline and the release lock, in generic words', () => {
  const readme = readFileSync(README, 'utf8');
  const start = readme.indexOf('## The pipeline');
  assert.ok(start !== -1, 'the pipeline has a section of its own');
  const end = readme.indexOf('\n## ', start + 1);
  const section = readme.slice(start, end === -1 ? undefined : end);
  for (const needle of ['SWARM_PIPELINE_WIDTH', 'SWARM_MIN_FREE_KB', 'release.lock', 'pid', 'stale', 'gates run again', 'web-ui-<task>', 'one at a time', 'retired', 'journal', 'every batch', 'parked', 'is not a worktree', 'reported', "started from the train's own checkout", 'uncommitted']) {
    assert.ok(section.includes(needle), `the section must say: ${needle}`);
  }
  assert.doesNotMatch(section, /\/Users\/|\/home\/|[A-Za-z]:\\\\/, 'no machine-specific absolute path');
  assert.ok(!readme.includes('The orchestrator creates no worktree'), 'the stale claim is gone: a task prepared beside another gets a worktree');
  assert.ok(readme.includes('git checkout --no-track -B swarm/car-xxx origin/main'), 'the cycle step names the checkout the develop phase runs: without an upstream');
});
