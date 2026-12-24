// parsePickOutput — the swarm orchestrator's Linear-pick parser and its identifier
// validator. Regression: the first live run had the clerk echo the FORMAT TEMPLATE
// (SWARM_PICK::<issueId>::<identifier>::<title> with literal angle-bracket
// placeholders); the old parser happily returned `<identifier>` as the issue, the
// branch checkout failed, and an executor started on `main`. The validator must
// refuse anything that is not a real Linear identifier (e.g. CAR-252).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parsePickOutput, acquireLock, developCheckout, changelogInsert, captureTestCount, baselineBump, currentBaselineCount, repoStateRecord, rotateReadmeRelease, prGateCommand, resolvePrUrl, priorVerification, progressJournal, roundContext, runForShaCommand, jobsAllGreen, assertOnBranch, taskOfSubject, salvageDecision, fillTemplate, reviewerVars, taskWorktreePaths, cleanupWorktrees, parsePorcelain, declaresWork, commitLeftovers, assertCleanTree, prodProbeOrigin, pingProbe, pingVerdict, loggableVersion, fromAlphabet, awaitProdSettled, qaSettleRace, qaRunIdCommand, remoteQa, qaEvidenceLines, parseDocumenterOutput, prTitleFor, shellQuote } from '../scripts/swarm/orchestrator.mjs';
const ORCHESTRATOR = new URL('../scripts/swarm/orchestrator.mjs', import.meta.url);

test('parses a real pick line', () => {
  const issue = parsePickOutput('blah\nSWARM_PICK::uuid-1::CAR-252::#/health: FIX_TARGETS keys\ntrailer');
  assert.deepEqual(issue, { id: 'uuid-1', identifier: 'CAR-252', title: '#/health: FIX_TARGETS keys' });
});

test('NONE means an empty queue', () => {
  assert.equal(parsePickOutput('SWARM_PICK::NONE'), null);
});

test('REFUSES the literal placeholder echo (the first-run regression)', () => {
  // The <…> check runs first, so the template echo is reported as placeholders.
  assert.throws(
    () => parsePickOutput('SWARM_PICK::<issueId>::<identifier>::<title>'),
    /placeholder characters/,
  );
});

test('REFUSES placeholder characters anywhere in the payload', () => {
  assert.throws(() => parsePickOutput('SWARM_PICK::uuid::<CAR-1>::title'), /placeholder characters/);
  assert.throws(() => parsePickOutput('SWARM_PICK::uuid::CAR-1::<title>'), /placeholder characters/);
});

test('ACCEPTS a real title with an arrow (NT$ -> TWD) — not a placeholder', () => {
  const issue = parsePickOutput('SWARM_PICK::uuid-2::CAR-372::salary-text: склеенные префиксы и NT$ -> TWD');
  assert.equal(issue.identifier, 'CAR-372');
  assert.equal(issue.title, 'salary-text: склеенные префиксы и NT$ -> TWD');
});

test('REFUSES garbage that does not name an issue', () => {
  assert.throws(() => parsePickOutput('SWARM_PICK::uuid::hello world::title'), /non-issue identifier/);
  assert.throws(() => parsePickOutput('no marker at all'), /cannot parse/);
});

// ── the executor's issue-identity pin (live-run regression: the CAR-258 executor
// fetched and implemented ANOTHER issue's body — ibm/oraclecloud scope instead of
// talentlink/google — because its prompt told it to "fetch the full issue BODY"
// without naming which issue). The develop-phase DESCRIPTION must repeat the
// identifier, and the executor role prompt must pin the identity. ──

test('develop prompt: the executor DESCRIPTION instruction names the exact identifier', async () => {
  const src = await import('node:fs').then((fs) =>
    fs.readFileSync(new URL('../scripts/swarm/orchestrator.mjs', import.meta.url), 'utf8'),
  );
  // The DESCRIPTION literal handed to the executor worker must carry the
  // {{IDENTIFIER}} interpolation — the body to fetch is EXACTLY this issue's.
  assert.match(
    src,
    /DESCRIPTION: `[^`]*EXACTLY \$\{issue\.identifier\}[^`]*`/,
    'executor DESCRIPTION must interpolate the picked issue identifier (fetch EXACTLY <id>…)',
  );
});

test('executor role prompt: rule 7 pins the issue identity', async () => {
  const fs = await import('node:fs');
  const role = fs.readFileSync(new URL('../scripts/swarm/roles/executor.md', import.meta.url), 'utf8');
  assert.match(role, /\{\{IDENTIFIER\}\}/, 'the identity pin must be templated per run');
  assert.match(
    role,
    /never fetch or implement any other issue['’s ]* body/i,
    'rule 7 must forbid fetching/implementing another issue’s body',
  );
});

// ── stale-lock takeover (live-run regression ×2: a SIGKILLed orchestrator never
// runs its cleanup unlink, and every next launch aborted with "another swarm
// instance holds the lock" until a human removed the file). A lock whose PID is
// dead must be taken over; a lock held by a live process must still refuse. ──

test('acquireLock: takes over a lock whose holder PID is dead', () => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-lock-'));
  const lock = join(dir, 'lock');
  // A genuinely dead PID: spawn `true`, which has exited by the time this runs.
  const deadPid = spawnSync('true').pid;
  writeFileSync(lock, String(deadPid));
  assert.equal(acquireLock(lock), true, 'a dead holder must be taken over');
  assert.equal(readFileSync(lock, 'utf8'), String(process.pid), 'the lock must record the new holder');
  rmSync(dir, { recursive: true, force: true });
});

test('acquireLock: still refuses a lock held by a live process', () => {
  const dir = mkdtempSync(join(tmpdir(), 'swarm-lock-'));
  const lock = join(dir, 'lock');
  writeFileSync(lock, String(process.pid)); // this test process is alive
  assert.throws(() => acquireLock(lock), /holds the lock/);
  rmSync(dir, { recursive: true, force: true });
});

// developCheckout — the develop-phase branch checkout contract. Regression: the
// v1.5 salvage semantics reused ANY existing task branch (`checkout -q branch
// || checkout -B`), so a stale branch left by an aborted run — cut from a base
// several releases old and carrying zero commits — silently became the
// executor's working base (the run-6 class: CAR-266 started on a pre-1.271.6
// tree). A branch with nothing to salvage must be refreshed onto current
// origin/main; only real salvaged work is continued.
test('developCheckout: an empty stale branch is reset onto origin/main', () => {
  assert.equal(
    developCheckout('swarm/car-266', 0),
    'git checkout -q --no-track -B swarm/car-266 origin/main',
    'zero salvaged commits → -B refresh (the stale-base fix), with no upstream: a tracking start point writes the shared .git/config, and two lanes check out at once (CAR-374)',
  );
});

test('developCheckout: salvaged work is continued, never wiped', () => {
  assert.equal(
    developCheckout('swarm/car-259', 4),
    'git checkout -q swarm/car-259',
    'committed salvaged work → plain checkout (the v1.5 no-wipe rule)',
  );
});

test('orchestrator source: the bare reuse-without-reset literal is gone', async () => {
  const src = readFileSync(new URL('../scripts/swarm/orchestrator.mjs', import.meta.url), 'utf8');
  assert.ok(
    !src.includes('git checkout -q ${branch} 2>/dev/null'),
    'the checkout-reuse-without-reset shell line must not return',
  );
  assert.ok(src.includes('developCheckout('), 'the develop phase must route through developCheckout()');
});

// changelogInsert — the release-manager's entry placement. Regression: three
// releases in a row the release script prepended the new `## [ver]` ABOVE the
// locale files' title + `>` preamble, breaking the ×18 preamble-first layouts
// and forcing a manual re-restore each time.
test('changelogInsert: the entry lands BELOW the locale preamble', () => {
  const content = '# Changelog (Deutsch)\n\n> Notiz Vorbemerkung.\n\n## [1.271.8] — 2026-11-12\n\n### Behoben\n- alt\n';
  const out = changelogInsert(content, '## [1.271.9] — 2026-11-12\n\n### Behoben\n- neu\n\n');
  assert.ok(out.startsWith('# Changelog (Deutsch)'), 'the preamble must stay at the top');
  assert.ok(out.indexOf('## [1.271.9]') < out.indexOf('## [1.271.8]'), 'the new entry precedes the old one');
  assert.ok(out.indexOf('> Notiz Vorbemerkung.') < out.indexOf('## [1.271.9]'), 'the preamble precedes the new entry');
});

test('changelogInsert: a preamble-less file prepends as before', () => {
  const content = '## [1.271.8] — 2026-11-12\n\n### Fixed\n- old\n';
  const out = changelogInsert(content, '## [1.271.9] — 2026-11-12\n\n### Fixed\n- new\n\n');
  assert.ok(out.startsWith('## [1.271.9]'), 'entry-first file prepends');
});

test('changelogInsert: a file with no release entry gets the entry prepended', () => {
  assert.equal(changelogInsert('header text\n', 'ENTRY\n'), 'ENTRY\nheader text\n');
});

// captureTestCount + baselineBump — the release manager's baseline bump.
// Regression: the no-blanket-version-sweep grader reds EVERY swarm release
// commit whose SDD baselines still name the previous version (v1.271.9 and
// v1.271.10 both needed a babysitter push within an hour of each other).
test('captureTestCount: reads the TAP pass line', () => {
  assert.equal(captureTestCount('ok 1 - x\n# tests 10\n# pass 8295\n# fail 0\n'), 8295);
});

test('captureTestCount: reads the spec-reporter line', () => {
  assert.equal(captureTestCount('✔ 8255 passing (30s)\n'), 8255);
});

test('captureTestCount: no summary line → null (no guessed numbers)', () => {
  assert.equal(captureTestCount('all systems nominal\n'), null);
});

// Node ≥ 20's spec reporter (the login shell's node on this machine is 24) closes with
// `ℹ pass N`, not TAP `# pass N` and not the old `✔ N passing`. The first cycle of the
// parent-sync wave (CAR-281) therefore bumped no baseline and no README tests badge.
test('captureTestCount: reads the current spec-reporter summary (ℹ pass N)', () => {
  assert.equal(captureTestCount('ℹ tests 8585\nℹ suites 8\nℹ pass 8568\nℹ fail 0\nℹ cancelled 0\nℹ skipped 17\nℹ todo 0\n'), 8568);
  assert.equal(captureTestCount('ℹ tests 18\nℹ pass 0\nℹ fail 18\n'), 0);
});

test('baselineBump: current line demotes to history, new current carries the gated count', () => {
  const before = '- Current count as of **v1.271.9**: **8255** unit + **210** Playwright (v1.271.9 — CAR-266 details)\n- Count as of **v1.271.8**: **8249** unit\n';
  const after = baselineBump(before, 'v1.271.10', 8295, '2026-11-12');
  assert.ok(after.includes('- Current count as of **v1.271.10**: **8295**'), 'new current line');
  assert.ok(after.includes('- Count as of **v1.271.9**: **8255**'), 'previous line demoted to history');
  assert.ok(after.indexOf('v1.271.10') < after.indexOf('v1.271.9'), 'current precedes history');
  assert.ok(after.includes('- Count as of **v1.271.8**: **8249**'), 'older history untouched');
});

test('baselineBump: no test count → file unchanged (no fabricated numbers)', () => {
  const before = '- Current count as of **v1.271.9**: **8255** unit + **210** Playwright (x)\n';
  assert.equal(baselineBump(before, 'v1.271.10', null, '2026-11-12'), before);
});

test('orchestrator source: the release manager routes through baselineBump', async () => {
  const src = readFileSync(new URL('../scripts/swarm/orchestrator.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('baselineBump('), 'the release manager must bump the baselines');
});

// currentBaselineCount + repoStateRecord — the release manager's PROJECT-CONTEXT record.
// Regression (CAR-283, v1.271.18): the record was written without its "<prev> → <count>
// tests" arrow. The no-blanket-version-sweep grader reads those arrows, newest first,
// and requires a continuous chain whose newest record ends at the CONVENTIONS baseline —
// it saw the chain end at 8563 while CONVENTIONS had moved to 8614, main went red at the
// release commit, and the tag waited on a manual docs push.
const PC_HEAD = '> **Repo state.** v1.271.17 (2026-11-28 — 8561 → 8563 tests: **v1.271.17** — CAR-281 — SmartRecruiters page cap, shipped by the agent swarm; the baseline and chain live in docs/sdd/CONVENTIONS.md) (';
const PC_NEXT = '> previous state: 2026-11-13 — 8450 → 8561 tests: **v1.271.16** — the parent-sync wave)';
const PC_BEFORE = ['# Project context', '', PC_HEAD, PC_NEXT, '> older history'].join('\n');
const chainOf = (text) => [...text.matchAll(/(\d{4}) → (\d{4}) tests/g)].map((x) => [x[1], x[2]]);

test('currentBaselineCount: reads the count CONVENTIONS names as current, or null', () => {
  assert.equal(currentBaselineCount('- Current count as of **v1.271.17**: **8563** unit + **210** Playwright (x)\n'), 8563);
  assert.equal(currentBaselineCount('- Count as of **v1.271.16**: **8561** unit\n'), null);
});

test('repoStateRecord: the new record starts where the previous one ended, which is demoted', () => {
  const out = repoStateRecord(PC_BEFORE, { version: 'v1.271.18', count: 8614, date: '2026-11-29', note: 'CAR-283 — adapters, shipped by the agent swarm', fallbackPrev: 8563 });
  const lines = out.split('\n');
  assert.equal(lines[2], '> **Repo state.** v1.271.18 (2026-11-29 — 8563 → 8614 tests: **v1.271.18** — CAR-283 — adapters, shipped by the agent swarm; the baseline and chain live in docs/sdd/CONVENTIONS.md) (');
  assert.equal(lines[3], '> previous state: 2026-11-28 — 8561 → 8563 tests: **v1.271.17** — CAR-281 — SmartRecruiters page cap, shipped by the agent swarm; the baseline and chain live in docs/sdd/CONVENTIONS.md) (');
  assert.equal(lines[4], PC_NEXT);
  assert.equal(lines[5], '> older history');
  assert.deepEqual(chainOf(out), [['8563', '8614'], ['8561', '8563'], ['8450', '8561']]);
});

// The v1.271.18 state itself: the head record carries no arrow, so the first arrow the
// grader sees is the NEXT record's. Starting the new record at the CONVENTIONS number
// (8614 — what the broken release wrote there) would leave the chain discontinuous.
test('repoStateRecord: an arrowless head record does not break the chain', () => {
  const broken = ['# Project context', '', '> **Repo state.** v1.271.18 (2026-11-29 — the swarm release shipped this version; the baseline and chain live in docs/sdd/CONVENTIONS.md) (', '> previous state: 2026-11-28 — 8561 → 8563 tests: **v1.271.17** — CAR-281)'].join('\n');
  const out = repoStateRecord(broken, { version: 'v1.271.19', count: 8620, date: '2026-11-30', note: 'CAR-284', fallbackPrev: 8614 });
  assert.deepEqual(chainOf(out), [['8563', '8620'], ['8561', '8563']]);
  assert.ok(out.includes('\n> previous state: 2026-11-29 — the swarm release shipped this version;'));
});

test('repoStateRecord: no arrow anywhere → the CONVENTIONS baseline starts the chain; without it, no arrow is invented', () => {
  const bare = '# Project context\n\n> **Repo state.** v1.271.17 (2026-11-28 — a hand-written record) (\n> previous state: older';
  const withFallback = repoStateRecord(bare, { version: 'v1.271.18', count: 8614, date: '2026-11-29', note: 'CAR-283', fallbackPrev: 8563 });
  assert.ok(withFallback.includes('v1.271.18 (2026-11-29 — 8563 → 8614 tests: **v1.271.18** — CAR-283; the baseline'));
  const without = repoStateRecord(bare, { version: 'v1.271.18', count: 8614, date: '2026-11-29', note: 'CAR-283' });
  assert.deepEqual(chainOf(without), []);
  assert.ok(without.includes('v1.271.18 (2026-11-29 — **v1.271.18** — CAR-283; the baseline'));
});

test('repoStateRecord: no count or no record → file unchanged (no fabricated numbers)', () => {
  assert.equal(repoStateRecord(PC_BEFORE, { version: 'v1.271.18', count: null, date: '2026-11-29', note: 'x' }), PC_BEFORE);
  const none = '# Project context\n\nno records here';
  assert.equal(repoStateRecord(none, { version: 'v1.271.18', count: 8614, date: '2026-11-29', note: 'x' }), none);
});

test('repoStateRecord: the note is one line and cannot forge a chain arrow', () => {
  const out = repoStateRecord(PC_BEFORE, { version: 'v1.271.18', count: 8614, date: '2026-11-29', note: 'cap 100 → 300\nnext line 8000 → 8100 tests', fallbackPrev: 8563 });
  assert.deepEqual(chainOf(out), [['8563', '8614'], ['8561', '8563'], ['8450', '8561']]);
  assert.equal(out.split('\n').length, PC_BEFORE.split('\n').length + 1);
  assert.ok(out.includes('**v1.271.18** — cap 100 -> 300 next line 8000 -> 8100 tests; the baseline'));
});

test('orchestrator source: the repo-state record carries the chain and the evals grade the release commit before its push', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('repoStateRecord('), 'the record must be written through repoStateRecord()');
  assert.ok(!src.includes('the swarm release shipped this version; the baseline and chain live'), 'the arrowless record writer must not return');
  const evals = src.indexOf('node evals/workflow/run.mjs');
  const push = src.indexOf('git push origin HEAD:refs/heads/main');
  assert.ok(evals !== -1, 'the repo-state evals run on the release commit');
  assert.ok(evals < push, '…and before the commit is pushed to main');
  assert.ok(src.includes('release evals are red'), 'a red grade must stop the release before the push');
  // The gitignored site mirrors carry the PREVIOUS version until the site's own sync
  // regenerates them (its prebuild hook): read before that, the site-build-after-fanout
  // grader is a false red on every checkout that ever built the site (v1.271.19).
  const sync = src.indexOf('node scripts/sync-assets.mjs');
  assert.ok(sync !== -1 && sync < evals, 'the site mirrors are regenerated before the evals read them');
});

// The false-Done guard on the salvage path: an "already merged" verdict
// requires a PR-squash marker `(#NNN)` in the commit subject. CAR-269 was
// closed as Done twice by infra commits that merely MENTION the identifier
// in their bodies ("chore(coverage): exempt … CAR-269 tracks raising the
// coverage").
test('orchestrator source: the salvage Done requires a PR marker', async () => {
  const src = readFileSync(new URL('../scripts/swarm/orchestrator.mjs', import.meta.url), 'utf8');
  assert.ok(
    src.includes("test(subj)"), 'the salvage path must inspect the commit subject',
  );
  assert.ok(
    src.includes('lacks a PR marker'),
    'the salvage path must refuse non-PR merges (the false-Done guard)',
  );
});

// ── rotateReadmeRelease — the release manager's README banner + badge
// rotation. Three releases (v1.271.13/.14/.15) shipped with a stale EN lead
// because the release script rotated CHANGELOGs but never READMEs; the
// manual sweeps then missed the EN trail (it stayed on v1.271.12 through
// v1.271.15) and the EN lead's trailing test count (8411 while every badge
// said 8450). The rotation moves the lead version, demotes the old lead
// into the trail, and follows the language-independent badges. ──

const EN_BANNER = [
  '# career-ops-ui',
  '',
  '[![tests](https://img.shields.io/badge/tests-8411%20passed-brightgreen)](#tests)',
  '[![release](https://img.shields.io/badge/release-v1.271.14-blue)](https://github.com/Fighter90/career-ops-ui/releases/tag/v1.271.14)',
  '',
  '> **🆕 Latest release — v1.271.14** — the **parent-sync wave**. Tests 8411.',
  '> **Previous — v1.271.13** — the wire-weight fix.',
  '',
].join('\n');

test('rotateReadmeRelease: lead takes the new version, the trail is demoted', () => {
  const out = rotateReadmeRelease(EN_BANNER, 'v1.271.15', 'v1.271.14', 8450);
  assert.ok(out.includes('🆕 Latest release — v1.271.15'), 'lead moves to the new version');
  assert.ok(out.includes('Previous — v1.271.14'), 'the trail carries the version released over');
  assert.ok(!out.includes('v1.271.13'), 'the two-releases-ago version leaves the banner');
});

test('rotateReadmeRelease: badges follow (release, tag, tests count)', () => {
  const out = rotateReadmeRelease(EN_BANNER, 'v1.271.15', 'v1.271.14', 8450);
  assert.ok(out.includes('release-v1.271.15-blue'));
  assert.ok(out.includes('releases/tag/v1.271.15'));
  assert.ok(out.includes('tests-8450%20passed'));
  assert.ok(!out.includes('tests-8411%20passed'), 'the stale badge number is gone');
});

test('rotateReadmeRelease: the localized trailing count moves in every script', () => {
  const cases = [
    ['> **🆕 Latest — v1.271.14** — x. Tests 8411.', 'Tests 8450.'],
    ['> **🆕 Latest — v1.271.14** — x. Tests: 8411.', 'Tests: 8450.'],
    ['> **🆕 Dernière — v1.271.14** — x. Tests : 8411.', 'Tests : 8450.'],
    ['> **🆕 Последний релиз — v1.271.14** — x. Тесты: 8411.', 'Тесты: 8450.'],
    ['> **🆕 最新リリース — v1.271.14** — x。テスト 8411。', 'テスト 8450。'],
    ['> **🆕 最新版本 — v1.271.14** — x。测试 8411。', '测试 8450。'],
    ['> **🆕 नवीनतम — v1.271.14** — x। टेस्ट 8411।', 'टेस्ट 8451।'.replace('8451', '8450')],
    ['> **🆕 சமீபத்திய — v1.271.14** — x. டெஸ்ட்கள் 8411.', 'டெஸ்ட்கள் 8450.'],
  ];
  for (const [lead, expect] of cases) {
    const out = rotateReadmeRelease(lead, 'v1.271.15', 'v1.271.14', 8450);
    assert.ok(out.includes(expect), `trailing count localized: ${expect}`);
  }
});

test('rotateReadmeRelease: a lead without the trailing count is left alone there', () => {
  const lead = '> **🆕 Latest — v1.271.14** — no count here, ends with words.';
  const out = rotateReadmeRelease(lead, 'v1.271.15', 'v1.271.14', 8450);
  assert.ok(out.includes('v1.271.15'));
  assert.ok(out.endsWith('ends with words.'), 'no fabricated number');
});

test('rotateReadmeRelease: lead without oldVersion → content untouched (no guessing)', () => {
  const handEdited = EN_BANNER.replace(/v1\.271\.14/g, 'v9.9.9');
  assert.equal(rotateReadmeRelease(handEdited, 'v1.271.15', 'v1.271.14', 8450), handEdited);
});

test('rotateReadmeRelease: null test count → versions rotate, badge numbers keep', () => {
  const out = rotateReadmeRelease(EN_BANNER, 'v1.271.15', 'v1.271.14', null);
  assert.ok(out.includes('🆕 Latest release — v1.271.15'));
  assert.ok(out.includes('tests-8411%20passed'), 'no fabricated badge number');
  assert.ok(out.includes('release-v1.271.15-blue') === false, 'badges untouched without a count');
});

test('orchestrator source: the release manager rotates the READMEs into the release commit', async () => {
  const src = readFileSync(new URL('../scripts/swarm/orchestrator.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('rotateReadmeRelease('), 'the rotation must be wired');
  assert.ok(src.includes('README.*.md'), 'the release commit must carry the rotated READMEs');
});

// ── Release-train gates — the first cycle of the 2026-11-28 parent-sync wave (CAR-281) ──
// `gh pr checks --watch --require-passing` exited 1 one second after the PR was opened
// (a just-opened PR has no checks registered yet), the exit code was not read, and the PR
// was squash-merged with every check still pending. In the same cycle `git push origin
// main` from the detached HEAD pushed the stale local `main` (the release commit stayed
// on the machine), `package-lock.json` kept its version bump uncommitted, and the tag,
// publish and remote-QA steps ran on unchecked exit codes. ──

// ── prGateCommand — behavioural, on a scripted `gh`. CAR-284 (PR #662): `gh pr checks
// --watch` left its loop on one failed refresh (gh breaks out on ANY populateStatusChecks
// error and exits non-zero), the `|| true` swallowed that, and the bucket read right
// after saw a queued job — "Unit + integration (node 18) pending" — and failed the gate.
// The PR was green all along; the train stood still until the morning. The gate now
// POLLS the authoritative buckets until they settle.
// LOCAL-GATE (owner decision 2026-12-11): with SWARM_CI_GATE=off the gate is `npm run
// test:e2e:browser` instead of the poll — and the swarm driver exports `off` into the very
// environment this suite runs in (2026-12-12: five of these tests went red in the driver's
// gate, each after launching the browser regression in the poll's place). The branch is the
// test's choice: runGate takes the variable out of the child's environment unless a test
// sets it, and `npm` is a stub — a unit run never launches the browser regression. ──
const GH_STUB = `#!/bin/bash
# scripted gh. \`pr view\` answers the number of registered checks (3, or 0 when the
# script's first line is NOVIEW). Every \`pr checks --json bucket --jq …\` call takes the
# next script line — "failed<TAB>pending" counts, or ERROR for a failed read — and
# prints it; the name listing prints one failed check as gh's --jq would. Calls are logged.
echo "$1 $2 $5" >> "$GH_STUB_CALLS"
if [ "$1 $2" = "pr view" ]; then [ "$(head -n 1 "$GH_STUB_SCRIPT" 2>/dev/null)" = "NOVIEW" ] && exit 0; echo 3; exit 0; fi
if [ "$5" = "bucket,name" ]; then echo "  fail  unit"; exit 0; fi
line=$(head -n 1 "$GH_STUB_SCRIPT"); tail -n +2 "$GH_STUB_SCRIPT" > "$GH_STUB_SCRIPT.tmp"; mv "$GH_STUB_SCRIPT.tmp" "$GH_STUB_SCRIPT"
[ "$line" != "ERROR" ] || { echo "HTTP 502: bad gateway" >&2; exit 1; }
printf '%s\\t%s\\n' "\${line%% *}" "\${line##* }"
`;
// scripted npm: prints its arguments, exits with NPM_STUB_EXIT (0 when unset).
const NPM_STUB = `#!/bin/bash
echo "NPM_STUB $*"
exit "\${NPM_STUB_EXIT:-0}"
`;
function runGate(script, opts = {}, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pr-gate-'));
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin', 'gh'), GH_STUB, { mode: 0o755 });
  writeFileSync(join(dir, 'bin', 'npm'), NPM_STUB, { mode: 0o755 });
  writeFileSync(join(dir, 'script'), script.map((l) => `${l}\n`).join(''));
  const base = { ...process.env };
  delete base.SWARM_CI_GATE;
  const calls = join(dir, 'calls');
  const r = spawnSync('bash', ['-c', prGateCommand('654', { sleepSec: 0, pollSec: 0, ...opts })], {
    encoding: 'utf8',
    env: { ...base, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, GH_STUB_SCRIPT: join(dir, 'script'), GH_STUB_CALLS: calls, ...env },
  });
  const out = `${r.stdout}${r.stderr}`;
  const ghCalls = existsSync(calls) ? readFileSync(calls, 'utf8') : '';
  rmSync(dir, { recursive: true, force: true });
  return { code: r.status, out, ghCalls };
}

test('prGateCommand: polls the buckets until they settle — pending then pass is a pass', () => {
  const r = runGate(['0 2', '0 1', '0 0']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /all checks passed/);
  assert.doesNotMatch(r.out, /still pending|a check failed/);
});

test('prGateCommand: a failed or cancelled check fails the gate at once and is named', () => {
  const r = runGate(['0 1', '1 1']);
  assert.equal(r.code, 1);
  assert.match(r.out, /unit/, r.out);
});

test('prGateCommand: a failed read of the checks is retried, never read as a failure', () => {
  const r = runGate(['0 1', 'ERROR', '0 1', 'ERROR', 'ERROR', 'ERROR', '0 0']); // four in a row, then clean
  assert.equal(r.code, 0, r.out);
});

test('prGateCommand: checks that cannot be read five times in a row fail the gate', () => {
  const r = runGate(['ERROR', 'ERROR', 'ERROR', 'ERROR', 'ERROR']);
  assert.equal(r.code, 1);
  assert.match(r.out, /could not be read/);
});

test('prGateCommand: still pending past the limit fails the gate instead of waiting forever', () => {
  const r = runGate(['0 1', '0 1', '0 1'], { maxSec: 0 });
  assert.equal(r.code, 1);
  assert.match(r.out, /still pending/);
});

test('prGateCommand: a PR that never registers checks fails the gate', () => {
  const r = runGate(['NOVIEW'], { attempts: 2 });
  assert.equal(r.code, 1);
  assert.match(r.out, /no checks were registered/);
});

// The gate's other branch, chosen by this test — never by the environment the suite runs in.
test('prGateCommand: with SWARM_CI_GATE=off the browser regression is the gate — its exit code is the verdict and no check is polled', () => {
  const green = runGate([], {}, { SWARM_CI_GATE: 'off' });
  assert.equal(green.code, 0, green.out);
  assert.match(green.out, /LOCAL-GATE: Actions are billing-locked/);
  assert.match(green.out, /NPM_STUB run test:e2e:browser/);
  assert.equal(green.ghCalls, '', 'the Actions checks are not read at all');
  const red = runGate([], {}, { SWARM_CI_GATE: 'off', NPM_STUB_EXIT: '1' });
  assert.equal(red.code, 1, red.out);
});

test('prGateCommand: `gh pr checks --watch` is not what the verdict rests on', () => {
  assert.doesNotMatch(prGateCommand('654'), /--watch/, 'the watch loop exits on any refresh error; the buckets are polled instead');
  assert.doesNotMatch(prGateCommand('654'), /--require-passing/, 'gh 2.98 has no --require-passing flag');
});

test('prGateCommand: a PR reference is charset-validated before it reaches the shell', () => {
  assert.throws(() => prGateCommand('654; rm -rf /'), /PR number/);
  assert.throws(() => prGateCommand(''), /PR number/);
});

// resolvePrUrl — the PR the release manager gates and merges. A cycle that died after
// opening its PR (CAR-284's gate misread a queued job) must be able to run again on the
// same branch: `gh pr create` then fails with "already exists", and the PR that exists
// is the one to continue with — its CI is already there.
test('resolvePrUrl: the PR gh created, else the one the branch already has, else nothing', () => {
  const url = 'https://github.com/Fighter90/career-ops-ui/pull/662';
  assert.equal(resolvePrUrl(`remote: \nremote: Create a pull request for 'swarm/car-284' by visiting: https://github.com/Fighter90/career-ops-ui/compare/swarm/car-284?expand=1\n${url}\n`, null), url);
  assert.equal(resolvePrUrl('gh: a pull request for branch "swarm/car-284" already exists', `${url}\n`), url);
  assert.equal(resolvePrUrl('gh: already exists', 'not a url'), null, 'anything but a GitHub pull URL is no PR');
  assert.equal(resolvePrUrl('', ''), null);
});

// priorVerification — the note a parallel verification round leaves for the executor
// (.task-board/verified-<IDENTIFIER>.md). The executor's round on a pre-developed branch
// is the dearest part of a cycle (≈60 model turns, ~25 minutes); under the plan's 5-hour
// quota it is paid for twice when the same verification was already done in parallel.
test('priorVerification: the note left for the executor, or nothing', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'prior-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.equal(priorVerification(dir, 'CAR-291'), '', 'no note → nothing');
  writeFileSync(join(dir, 'verified-CAR-291.md'), '  verified E1–E4 against the parent; added 5 red-on-base tests (491d5634)  \n');
  assert.equal(priorVerification(dir, 'CAR-291'), 'verified E1–E4 against the parent; added 5 red-on-base tests (491d5634)');
  assert.equal(priorVerification(dir, '../CAR-291'), '', 'an identifier is never a path');
  assert.equal(priorVerification(dir, 'CAR-292'), '', 'another issue\'s note is never read');
  writeFileSync(join(dir, 'verified-CAR-293.md'), 'x'.repeat(5000));
  assert.equal(priorVerification(dir, 'CAR-293').length, 1500, 'bounded');
});

test('orchestrator source: the executor round reads the prior verification note of the branch', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('priorVerification(STATE, issue.identifier)'), 'the note is read from the swarm state dir');
  assert.ok(src.includes('PRIOR VERIFICATION OF THIS BRANCH'), 'and handed to the executor');
});

test('orchestrator source: a branch that already has a PR continues with that PR', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('resolvePrUrl('), 'the PR URL is resolved through resolvePrUrl()');
  assert.ok(src.includes('gh pr view ${branch} --json url'), 'the existing PR of the branch is looked up when create prints no URL');
});

test('runForShaCommand: names the run of exactly this commit, or fails', () => {
  const sha = '8f5d09d6c7c2a1f0e3b4d5c6a7b8c9d0e1f2a3b4';
  const cmd = runForShaCommand('ci.yml', sha, { attempts: 6, sleepSec: 10 });
  assert.match(cmd, /--workflow=ci\.yml/);
  // the jq expression sits inside a bash double-quoted argument, so the quotes are escaped
  assert.ok(cmd.includes(`select(.headSha==\\"${sha}\\")`), 'must match the release commit sha');
  assert.match(cmd, /seq 1 6/);
  assert.match(cmd, /exit 1/, 'no run for the sha → failure, never an older run');
  assert.throws(() => runForShaCommand('ci.yml; echo pwned', sha), /workflow/);
  assert.throws(() => runForShaCommand('ci.yml', 'not-a-sha'), /sha/);
});

test('jobsAllGreen: every job succeeded or was skipped', () => {
  assert.equal(jobsAllGreen('links — README ×17 + wiki: success\nsite — all pages × all locales: success'), true);
  assert.equal(jobsAllGreen('prod — live scan + LLM × all locales: skipped\nprod: success'), true);
  assert.equal(jobsAllGreen('site — all pages × all locales: failure'), false);
  assert.equal(jobsAllGreen('prod: cancelled'), false);
  assert.equal(jobsAllGreen(''), false);
});

test('orchestrator source: the PR gate and the merge are enforced, never advisory', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('prGateCommand('), 'the release manager must route the PR gate through prGateCommand()');
  assert.ok(src.includes('PR gate failed'), 'a non-zero gate must throw');
  assert.ok(src.includes('pr merge failed'), 'a failed merge must throw');
  assert.ok(
    !src.includes('gh pr checks --watch ${prUrl.split'),
    'the one-shot watch that exited on "no checks reported" must not return',
  );
});

test('orchestrator source: the release commit is pushed from HEAD and carries the lockfile', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('HEAD:refs/heads/main'), 'detached HEAD → main: the release commit itself is pushed');
  assert.ok(!src.includes('&& git push origin main`'), 'the stale-local-main push must not return');
  assert.match(src, /git add [^\n`]*package-lock\.json/, 'package-lock.json is staged with the version bump');
});

test('orchestrator source: a red main CI, a failed tag push or a non-green remote QA stop the train', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('runForShaCommand('), 'main CI is waited for by the release commit sha');
  assert.ok(src.includes('main CI is red'), 'a red main is not tagged');
  assert.ok(src.includes('tag push failed'), 'an existing tag is an error, not a reused release');
  assert.ok(src.includes('jobsAllGreen('), 'the remote-QA verdict is asserted, not just logged');
  assert.ok(src.includes('remote QA is not green'), 'a failed prod QA is an error');
});

const REVIEWER = new URL('../scripts/swarm/roles/reviewer.md', import.meta.url);

// The reviewer's diff. The template SAYS "the diff is provided below between <DIFF>
// tags" — but carried no {{DIFF}} placeholder, so the orchestrator's DIFF variable was
// substituted into nothing and every reviewer in every cycle judged the issue text
// without ever seeing a line of the diff (found live: two RETURNs that complain
// "no diff was included", and ACCEPTs that could not have been diff-based).
test('orchestrator source: the reviewer template actually embeds the diff', () => {
  const tpl = readFileSync(REVIEWER, 'utf8');
  assert.match(tpl, /<DIFF>\s*\n\{\{DIFF\}\}\s*\n<\/DIFF>/, 'the template must embed {{DIFF}} inside the <DIFF> tags');
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  // The call site hands its diff to the one assembly the test below exercises: a value
  // built anywhere else — inline, wrapped — is invisible to that test. The review phase
  // itself is reviewVerdict() (tests/swarm-review-timeout.test.mjs); it passes the variables
  // to the reviewer untouched.
  assert.match(src, /await reviewVerdict\(reviewerVars\(\{[\s\S]*?\bdiff: diff\.all\b/, 'the orchestrator must pass the diff into the template through reviewerVars()');
  assert.match(src, /const prompt = fillTemplate\(ROLES\[role\], vars\)/, 'every role prompt is filled by the one fillTemplate()');
});

// ── The review contract (CAR-362). A review in a fresh context exists to refute the
// author's assumptions, not to confirm them: CAR-287 and CAR-293 each spent a cycle on a
// RETURN that carried no counterexample. The template IS the deliverable, so the gate
// reads it — one assertion per clause of the issue, phrased before the template was
// written — and the assembly that hands the reviewer its diff is exercised, not grepped. ──

// One blank-line-separated paragraph of a text: the one containing `needle`.
const paragraph = (text, needle) => {
  const at = text.indexOf(needle);
  assert.ok(at !== -1, `the reviewer prompt must still say: ${needle}`);
  const from = Math.max(0, text.lastIndexOf('\n\n', at) + 2);
  const to = text.indexOf('\n\n', at);
  return text.slice(from, to === -1 ? undefined : to);
};

// A phrase as a case-insensitive match that survives the template's line wrapping and
// punctuation: the gate pins wording, not layout.
const phrase = (s) => new RegExp(s.replace(/[ ,]+/g, '[\\s,]+'), 'i');

// A diff of the reviewer template itself carries the tag text as CONTENT (`+<DIFF>`
// below). The pin therefore counts the STRUCTURAL tags only: whole lines that are exactly
// a tag, which no added, removed or context line of a unified diff can ever be.
const TAGGING_DIFF = [
  'diff --git a/scripts/swarm/roles/reviewer.md b/scripts/swarm/roles/reviewer.md',
  '--- a/scripts/swarm/roles/reviewer.md',
  '+++ b/scripts/swarm/roles/reviewer.md',
  '@@ -11,6 +11,10 @@',
  '+<DIFF>',
  '+{{DIFF}}',
  '+</DIFF>',
  ' The commit message is the first line inside the diff header.',
].join('\n');

test('reviewer prompt: the diff sits once, between a single <DIFF> pair — through the real template and the real variables', () => {
  const prompt = fillTemplate(readFileSync(REVIEWER, 'utf8'), reviewerVars({
    identifier: 'CAR-362', title: 'the review contract', description: '(judge the diff below)', diff: TAGGING_DIFF,
  }));
  assert.match(prompt, /^ISSUE: CAR-362 — the review contract\n\(judge the diff below\)$/m, 'the header is filled too');
  const lines = prompt.split('\n');
  const open = lines.indexOf('<DIFF>');
  const close = lines.indexOf('</DIFF>');
  assert.ok(open !== -1 && close > open, 'the structural pair is there, opener first');
  assert.equal(lines.lastIndexOf('<DIFF>'), open, 'exactly one structural opener — the CAR-294 log showed two');
  assert.equal(lines.lastIndexOf('</DIFF>'), close, '…and exactly one structural closer');
  assert.deepEqual(lines.slice(open + 1, close), TAGGING_DIFF.split('\n'), 'and nothing between them but the diff itself');
});

test('reviewer prompt: every placeholder of the template is fed, none is left unfilled', () => {
  const prompt = fillTemplate(readFileSync(REVIEWER, 'utf8'), reviewerVars({
    identifier: 'CAR-362', title: 'T', description: 'D', diff: 'diff --git a/f b/f\n',
  }));
  assert.doesNotMatch(prompt, /\{\{[A-Za-z_]+\}\}/, 'no placeholder survives the fill');
  assert.match(prompt, /^ISSUE: CAR-362 — T\nD$/m, '…each is replaced by its own variable');
  assert.ok(prompt.includes('diff --git a/f b/f'), '…and the diff is in');
});

test('reviewerVars: the diff is bounded at 60 KB; no diff is an empty one', () => {
  const vars = reviewerVars({ identifier: 'CAR-362', title: 'T', description: 'D', diff: 'x'.repeat(70_000) });
  assert.equal(vars.DIFF.length, 60_000, 'the reviewer prompt stays bounded');
  assert.equal(reviewerVars({ identifier: 'CAR-362', title: 'T', description: 'D', diff: null }).DIFF, '');
});

// The fill must take a value as it is. The sequences are built from character codes on
// purpose: written literally they would sit in the diff of this very test, and the fill
// they pin is the one that hands that diff to a reviewer.
test('fillTemplate: a value reaches the prompt verbatim — dollar replacement patterns included', () => {
  const D = String.fromCharCode(36);
  const value = [
    `+  esc(re, "${D}&")`,
    `+  head = '${D}\`'; tail = "${D}'"; dollar = '${D}${D}'`,
  ].join('\n');
  assert.equal(fillTemplate('HEAD\n{{DIFF}}\nTAIL', { DIFF: value }), `HEAD\n${value}\nTAIL`);
  assert.equal(fillTemplate('{{A}} {{B}} {{A}}', { A: `${D}&`, B: null }), `${D}&  ${D}&`, 'a null variable is an empty string');
});

test('reviewer prompt: for critical logic the reviewer hunts a counterexample — a concrete input that breaks the requirement, with the sequence of operations', () => {
  const hunt = paragraph(readFileSync(REVIEWER, 'utf8'), 'COUNTEREXAMPLE');
  assert.match(hunt, /refute/i, 'the fresh context is there to refute the author, not to confirm them');
  for (const clause of ['critical logic', 'concrete input', 'requirement breaks', 'sequence of operations'].map(phrase)) {
    assert.match(hunt, clause, `the hunt states its ${clause}`);
  }
});

test('reviewer prompt: a finding is a defect + the condition that shows it + the proof', () => {
  const findings = paragraph(readFileSync(REVIEWER, 'utf8'), 'A finding is three parts');
  for (const part of [/\bDEFECT\b/, /\bCONDITION\b/, /\bPROOF\b/]) {
    assert.match(findings, part, `every finding names its ${part}`);
  }
  assert.match(findings, /file:line/, '…the proof is a line of the diff');
  assert.match(findings, /\btest\b/, '…or a test that demonstrates it');
  assert.match(findings, phrase('leave it out'), 'a remark without all three parts is not reported');
});

test('reviewer prompt: style remarks are a separate, non-blocking list', () => {
  const tpl = readFileSync(REVIEWER, 'utf8');
  const block = tpl.slice(tpl.indexOf('Print EXACTLY this block'));
  assert.match(block, /^VERDICT: RETURN\nnotes:/m, 'the findings follow the RETURN line');
  assert.ok(block.indexOf('notes:') < block.indexOf('style:'), '…and style is its own list after them');
  const rule = paragraph(tpl, 'Style remarks');
  assert.match(rule, phrase('NOT findings'), 'a style remark is not a finding');
  assert.match(rule, phrase('never decide the verdict'), '…so it never decides the verdict');
  assert.match(rule, phrase('is an ACCEPT'), 'a diff whose only remarks are style remarks is accepted');
});

test('reviewer prompt: zero findings is a complete verdict — no quota to fill', () => {
  const rule = paragraph(readFileSync(REVIEWER, 'utf8'), 'Zero findings');
  assert.match(rule, phrase('complete, legitimate verdict'), '…said to be legitimate');
  assert.match(rule, phrase('no minimum number of remarks'), '…with no minimum');
  assert.match(rule, phrase('never invent a finding'), '…and nothing invented to fill one');
});

test('reviewer prompt: the tautological oracle is a review axis of its own, and a RETURN', () => {
  const tpl = readFileSync(REVIEWER, 'utf8');
  const at = tpl.indexOf('REVIEW CHECKLIST');
  assert.ok(at !== -1, 'the template carries the checklist');
  const items = tpl.slice(at).split(/^(?=\d+\. )/m).slice(1);
  const own = items.filter((item) => /tautological/i.test(item));
  assert.equal(own.length, 1, 'the tautological check lives in ONE checklist item, not as a clause of another');
  assert.match(own[0], /^\d+\. Tautological oracle/i, '…a numbered item of its own');
  assert.match(own[0], phrase('own axis'), '…and it says so');
  assert.match(own[0], phrase('expectations are derived from the implementation'), 'naming what makes an oracle tautological');
  assert.match(own[0], /\bRETURN\b/, '…and its consequence');
});

// The salvage must consult ORIGIN, not only the local branch. The task branch is pushed
// at release time (git push -u origin swarm/car-N) and an interrupted cycle's work then
// exists ONLY there — a local-only salvage check returned 0 and `checkout -B` reset the
// branch over six finished commits (CAR-287, found live twice in one morning).
test('orchestrator source: the round salvage consults origin before resetting the branch', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes('ls-remote --exit-code --heads origin ${branch}'), 'the salvage must ask origin for the task branch');
  assert.ok(src.includes('git rev-list --count origin/main..$originRef'), '…count what origin carries');
  assert.ok(src.includes('git branch -f ${branch} ${originRef}'), '…restore the origin branch locally before the -B reset');
});

// The review/documenter diffs use two-dot (direct A→B): after the integrator merges
// origin/main into a salvaged branch, the three-dot form (merge-base→HEAD) collapses to
// EMPTY — the reviewer received an empty <DIFF> and the documenter an empty stat
// (CAR-287 round 3, found live). Two-dot keeps showing exactly the branch's changes.
test('orchestrator source: the review and documenter diffs are two-dot', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(!src.includes('git diff origin/main...HEAD'), 'three-dot review diff must not return');
  assert.ok(!src.includes('git diff --stat origin/main...HEAD'), 'three-dot doc stat must not return');
  assert.ok(src.includes('git diff origin/main HEAD'), 'two-dot review diff present');
  assert.ok(src.includes('git diff --stat origin/main HEAD'), 'two-dot doc stat present');
});

// ── The HEAD sentinel (CAR-294, 2026-12-04 — the shared-checkout incident). An interactive
// session in the SAME checkout cherry-picked another task's commits into the task branch
// and switched the checkout to swarm/car-287. The orchestrator counts and gates `HEAD`, so
// the tester reported green on the foreign tree and the reviewer was handed a diff
// reverting v1.271.25; only a manual stop kept the cycle from the push. Every phase that
// trusts the tree now reads `git symbolic-ref --short HEAD` first and throws unless it
// names the task branch. The runner is injectable, so the sentinel is pinned on a scripted
// shell; the wiring is pinned on the source, like the evals-before-push ordering above. ──

test('orchestrator source: the HEAD sentinel stands between the phases, ahead of every push, PR and tag', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  const at = (needle) => {
    const i = src.indexOf(needle);
    assert.ok(i !== -1, `the orchestrator must still contain: ${needle}`);
    return i;
  };
  // phase → the worker that ran before it (HEAD is unchecked while an agent works) and the
  // phase's first command, which must not run on a foreign checkout.
  const phases = [
    ['salvage', "worker('executor'", 'git rev-list --count origin/main..HEAD'],
    ['tester', "worker('executor'", "sh('npm run test:ci'"],
    ['reviewer', "sh('npm run test:ci'", 'git diff origin/main HEAD'],
    ['documenter', 'await reviewVerdict(', 'git diff --stat origin/main HEAD'],
    ['release', "worker('documenter'", 'git push -u origin ${branch}'],
  ];
  for (const [phase, after, first] of phases) {
    const guard = at(`assertOnBranch(branch, '${phase}')`);
    assert.ok(at(after) < guard, `the ${phase} sentinel runs after ${after}`);
    assert.ok(guard < at(first), `the ${phase} sentinel runs before ${first}`);
  }
  // The release phase's later side effects, by name.
  const release = at("assertOnBranch(branch, 'release')");
  assert.ok(release < at('gh pr create --head'), 'the sentinel precedes the PR');
  assert.ok(release < at('git tag v${ver} && git push origin v${ver}'), 'the sentinel precedes the tag');
});

// A scripted shell for the sentinel: every call is recorded and answered from the script.
const SCRIPTED = (...answers) => {
  const ran = [];
  const exec = async (cmd) => { ran.push(cmd); return answers[ran.length - 1]; };
  return { ran, exec };
};
const ON = (branch) => ({ code: 0, out: `${branch}\n` });
// What `git symbolic-ref --short HEAD` does on a detached HEAD: prints nothing, exits 128.
const DETACHED = { code: 128, out: '', err: 'fatal: ref HEAD is not a symbolic ref' };

test('assertOnBranch: a match passes — the phase runs', async () => {
  const shell = SCRIPTED(ON('swarm/car-366'), { code: 0, out: 'gates green' });
  const tester = async () => {
    await assertOnBranch('swarm/car-366', 'tester', shell.exec);
    return shell.exec('npm run test:ci');
  };
  assert.equal((await tester()).out, 'gates green');
  assert.deepEqual(shell.ran, ['git symbolic-ref --short HEAD', 'npm run test:ci'], 'the sentinel is the phase’s first command');
});

test('assertOnBranch: a mismatch aborts before the phase runs', async () => {
  const shell = SCRIPTED(ON('swarm/car-287'), { code: 0, out: 'gates green' });
  const tester = async () => {
    await assertOnBranch('swarm/car-366', 'tester', shell.exec);
    return shell.exec('npm run test:ci');
  };
  await assert.rejects(tester, (e) => {
    assert.match(String(e), /HEAD sentinel \(tester\)/, 'the error names the phase');
    assert.match(String(e), /swarm\/car-287/, '…the branch HEAD is on');
    assert.match(String(e), /swarm\/car-366/, '…and the one it must be on');
    return true;
  });
  assert.deepEqual(shell.ran, ['git symbolic-ref --short HEAD'], 'the gates never reached the shell');
});

test('assertOnBranch: a detached HEAD before the release pushes nothing', async () => {
  const shell = SCRIPTED(DETACHED, { code: 0, out: 'pushed' });
  const release = async () => {
    await assertOnBranch('swarm/car-366', 'release', shell.exec);
    return shell.exec('git push -u origin swarm/car-366');
  };
  await assert.rejects(release, (e) => /detached/.test(String(e)) && /not a symbolic ref/.test(String(e)), 'git’s own line is carried');
  assert.deepEqual(shell.ran, ['git symbolic-ref --short HEAD'], 'the push never reached the shell');
});

test('assertOnBranch: the exit code is part of the verdict — a named branch on a failed read is no match', async () => {
  await assert.rejects(
    () => assertOnBranch('swarm/car-366', 'reviewer', SCRIPTED({ code: 1, out: 'swarm/car-366\n' }).exec),
    (e) => /HEAD sentinel \(reviewer\)/.test(String(e)) && /exited 1/.test(String(e)),
  );
});

test('assertOnBranch: every phase is guarded under its own name', async () => {
  for (const phase of ['salvage', 'tester', 'reviewer', 'documenter', 'release']) {
    await assert.rejects(
      () => assertOnBranch('swarm/car-366', phase, SCRIPTED(ON('main')).exec),
      new RegExp(`HEAD sentinel \\(${phase}\\)`),
    );
  }
});

test('executor role prompt: rule 9 pins the branch — another task’s commits in the diff are an automatic RETURN', () => {
  const role = readFileSync(new URL('../scripts/swarm/roles/executor.md', import.meta.url), 'utf8');
  const start = role.indexOf('\n9. ');
  assert.ok(start !== -1, 'HARD RULES carry a rule 9');
  const rule = role.slice(start + 1, role.indexOf('\n\n', start));
  assert.match(rule, /work ONLY (?:on|in) the current branch/i, 'the rule opens with the branch');
  for (const sub of ['checkout', 'switch', 'pull', 'cherry-pick', 'merge']) {
    assert.match(rule, new RegExp(`\`git ${sub}\``), `rule 9 must forbid \`git ${sub}\``);
  }
  assert.match(rule, /another task['’]s commits in the diff is an automatic review\s+RETURN/i);
});

// Round 3 of the live cycle: the task branch was cut from v1.271.25, another cycle shipped
// v1.271.26 meanwhile, and the reviewer's two-dot diff (origin/main..HEAD) was the inverse
// of that release — 196k chars, so its 60k budget ran out before this task's own changes.
// The prohibition's object is another TASK's branch, not every branch: a rule that also
// forbids bringing in the trunk deadlocks the cycle (RETURN → RETURN → blocked), while the
// merge is what makes the two-dot diff this task's own changes again.
test('executor role prompt: rule 9 names the trunk — a branch left behind main is merged forward by its explicit name, never pulled', () => {
  const role = readFileSync(new URL('../scripts/swarm/roles/executor.md', import.meta.url), 'utf8');
  const start = role.indexOf('\n9. ');
  assert.ok(start !== -1, 'HARD RULES carry a rule 9');
  const rule = role.slice(start + 1, role.indexOf('\n\n', start));
  assert.match(rule, /`git merge` another\s+task['’]s branch/i, 'what is forbidden to merge is another task’s branch');
  assert.match(rule, /`git fetch origin`/, 'the trunk is fetched explicitly');
  assert.match(rule, /`git rev-list --count HEAD\.\.origin\/main`/, 'the rule says how to tell that main moved on');
  assert.match(rule, /`git merge origin\/main`/, '…and merges the trunk by its explicit name');
  const ban = rule.slice(0, rule.search(/The trunk/i));
  assert.match(ban, /never `git pull`/, 'git pull stays forbidden in the prohibition itself');
});

// ── The reflog rescue's verdict (CAR-366). The rescue cherry-picks the commits that mention
// the issue (`git log --all --grep=<issue>`) and are not on origin/main. Two kinds of commit
// must never be re-applied:
//   - another task's, whose subject names that task as the owner (`… — CAR-287`);
//   - any commit of a task that is already RELEASED: its own PR-squash is on origin/main, so
//     the commits still mentioning it are not lost work but stale copies. For the released
//     CAR-287 the `--all` window holds 20 matches: four stale copies of its own pre-squash
//     commits ABOVE its squash (stale local branches, an un-pruned remote-tracking ref and a
//     backup branch keep them reachable). origin/main holds three — the squash and two
//     unrelated PRs (#676, #677) that mention it in their bodies only. So origin/main is
//     asked on its own, and "its squash" means the task is NAMED by the subject: a `(#NNN)`
//     marker alone is not proof (CAR-269's false Done). ──

test('orchestrator source: the reflog rescue re-applies what salvageDecision allows, and nothing else', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  const judge = src.indexOf('salvageDecision(cands, issue.identifier)');
  assert.ok(judge !== -1, 'the candidates are judged through salvageDecision()');
  const pick = src.indexOf('git cherry-pick ${sha}');
  assert.ok(pick !== -1 && judge < pick, '…before anything is cherry-picked');
  assert.ok(src.includes('const sha = pick.rescue;'), 'the cherry-picked commit is the verdict’s, never a raw grep match');
  assert.ok(
    src.includes('git log origin/main --fixed-strings --grep="${issue.identifier}" --grep="(#" --all-match'),
    'origin/main is asked on its own for the task’s PR merges (the squash sits below the stale copies in the --all window)',
  );
  assert.ok(
    !src.includes("if (anc.out.includes('fresh')) { sha = cand; break; }"),
    'the first fresh grep match must not win by arriving first',
  );
});

// A candidate as the rescue gathers it: newest first, `merged` = already an ancestor of
// origin/main. The subjects below are the real shapes in this repository's history.
const CAND = (sha, subject, merged) => ({ sha, subject, merged });
const MINE = 'fix(swarm): the HEAD sentinel between the phases (parent #7478) — CAR-366';
const CAR_287_TEST = 'test: pin the URL gates by exact line membership, not substring — CAR-287';

test('taskOfSubject: the task a commit subject names as its owner — or null when it names none', () => {
  assert.equal(taskOfSubject(MINE), 'CAR-366', 'the executor convention: the identifier ends the subject');
  assert.equal(taskOfSubject('fix(scan): fold rippling rows (parent #7478) — CAR-293 (#678)'), 'CAR-293', '…under the squash marker too');
  assert.equal(taskOfSubject('CAR-287: гигиена записи и зеркала JD (#668)'), 'CAR-287', 'the orchestrator’s PR title: the identifier opens the subject');
  assert.equal(taskOfSubject('release: v1.271.25 (swarm CAR-293)'), null, 'a mention in the middle is not an owner');
  assert.equal(taskOfSubject('fix(swarm): the CAR-287 diffs are two-dot'), null);
  assert.equal(taskOfSubject('fix(swarm): the review and documenter diffs are two-dot'), null, 'no identifier at all');
  assert.equal(taskOfSubject(''), null);
});

test('salvageDecision: another task’s commit is never re-applied — the newest own one is taken instead', () => {
  const d = salvageDecision([CAND('d6a4494', CAR_287_TEST, false), CAND('35e22d9', MINE, false)], 'CAR-366');
  assert.equal(d.rescue, '35e22d9');
  assert.deepEqual(d.foreign.map((c) => [c.sha, c.owner]), [['d6a4494', 'CAR-287']], 'the skipped commit is reported with its owner');
  assert.equal(d.released, false);
});

test('salvageDecision: another task’s commit alone is never re-applied', () => {
  const d = salvageDecision([CAND('d6a4494', CAR_287_TEST, false)], 'CAR-366');
  assert.equal(d.rescue, '', 'nothing is cherry-picked');
  assert.equal(d.merged, null);
});

test('salvageDecision: nothing of a released task is re-applied — its squash is on origin/main', () => {
  // CAR-287 as `git log` lists it: the stale copies of its own commits arrive ABOVE the squash.
  const d = salvageDecision([
    CAND('d6a4494', CAR_287_TEST, false),
    CAND('68a28d0', 'test(scan): pin the #7591 and #7941 wiring red-first — CAR-287', false),
    CAND('f597aae', 'CAR-287: гигиена записи и зеркала JD (#668)', true),
  ], 'CAR-287');
  assert.equal(d.rescue, '', 'released: the stale copies are not lost work');
  assert.equal(d.released, true);
  assert.deepEqual([d.merged.sha, d.merged.subject], ['f597aae', 'CAR-287: гигиена записи и зеркала JD (#668)'], 'the squash is the evidence');
  assert.deepEqual(d.foreign, []);
});

test('salvageDecision: the squash counts in either title form', () => {
  const d = salvageDecision([
    CAND('ecf8106', 'fix(scan): fold rippling rows (parent #7478) — CAR-293', false),
    CAND('a852c58', 'fix(scan): fold rippling rows (parent #7478) — CAR-293 (#678)', true),
  ], 'CAR-293');
  assert.equal(d.rescue, '');
  assert.equal(d.released, true);
  assert.equal(d.merged.sha, 'a852c58');
});

test('salvageDecision: a merged PR that merely mentions the issue in its body is no release', () => {
  // The real shape of PRs #676/#677, which `--grep=CAR-287` returns from origin/main.
  const d = salvageDecision([
    CAND('a75acc9', 'fix(swarm): the review and documenter diffs are two-dot, not three-dot (#677)', true),
    CAND('35e22d9', MINE, false),
  ], 'CAR-366');
  assert.equal(d.rescue, '35e22d9', 'the own commit is still rescued');
  assert.equal(d.released, false, 'a marker without the task is not its squash');
});

test('salvageDecision: another task’s squash is neither a release nor evidence', () => {
  const d = salvageDecision([
    CAND('a852c58', 'fix(scan): fold rippling multi-location rows, country into location (parent #7478) — CAR-293 (#678)', true),
    CAND('35e22d9', MINE, false),
  ], 'CAR-366');
  assert.equal(d.rescue, '35e22d9');
  assert.equal(d.released, false);
  assert.deepEqual(d.foreign.map((c) => c.owner), ['CAR-293']);
});

test('salvageDecision: with nothing to re-apply, the evidence is the squash — not the newer release commit that shadows it', () => {
  // `release: v1.271.25 (swarm CAR-293)` is newer than CAR-293's squash and names the task,
  // but it is not the task's work (the CAR-269 false-Done guard).
  const released = salvageDecision([
    CAND('c312191', 'release: v1.271.25 (swarm CAR-293)', true),
    CAND('a852c58', 'fix(scan): fold rippling rows (parent #7478) — CAR-293 (#678)', true),
  ], 'CAR-293');
  assert.equal(released.merged.sha, 'a852c58');
  assert.equal(released.released, true);
  const unproven = salvageDecision([CAND('c312191', 'release: v1.271.25 (swarm CAR-293)', true)], 'CAR-293');
  assert.equal(unproven.merged.sha, 'c312191', 'handed to the Done path, which refuses it: no PR marker');
  assert.equal(unproven.released, false);
});

test('salvageDecision: nothing mentioning the issue → nothing', () => {
  assert.deepEqual(salvageDecision([], 'CAR-366'), { rescue: '', merged: null, released: false, foreign: [] });
});

// (d) — the operator's driver is outside this repository; the README is where the train
// documents it. Generic wording only: no machine-specific path ever belongs in this file.
test('the swarm README documents the isolated worktree and the HEAD sentinel, in generic words', () => {
  const readme = readFileSync(new URL('../scripts/swarm/README.md', import.meta.url), 'utf8');
  assert.match(readme, /dedicated git worktree/i);
  assert.match(readme, /never the\s+human['’]s checkout/i);
  assert.match(readme, /origin\/main`?\s+before every cycle/i, 'the worktree is reset before every cycle');
  assert.match(readme, /HEAD sentinel/i);
  assert.match(readme, /between the cycle['’]s checkout line\s+and its push line/i, '…and the driver runs one around the cycle');
  assert.doesNotMatch(readme, /\/Users\/|\/home\/|[A-Za-z]:\\\\/, 'no machine-specific absolute path');
  assert.ok(!readme.includes('No worktree isolation (cycles are sequential)'), 'the stale "No worktree isolation" claim is gone');
});

// ── The progress journal (CAR-354) — the memory that travels between the executor's rounds.
// Round 2/3 and a reviewer RETURN start from a fresh context: with no record of the branch,
// the next round repeated the experiments an earlier round had already rejected (CAR-287,
// attempts 2 and 3). The executor keeps `.swarm/progress.md` in the task branch's checkout and
// the orchestrator pastes it into the round ≥2 prompt next to the RETURN notes. ──

test('executor role prompt: the journal is described — read at the start of the round, rewritten before the finish, never committed', () => {
  const role = readFileSync(new URL('../scripts/swarm/roles/executor.md', import.meta.url), 'utf8');
  const at = role.indexOf('PROGRESS JOURNAL');
  assert.ok(at !== -1, 'the role prompt carries a PROGRESS JOURNAL section');
  const section = role.slice(at);
  assert.match(section, /`\.swarm\/progress\.md`/, 'the section names the journal file');
  assert.match(section, /\{\{IDENTIFIER\}\}/, '…and whose it is: the task identifier is templated per run');
  for (const part of ['State', 'Next step', 'Known problems', 'Rejected approaches']) {
    assert.ok(section.includes(`## ${part}`), `the journal shape names ## ${part}`);
  }
  const start = section.indexOf('START of the round');
  const finish = section.indexOf('BEFORE you finish');
  assert.ok(start !== -1 && finish > start, 'the round opens by reading the journal and closes by rewriting it');
  assert.match(section.slice(start, finish), /\bread\b/i, '…the opening reads it');
  assert.match(section.slice(finish), /\brewrite\b/i, '…the closing rewrites it');
  assert.match(section, /gitignored/, 'the journal is swarm scratch, never part of the change');
  assert.ok(at < role.indexOf('DEV_SUMMARY:'), 'the summary block stays the last thing the prompt asks for');
});

test('.gitignore: the journal directory is swarm scratch — ignored like .task-board/, never part of a change', () => {
  const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
  assert.match(gitignore, /^\.swarm\/$/m);
});

// A journal as roles/executor.md asks the executor to write it.
const JOURNAL = [
  '# Progress journal — CAR-354',
  '',
  '## State',
  '- progressJournal() + roundContext() exported, tests red-first (a1b2c3d).',
  '',
  '## Next step',
  '- wire roundContext() into the develop loop.',
  '',
  '## Known problems',
  '- none',
  '',
  '## Rejected approaches',
  '- a per-task file name: the issue names .swarm/progress.md.',
].join('\n');
const NOTES = '1. tests/swarm-orchestrator.test.mjs: the round-1 case is missing.';

// The file present in the worktree is not necessarily this task's: the worktree outlives a
// cycle and an ignored file survives its reset, so the previous task's journal may still be
// there when the next one starts. Only a journal that names THIS task is passed on.
test('progressJournal: the journal of THIS task, or nothing', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'swarm-journal-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.equal(progressJournal(root, 'CAR-354'), '', 'no journal → nothing');
  mkdirSync(join(root, '.swarm'));
  writeFileSync(join(root, '.swarm', 'progress.md'), `  ${JOURNAL}  \n`);
  assert.equal(progressJournal(root, 'CAR-354'), JOURNAL, 'trimmed, otherwise as written');
  assert.equal(progressJournal(root, 'CAR-287'), '', 'another task’s journal is never passed on');
  assert.equal(progressJournal(root, 'CAR-35'), '', '…and the identifier is matched whole: CAR-35 is not CAR-354');
  assert.equal(progressJournal(root, ''), '', 'no task → nothing');
  writeFileSync(join(root, '.swarm', 'progress.md'), `# Progress journal — CAR-354\n${'x'.repeat(5000)}`);
  assert.equal(progressJournal(root, 'CAR-354').length, 4000, 'bounded: the journal rides in the prompt');
  writeFileSync(join(root, '.swarm', 'progress.md'), '   \n');
  assert.equal(progressJournal(root, 'CAR-354'), '', 'a blank journal is no journal');
});

// The assembly behind `This is development round N.{{REVIEW_NOTES}}` in roles/executor.md.
test('roundContext: round 1 carries only what there is — the journal is a round ≥2 thing', () => {
  assert.equal(roundContext({ round: 1, reviewNotes: '', journal: JOURNAL, prior: '' }), '', 'a clean round 1 appends nothing');
  const prior = 'verified E1–E4 against the parent; added 5 red-on-base tests (491d5634)';
  const out = roundContext({ round: 1, reviewNotes: '', journal: JOURNAL, prior });
  assert.match(out, /^\n\nPRIOR VERIFICATION OF THIS BRANCH — /, 'the verification note still reaches round 1');
  assert.ok(out.includes(prior), '…whole');
  assert.doesNotMatch(out, /PROGRESS JOURNAL/, '…and the journal does not');
});

test('roundContext: a RETURN hands the executor the notes AND the journal, notes first', () => {
  const out = roundContext({ round: 2, reviewNotes: NOTES, journal: JOURNAL });
  assert.match(out, /^\nREVIEWER RETURNED THIS CHANGE WITH NOTES — address every point:\n1\. tests\/swarm-orchestrator\.test\.mjs/);
  const notesAt = out.indexOf(NOTES);
  const journalAt = out.indexOf('PROGRESS JOURNAL');
  assert.ok(notesAt !== -1 && journalAt > notesAt, 'the notes come first, the journal follows');
  assert.ok(out.includes(JOURNAL), 'the journal travels whole');
  assert.match(out, /do not repeat a rejected approach/i, 'the executor is told what the journal is for');
});

test('roundContext: without a journal there is no journal block — on any round', () => {
  assert.equal(roundContext({ round: 3, reviewNotes: NOTES, journal: '' }), `\nREVIEWER RETURNED THIS CHANGE WITH NOTES — address every point:\n${NOTES}`);
  assert.equal(roundContext({ round: 3, reviewNotes: '', journal: '' }), '');
  const withPrior = roundContext({ round: 2, reviewNotes: NOTES, journal: '', prior: 'note' });
  assert.ok(
    withPrior.startsWith(`\nREVIEWER RETURNED THIS CHANGE WITH NOTES — address every point:\n${NOTES}\n\nPRIOR VERIFICATION OF THIS BRANCH — `),
    'the notes, then the verification note — no journal block in between',
  );
  assert.ok(
    withPrior.includes('its commits are on the branch:\nnote\nConfirm it instead of rediscovering it: '),
    '…and the note travels whole, inside the prior-verification block as it was',
  );
});

test('orchestrator source: the develop loop reads the journal of the task and builds the executor’s round context through roundContext()', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  const checkout = src.indexOf('await sh(developCheckout(branch, salvage))');
  const read = src.indexOf('progressJournal(tree, issue.identifier)');
  const build = src.indexOf('REVIEW_NOTES: roundContext(');
  assert.ok(read !== -1, 'the journal is read from the task branch’s checkout');
  assert.ok(checkout < read, '…after the checkout that put the branch in the working tree');
  assert.ok(read < build, '…and before the executor’s prompt is built');
  assert.ok(
    src.includes('REVIEW_NOTES: roundContext({ round: round + 1, reviewNotes, journal, prior })'),
    'the round number, the RETURN notes, the journal and the verification note go through the one assembly',
  );
  assert.ok(!src.includes("REVIEW_NOTES: (reviewNotes ?"), 'the inline assembly must not return');
});

// ── Worktree hygiene (CAR-364) — the janitor at the tail of a successful cycle. The
// parallel pre-development (the operator's develop queue, outside this repository) checks
// every task out in its own worktree on `dev/<task>`, and nothing removed that worktree or
// that branch once the task was Done: on 2026-12-04 nine worktrees of 140–370 MB filled the
// disk to 100%, five agents died on ENOSPC and the train stopped at a release tail. After
// Linear Done the orchestrator removes what is left of THIS task — its worktree, the stale
// registrations of every worktree, its local branch — each only when it exists, so a second
// run finds nothing and still ends well. The git calls are intercepted by a scripted shell
// (SCRIPTED, above); the wiring is pinned on the source, like the sentinel. ──

const HUMAN = '/sandbox/human/web-ui';
const TRAIN = '/sandbox/scratch/train/parent/web-ui';
const WT_DEV = '/sandbox/scratch/develop/wt/car-366';
// `git worktree list --porcelain` as git 2.36 prints it: the main worktree first, then the
// linked ones, a blank line after each record, no `branch` line on a detached worktree.
const listing = (mainBranch, ...linked) => [
  `worktree ${HUMAN}`, `HEAD ${'a'.repeat(40)}`, `branch refs/heads/${mainBranch}`, '',
  ...linked.flatMap(([path, branch, extra]) => [
    `worktree ${path}`, `HEAD ${'b'.repeat(40)}`, ...(branch ? [`branch refs/heads/${branch}`] : []), ...(extra ? [extra] : []), '',
  ]),
].join('\n');

test('taskWorktreePaths: the task’s develop worktree is the linked one on its dev branch — never the main checkout', () => {
  const full = listing('swarm/car-287', [WT_DEV, 'dev/car-366'], [TRAIN, 'swarm/car-364']);
  assert.deepEqual(taskWorktreePaths(full, 'CAR-366'), [WT_DEV]);
  // By the branch alone: a worktree on it that does not follow the queue's directories.
  assert.deepEqual(taskWorktreePaths(listing('main', ['/sandbox/elsewhere/car-366', 'dev/car-366']), 'CAR-366'), ['/sandbox/elsewhere/car-366']);
  assert.deepEqual(taskWorktreePaths(full, 'CAR-36'), [], 'the identifier is matched whole: CAR-36 is not CAR-366');
  assert.deepEqual(taskWorktreePaths(full, 'CAR-364'), [], 'the train’s own worktree is nobody’s develop worktree');
  // The human's checkout sitting on the dev branch is not a target: `git worktree remove`
  // would be aimed at the main working tree.
  assert.deepEqual(taskWorktreePaths(listing('dev/car-366', [TRAIN, 'swarm/car-364']), 'CAR-366'), []);
});

test('taskWorktreePaths: a stale registration, a worktree that wandered off its branch, another task’s — each answered by what it is', () => {
  const stale = listing('main', [WT_DEV, 'dev/car-366', 'prunable: gitdir file points to non-existent location'], [TRAIN, 'swarm/car-364']);
  assert.deepEqual(taskWorktreePaths(stale, 'CAR-366'), [WT_DEV], 'a registration whose directory is gone is still named: remove, then prune');
  // An agent that left the branch (detached, or on a branch of its own making) still leaves
  // the queue's directory behind: the directory names the task as well as the branch does.
  assert.deepEqual(taskWorktreePaths(listing('main', [WT_DEV, ''], [TRAIN, 'swarm/car-364']), 'CAR-366'), [WT_DEV]);
  assert.deepEqual(taskWorktreePaths(listing('main', [WT_DEV, 'fix/of-its-own'], [TRAIN, 'swarm/car-364']), 'CAR-366'), [WT_DEV]);
  // Both signals on one worktree name it once.
  assert.deepEqual(taskWorktreePaths(listing('main', [WT_DEV, 'dev/car-366']), 'CAR-366'), [WT_DEV]);
  // Another task's develop worktree is never taken — by branch or by directory.
  const foreign = listing('main', ['/sandbox/scratch/develop/wt/car-36', 'dev/car-36'], [TRAIN, 'swarm/car-364']);
  assert.deepEqual(taskWorktreePaths(foreign, 'CAR-366'), []);
  assert.deepEqual(taskWorktreePaths(foreign, 'CAR-3'), []);
});

test('taskWorktreePaths: nothing listed, nothing matched', () => {
  assert.deepEqual(taskWorktreePaths('', 'CAR-366'), []);
  assert.deepEqual(taskWorktreePaths(undefined, 'CAR-366'), []);
  assert.deepEqual(taskWorktreePaths(listing('main'), 'CAR-366'), []);
  const dev = listing('main', [WT_DEV, 'dev/car-366']);
  assert.deepEqual(taskWorktreePaths(dev, ''), []);
  assert.deepEqual(taskWorktreePaths(dev, 'car-366'), [], 'identifiers follow the clerk’s grammar: upper case');
  assert.deepEqual(taskWorktreePaths(dev, 'CAR-366; rm -rf /'), []);
});

const OK = { code: 0, out: '', err: '' };
const LIST = 'git worktree list --porcelain';
const PRUNE = 'git worktree prune';
const SHOW_REF = 'git show-ref --verify --quiet refs/heads/dev/car-366';
const DELETE = 'git branch -D dev/car-366';
const WITH_DEV = listing('swarm/car-287', [WT_DEV, 'dev/car-366'], [TRAIN, 'swarm/car-364']);
const WITHOUT_DEV = listing('swarm/car-287', [TRAIN, 'swarm/car-364']);
// What `git show-ref --verify --quiet` answers for a missing branch: no output, exit 1.
const MISSING = { code: 1, out: '', err: '' };

test('cleanupWorktrees: a worktree left behind is removed, the registrations pruned, the local branch deleted — in that order', async () => {
  const shell = SCRIPTED({ code: 0, out: WITH_DEV, err: '' }, OK, OK, OK, OK);
  const summary = await cleanupWorktrees('CAR-366', shell.exec);
  assert.deepEqual(shell.ran, [LIST, `git worktree remove --force '${WT_DEV}'`, PRUNE, SHOW_REF, DELETE]);
  assert.equal(summary, `worktree ${WT_DEV} removed · pruned · dev/car-366 deleted`);
});

test('cleanupWorktrees: a second run finds no worktree and no branch — both steps are skipped and nothing fails', async () => {
  const shell = SCRIPTED({ code: 0, out: WITHOUT_DEV, err: '' }, OK, MISSING);
  const summary = await cleanupWorktrees('CAR-366', shell.exec);
  assert.deepEqual(shell.ran, [LIST, PRUNE, SHOW_REF], 'no removal, no deletion — the prune still runs');
  assert.equal(summary, 'no worktree · pruned · no dev/car-366 branch');
});

test('cleanupWorktrees: a refusal is reported and the run goes on — never thrown on an issue that is already Done', async () => {
  const refused = { code: 1, out: '', err: `fatal: '${WT_DEV}' contains submodules` };
  const checkedOut = { code: 1, out: '', err: `error: Cannot delete branch 'dev/car-366' checked out at '${HUMAN}'` };
  const shell = SCRIPTED({ code: 0, out: WITH_DEV, err: '' }, refused, OK, OK, checkedOut);
  const summary = await cleanupWorktrees('CAR-366', shell.exec);
  assert.deepEqual(shell.ran, [LIST, `git worktree remove --force '${WT_DEV}'`, PRUNE, SHOW_REF, DELETE], 'a refused removal stops neither the prune nor the branch');
  assert.equal(
    summary,
    `worktree ${WT_DEV} NOT removed (fatal: '${WT_DEV}' contains submodules) · pruned · dev/car-366 NOT deleted (error: Cannot delete branch 'dev/car-366' checked out at '${HUMAN}')`,
    'git’s own words travel into the summary',
  );
  // A shell that itself throws (the real one never does) is caught the same way.
  const broken = async () => { throw new Error('spawn bash ENOENT'); };
  assert.match(await cleanupWorktrees('CAR-366', broken), /ENOENT/);
});

test('cleanupWorktrees: an identifier outside the clerk’s grammar reaches no shell', async () => {
  for (const bad of ['', 'CAR-', 'car-366', 'CAR-366; rm -rf /', 'CAR-36 6', undefined]) {
    const shell = SCRIPTED();
    assert.equal(await cleanupWorktrees(bad, shell.exec), null, JSON.stringify(bad));
    assert.deepEqual(shell.ran, [], JSON.stringify(bad));
  }
});

test('cleanupWorktrees: the worktree path reaches the shell as ONE argument — a space and a quote included', async () => {
  const odd = "/sandbox/scratch/develop/wt/od d'sk/car-366";
  const shell = SCRIPTED({ code: 0, out: listing('main', [odd, 'dev/car-366']), err: '' }, OK, OK, MISSING);
  await cleanupWorktrees('CAR-366', shell.exec);
  assert.equal(shell.ran[1], `git worktree remove --force '/sandbox/scratch/develop/wt/od d'\\''sk/car-366'`);
  // …and the real shell reads that argument back as the same path.
  const quoted = shell.ran[1].slice('git worktree remove --force '.length);
  const back = spawnSync('bash', ['-c', `printf '%s' ${quoted}`], { encoding: 'utf8' });
  assert.equal(back.stdout, odd);
});

test('orchestrator source: the janitor runs after Linear Done — on both exits that close an issue as Done — and nowhere else', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  const at = (needle) => {
    const i = src.indexOf(needle);
    assert.ok(i !== -1, `the orchestrator must still contain: ${needle}`);
    return i;
  };
  const calls = [...src.matchAll(/await cleanupWorktrees\(issue\.identifier\)/g)].map((m) => m.index);
  assert.equal(calls.length, 2, 'exactly two call sites');
  // Source order: the develop loop's already-merged exit comes before the release tail.
  const [alreadyMerged, shipped] = calls;
  assert.ok(at('if (mergedDone) {') < alreadyMerged, 'the already-merged exit runs it');
  assert.ok(alreadyMerged < at("log('finished: work already merged"), '…after the Done of that exit, before it is logged');
  assert.ok(at('await doneIssue(issue, evidence)') < shipped, 'the release tail runs it after Linear Done');
  assert.ok(shipped < at('=== DONE:'), '…and before the cycle is logged as DONE');
});

// ── The tree sentinel (CAR-370 — the CAR-294 cycle, round 2, 2026-12-05 00:22:55Z). The
// executor ended its round `blocked` with six modified files uncommitted. The orchestrator
// counts commits (`rev-list origin/main..HEAD`), so it went "using done", and the tester ran
// the gates on the WORKING TREE — the leftovers included — while the reviewer's
// `git diff origin/main HEAD` and the push saw the commits alone: one tree was tested,
// another was reviewed and shipped. The HEAD sentinel did not see it: the checkout was on
// the task branch throughout.
//
// Invariant: the gates, the review and the push see ONE tree — the commits on the branch.
// Two sentinels hold it, siblings of the HEAD sentinel:
//   - commitLeftovers, once per executor round, before anything reads HEAD. A round that
//     DECLARES its tree the task's work (it committed something, or reported `done` —
//     declaresWork) has every leftover committed under a deterministic message. The commit
//     is the chosen remedy; the other candidate, a return round, spends the dearest phase
//     of a cycle on asking the same model again, and has no round to return to on the last
//     one. A round that declares nothing leaves its edits where they are: the cycle stops
//     for a human as before, and nothing of them is tested, reviewed or pushed.
//   - assertCleanTree, before the tester, reviewer, documenter and release phases: the
//     working tree must BE HEAD's, or the cycle aborts. Nothing legitimate dirties the tree
//     there, so a commit would only ship edits the gates never ran on.
// The git calls are intercepted by a scripted shell (SCRIPTED, above); the facts the
// commands rest on are re-proven against a real git in a temporary repository; the wiring
// is pinned on the source, like the HEAD sentinel. ──

test('parsePorcelain: one entry per line — the two status columns and the path; a rename keeps both names', () => {
  assert.deepEqual(parsePorcelain(''), []);
  assert.deepEqual(parsePorcelain(undefined), []);
  assert.deepEqual(parsePorcelain(' M a.mjs\n\n?? b/c.mjs\nD  d.mjs\n'), [
    { code: ' M', path: 'a.mjs' },
    { code: '??', path: 'b/c.mjs' },
    { code: 'D ', path: 'd.mjs' },
  ], 'a blank line is no entry; a directory inside a path is kept');
  assert.deepEqual(parsePorcelain('R  old.js -> new.js\n?? "we \\"ird.txt"\nUU conflicted.mjs\n'), [
    { code: 'R ', path: 'old.js -> new.js' },
    { code: '??', path: '"we \\"ird.txt"' },
    { code: 'UU', path: 'conflicted.mjs' },
  ], 'the shapes git prints: a rename, a quoted path, an unmerged path');
});

test('declaresWork: the rounds whose working tree IS the task’s work — they committed something, or they reported done', () => {
  assert.equal(declaresWork(0, 'done'), true, 'everything still uncommitted, but reported done: the round says the tree is the work');
  assert.equal(declaresWork(2, 'blocked'), true, 'the incident: an earlier round committed, this one ended blocked with edits left behind');
  assert.equal(declaresWork(3, 'already-implemented'), true, 'the branch already carries the work — the tree is the truth');
  assert.equal(declaresWork(0, 'blocked'), false, 'blocked with nothing committed: the cycle stops for a human, the edits stay visible');
  assert.equal(declaresWork(0, 'already-implemented'), false, 'rule 6: that round makes no change, so it has none to commit');
  assert.equal(declaresWork(0, 'not-reproducible'), false);
});

// The one read of the tree. The untracked-files mode is git's default, pinned on the
// command: under `status.showUntrackedFiles=no` the plain command hides a new file.
const STATUS = 'git status --porcelain --untracked-files=normal';
const TREE_CLEAN = { code: 0, out: '', err: '' };
// The incident's shape, as `git status --porcelain` prints it: six modified tracked files.
const SIX_PATHS = ['a.mjs', 'b.mjs', 'c.mjs', 'd.mjs', 'e.mjs', 'f.mjs'];
const TREE_DIRTY = { code: 0, out: `${SIX_PATHS.map((p) => ` M ${p}`).join('\n')}\n`, err: '' };
const TREE_UNMERGED = { code: 0, out: 'UU conflicted.mjs\n', err: '' };
// What `git status --porcelain` answers outside a repository: no output, exit 128.
const READ_FAILED = { code: 128, out: '', err: 'fatal: not a git repository (or any of the parent directories): .git\n' };
// The deterministic message: a conventional subject that ENDS with the task identifier —
// the executor's own convention — so the reflog rescue (taskOfSubject) reads the commit as
// this task's work and never re-applies it onto another branch.
const LEFTOVER_SUBJECT = "chore(swarm): commit the executor's uncommitted edits — CAR-370";
const COMMIT_PREFIX = 'git add -A && git commit -m ';
const COMMITTED = {
  code: 0, err: '',
  out: `[swarm/car-370 abc1234] ${LEFTOVER_SUBJECT}\n 6 files changed, 310 insertions(+), 26 deletions(-)\n`,
};
// A pre-commit hook that refuses (the deterministic floor: a secret in the staged diff).
const COMMIT_REFUSED = { code: 1, out: '', err: 'pre-commit: a secret is staged\n' };

test('commitLeftovers: a clean tree is already what HEAD holds — one read, nothing committed', async () => {
  const shell = SCRIPTED(TREE_CLEAN);
  assert.equal(await commitLeftovers('CAR-370', { exec: shell.exec }), null);
  assert.deepEqual(shell.ran, [STATUS], 'nothing is added, nothing is committed');
});

test('commitLeftovers: the incident — edits left uncommitted are committed under the deterministic message, and the tree is read again', async () => {
  const shell = SCRIPTED(TREE_DIRTY, COMMITTED, TREE_CLEAN);
  const left = await commitLeftovers('CAR-370', { exec: shell.exec });
  assert.equal(shell.ran.length, 3, 'status, commit, status');
  assert.equal(shell.ran[0], STATUS);
  assert.equal(shell.ran[2], STATUS, 'the tree is read again before the sentinel passes it on');
  const commit = shell.ran[1];
  assert.ok(
    commit.startsWith(`${COMMIT_PREFIX}${JSON.stringify(LEFTOVER_SUBJECT)} -m "`),
    `add everything, then ONE commit under the deterministic subject: ${commit}`,
  );
  assert.ok(LEFTOVER_SUBJECT.length <= 72, `a conventional subject stays within 72 characters (${LEFTOVER_SUBJECT.length})`);
  assert.equal(taskOfSubject(LEFTOVER_SUBJECT), 'CAR-370', 'the subject names the task as the commit’s owner');
  assert.doesNotMatch(commit, /--no-verify|--no-gpg-sign/, 'the pre-commit hook is never bypassed');
  // …and the real shell reads that argument back as the same subject, the apostrophe included.
  const quoted = commit.slice(COMMIT_PREFIX.length).split(' -m ')[0];
  assert.equal(spawnSync('bash', ['-c', `printf '%s' ${quoted}`], { encoding: 'utf8' }).stdout, LEFTOVER_SUBJECT);
  assert.deepEqual(left, { count: 6, paths: SIX_PATHS });
});

test('commitLeftovers: a round that declares no work — blocked, nothing committed — leaves its edits in the tree', async () => {
  const shell = SCRIPTED(TREE_DIRTY, COMMITTED);
  assert.equal(await commitLeftovers('CAR-370', { declared: false, exec: shell.exec }), null);
  assert.deepEqual(
    shell.ran, [STATUS],
    'the tree is looked at and nothing is committed: the cycle stops for a human, the edits stay visible in the working tree',
  );
});

test('commitLeftovers: an unfinished merge is refused BEFORE `git add` — a commit would bake the conflict markers in', async () => {
  const shell = SCRIPTED(TREE_UNMERGED, COMMITTED);
  await assert.rejects(() => commitLeftovers('CAR-370', { exec: shell.exec }), (e) => {
    assert.match(String(e), /tree sentinel \(executor\)/);
    assert.match(String(e), /unfinished merge/i);
    assert.match(String(e), /UU conflicted\.mjs/, 'the unmerged path is named');
    assert.match(String(e), /aborted before the gates ran/);
    return true;
  });
  assert.deepEqual(shell.ran, [STATUS], 'git add never ran: the markers are not staged, let alone committed');
});

test('commitLeftovers: a commit git or the pre-commit hook refuses is the failure — the sentinel never goes around it', async () => {
  const shell = SCRIPTED(TREE_DIRTY, COMMIT_REFUSED);
  await assert.rejects(() => commitLeftovers('CAR-370', { exec: shell.exec }), (e) => {
    assert.match(String(e), /tree sentinel \(executor\)/);
    assert.match(String(e), /6 uncommitted change\(s\)/);
    assert.match(String(e), /git exited 1/);
    assert.match(String(e), /a secret is staged/, 'git’s own words travel into the failure');
    assert.match(String(e), /aborted before the gates ran/);
    return true;
  });
  assert.equal(shell.ran.length, 2, 'status, the commit — and no second read: a refused commit is already the verdict');
  assert.equal(shell.ran[0], STATUS);
  assert.ok(shell.ran[1].startsWith(`${COMMIT_PREFIX}${JSON.stringify(LEFTOVER_SUBJECT)} -m "`), 'the commit was attempted under the deterministic subject');
});

test('commitLeftovers: a tree still dirty after the commit is not passed on', async () => {
  const shell = SCRIPTED(TREE_DIRTY, COMMITTED, { code: 0, out: '?? late-comer.txt\n', err: '' });
  await assert.rejects(
    () => commitLeftovers('CAR-370', { exec: shell.exec }),
    (e) => /still differ from HEAD/.test(String(e)) && /\?\? late-comer\.txt/.test(String(e)) && /aborted before the gates ran/.test(String(e)),
  );
  assert.equal(shell.ran.length, 3, 'the second read is what caught it');
});

test('commitLeftovers: the exit code is part of the verdict — a failed read is never a clean tree', async () => {
  const shell = SCRIPTED(READ_FAILED, COMMITTED);
  await assert.rejects(
    () => commitLeftovers('CAR-370', { exec: shell.exec }),
    (e) => /tree sentinel \(executor\).*could not be read/.test(String(e)) && /exited 128/.test(String(e)) && /not a git repository/.test(String(e)),
  );
  assert.deepEqual(shell.ran, [STATUS], 'a tree that could not be read is not committed to either');
});

test('commitLeftovers: an identifier outside the clerk’s grammar reaches no shell — it would ride in the commit message', async () => {
  for (const bad of ['', 'CAR-', 'car-370', 'CAR-370"; echo pwned', undefined]) {
    const shell = SCRIPTED(TREE_DIRTY, COMMITTED);
    await assert.rejects(() => commitLeftovers(bad, { exec: shell.exec }), /not a task identifier/, JSON.stringify(bad));
    assert.deepEqual(shell.ran, [], JSON.stringify(bad));
  }
});

test('assertCleanTree: a clean tree passes — the phase runs', async () => {
  const shell = SCRIPTED(TREE_CLEAN, { code: 0, out: 'pushed' });
  const release = async () => {
    await assertCleanTree('release', shell.exec);
    return shell.exec('git push -u origin swarm/car-370');
  };
  assert.equal((await release()).out, 'pushed');
  assert.deepEqual(shell.ran, [STATUS, 'git push -u origin swarm/car-370'], 'the sentinel is the phase’s first command');
});

test('assertCleanTree: a dirty tree aborts before the phase runs — the push never reaches the shell', async () => {
  const shell = SCRIPTED(TREE_DIRTY, { code: 0, out: 'pushed' });
  const release = async () => {
    await assertCleanTree('release', shell.exec);
    return shell.exec('git push -u origin swarm/car-370');
  };
  await assert.rejects(release, (e) => {
    assert.match(String(e), /tree sentinel \(release\)/, 'the error names the phase');
    assert.match(String(e), /6 path\(s\) differ/, '…the number of paths that differ');
    assert.match(String(e), /M f\.mjs/, '…the paths, with their status');
    assert.match(String(e), /aborted before the release phase ran/);
    return true;
  });
  assert.deepEqual(shell.ran, [STATUS], 'the push never reached the shell');
});

test('assertCleanTree: the exit code is part of the verdict — a failed read is never a clean tree', async () => {
  const shell = SCRIPTED(READ_FAILED);
  await assert.rejects(
    () => assertCleanTree('documenter', shell.exec),
    (e) => /tree sentinel \(documenter\).*could not be read/.test(String(e)) && /exited 128/.test(String(e)) && /not a git repository/.test(String(e)),
  );
  assert.deepEqual(shell.ran, [STATUS]);
});

test('assertCleanTree: every phase is guarded under its own name, and a long list of paths stays bounded', async () => {
  for (const phase of ['tester', 'reviewer', 'documenter', 'release']) {
    // assert.rejects matches a RegExp against String(error) — "Error: " included — so the
    // message is pinned from its first word to its last, not from the string's start.
    await assert.rejects(
      () => assertCleanTree(phase, SCRIPTED(TREE_DIRTY).exec),
      new RegExp(`tree sentinel \\(${phase}\\): .*aborted before the ${phase} phase ran$`),
    );
  }
  const many = { code: 0, out: `${Array.from({ length: 60 }, (_, i) => ` M src/file-${i}.mjs`).join('\n')}\n`, err: '' };
  const msg = await assertCleanTree('reviewer', SCRIPTED(many).exec).then(() => '', (e) => String(e));
  assert.match(msg, /60 path\(s\) differ/, 'the count is the truth');
  assert.match(msg, /M src\/file-0\.mjs/, '…the first paths are named');
  assert.doesNotMatch(msg, /file-59/, '…not all sixty');
  assert.ok(msg.length < 600, `bounded: ${msg.length} characters`);
});

// The facts the commands rest on, on a real git in a temporary repository — CI-isolated: a
// temp dir, a local identity and hooks path, no network, no dependency on the developer's
// global git config.
const GIT_IDENTITY = {
  GIT_AUTHOR_NAME: 'swarm-test', GIT_AUTHOR_EMAIL: 'swarm@test',
  GIT_COMMITTER_NAME: 'swarm-test', GIT_COMMITTER_EMAIL: 'swarm@test',
};
const gitEnv = { ...process.env, ...GIT_IDENTITY };
const tempRepo = (t) => {
  const root = mkdtempSync(join(tmpdir(), 'swarm-tree-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', env: gitEnv });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
  };
  git('init', '-q', '-b', 'trunk');
  // Under .git/, never in the working tree: a hooks directory of its own would otherwise
  // show up in the very status these tests read.
  const hooks = join(root, '.git', 'swarm-hooks');
  mkdirSync(hooks);
  for (const [key, value] of [['user.name', 'swarm-test'], ['user.email', 'swarm@test'], ['commit.gpgsign', 'false'], ['core.hooksPath', hooks]]) {
    git('config', key, value);
  }
  return { root, hooks, git };
};
// The orchestrator's shell runner, for real: the command through bash in the repository.
const shellIn = (cwd) => async (cmd) => {
  const r = spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', env: gitEnv });
  return { code: r.status, out: r.stdout || '', err: r.stderr || '', all: (r.stdout || '') + (r.stderr || '') };
};
const recording = (exec) => {
  const ran = [];
  return { ran, exec: async (cmd) => { ran.push(cmd); return exec(cmd); } };
};
// The incident's branch: a base commit, then the round-1 work — both committed. Round 2 is
// what the tests make of it.
const repoWithWork = (t) => {
  const repo = tempRepo(t);
  const { root, git } = repo;
  writeFileSync(join(root, 'a.txt'), 'base\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  writeFileSync(join(root, 'b.txt'), 'round 1\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'fix(x): the round-1 work — CAR-370');
  return { ...repo, round1: git('rev-parse', 'HEAD') };
};

test('commitLeftovers, real git — the incident: a round leaves edits behind; they are committed, and the review’s diff now carries them', async (t) => {
  const { root, git, round1 } = repoWithWork(t);
  assert.equal(await commitLeftovers('CAR-370', { exec: shellIn(root) }), null, 'a clean tree: nothing to do');
  assert.equal(git('rev-parse', 'HEAD'), round1, '…and HEAD did not move');

  // Round 2 ends `blocked` with two edits uncommitted: one in a tracked file, one a new file.
  writeFileSync(join(root, 'a.txt'), 'base\nleftover edit\n');
  writeFileSync(join(root, 'c.txt'), 'leftover file\n');
  // The defect, as the reviewer and the push see it: the commits alone do not carry the edits.
  assert.equal(git('diff', round1, 'HEAD').includes('leftover'), false);
  assert.equal(git('status', '--porcelain').split('\n').length, 2, '…while the working tree holds them — the tree the gates would run on');

  const left = await commitLeftovers('CAR-370', { exec: shellIn(root) });

  assert.deepEqual(left, { count: 2, paths: ['a.txt', 'c.txt'] });
  assert.equal(git('status', '--porcelain'), '', 'the working tree is HEAD’s: the gates run on exactly what will be pushed');
  assert.equal(git('log', '-1', '--format=%s'), LEFTOVER_SUBJECT, 'the deterministic subject');
  assert.equal(git('rev-list', '--count', `${round1}..HEAD`), '1', 'one commit, nothing else moved');
  assert.ok(git('show', '--name-only', '--format=', 'HEAD').includes('c.txt'), 'a new file is part of the change');
  assert.ok(git('diff', round1, 'HEAD').includes('leftover'), 'the review’s diff carries the edits');
  assert.equal(readFileSync(join(root, 'a.txt'), 'utf8'), `${git('show', 'HEAD:a.txt')}\n`, 'tested == shipped: the file on disk is the committed blob');
  await assertCleanTree('reviewer', shellIn(root));
});

test('commitLeftovers, real git — a pre-commit hook that refuses is the failure: nothing is committed, nothing is bypassed, nothing is lost', async (t) => {
  const { root, hooks, git } = repoWithWork(t);
  writeFileSync(join(hooks, 'pre-commit'), '#!/bin/sh\necho "pre-commit: a secret is staged"\nexit 1\n', { mode: 0o755 });
  writeFileSync(join(root, 'a.txt'), 'base\nleftover edit\n');
  await assert.rejects(
    () => commitLeftovers('CAR-370', { exec: shellIn(root) }),
    (e) => /could not be committed/.test(String(e)) && /git exited 1/.test(String(e)) && /a secret is staged/.test(String(e)),
  );
  assert.equal(git('log', '-1', '--format=%s'), 'fix(x): the round-1 work — CAR-370', 'HEAD did not move');
  assert.equal(git('status', '--porcelain'), 'M  a.txt', 'the edit is still there — staged, kept for whoever looks next');
});

test('commitLeftovers, real git — an unfinished merge is refused before `git add`: conflict markers never reach a commit', async (t) => {
  const { root, git } = tempRepo(t);
  writeFileSync(join(root, 'a.txt'), 'base\n');
  git('add', '-A'); git('commit', '-q', '-m', 'base');
  git('branch', 'side');
  git('checkout', '-q', 'side');
  writeFileSync(join(root, 'a.txt'), 'side\n');
  git('commit', '-q', '-am', 'side');
  git('checkout', '-q', 'trunk');
  writeFileSync(join(root, 'a.txt'), 'trunk\n');
  git('commit', '-q', '-am', 'trunk');
  // Rule 9 tells the executor to merge origin/main when main moved on. A conflict it did
  // not finish is left in the tree — and the HEAD sentinel passes it: the branch is right.
  const merge = spawnSync('git', ['merge', 'side'], { cwd: root, encoding: 'utf8', env: gitEnv });
  assert.equal(merge.status, 1, 'the merge conflicts and stays in progress');
  assert.equal(git('status', '--porcelain'), 'UU a.txt', 'the real shape of an unmerged path');
  assert.equal(git('symbolic-ref', '--short', 'HEAD'), 'trunk');

  const shell = recording(shellIn(root));
  await assert.rejects(
    () => commitLeftovers('CAR-370', { exec: shell.exec }),
    (e) => /unfinished merge/i.test(String(e)) && /UU a\.txt/.test(String(e)),
  );
  assert.ok(!shell.ran.some((c) => c.startsWith('git add')), 'git add never ran');
  assert.equal(git('status', '--porcelain'), 'UU a.txt', 'the merge is left exactly as the executor left it');
  assert.equal(git('log', '-1', '--format=%s'), 'trunk', 'no merge commit was made');
  assert.equal(git('show', 'HEAD:a.txt'), 'trunk', '…so no markers are on HEAD');
});

test('commitLeftovers, real git — a config that hides untracked files cannot hide the executor’s new file', async (t) => {
  const { root, git } = repoWithWork(t);
  git('config', 'status.showUntrackedFiles', 'no');
  writeFileSync(join(root, 'new.test.mjs'), 'a file the executor created and never committed\n');
  assert.equal(git('status', '--porcelain'), '', 'reproduced: the plain command is blind here — the tree reads clean');
  const left = await commitLeftovers('CAR-370', { exec: shellIn(root) });
  assert.deepEqual(left, { count: 1, paths: ['new.test.mjs'] });
  assert.ok(git('show', '--name-only', '--format=', 'HEAD').includes('new.test.mjs'), 'the new file is on the branch — it will be reviewed and shipped');
});

test('assertCleanTree, real git — a stray file that appears after the gates stops the release', async (t) => {
  const { root, git } = tempRepo(t);
  writeFileSync(join(root, 'a.txt'), 'base\n');
  git('add', '-A'); git('commit', '-q', '-m', 'base');
  await assertCleanTree('tester', shellIn(root));
  // Whatever dirties the tree between the gates and the push — a tool, a test, a stray file.
  writeFileSync(join(root, 'stray.txt'), 'appears after the gates\n');
  await assert.rejects(
    () => assertCleanTree('release', shellIn(root)),
    (e) => /tree sentinel \(release\)/.test(String(e)) && /\?\? stray\.txt/.test(String(e)),
  );
});

test('orchestrator source: the tree sentinel stands after every executor round and before every phase that trusts the tree', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  const at = (needle) => {
    const i = src.indexOf(needle);
    assert.ok(i !== -1, `the orchestrator must still contain: ${needle}`);
    return i;
  };
  const commit = at('await commitLeftovers(issue.identifier, { declared: declaresWork(');
  assert.ok(at("worker('executor'") < commit, 'the sentinel runs once the executor’s round is over');
  assert.ok(at("assertOnBranch(branch, 'salvage')") < commit, '…and after the HEAD sentinel: nothing is committed onto a foreign branch');
  assert.ok(at('const ahead = await countAhead();') < commit, 'what declares the tree — the branch’s own commit count — is read before it');
  assert.ok(commit < at('git cherry-pick ${sha}'), '…before the rescue writes onto the tree');
  assert.ok(commit < at("sh('npm run test:ci'"), '…before the gates');
  // The count that decides "done" is read again when the leftovers have joined the branch.
  const recount = at('const commits = leftovers ? await countAhead() : ahead;');
  assert.ok(commit < recount && recount < at('devStatus = commits > 0'), 'the commits a round is judged by are counted after the leftovers joined them');
  assert.ok(src.includes('declaresWork(ahead, dev1.status)'), 'what declares the tree is the branch’s own commit count and the executor’s status');
  assert.ok(src.includes("devSummary = (leftovers ? `(the orchestrator committed ${leftovers.count} uncommitted change(s) the executor left) ` : '') + dev1.summary;"), 'the summary the documenter reads names the commit the round did not make itself');
  assert.equal([...src.matchAll(/await commitLeftovers\(/g)].length, 1, 'exactly one commit site — the round’s, nowhere else');
  // phase → the phase's first command, which must not run on a tree that is not HEAD's.
  for (const [phase, first] of [
    ['tester', "sh('npm run test:ci'"],
    ['reviewer', 'git diff origin/main HEAD'],
    ['documenter', 'git diff --stat origin/main HEAD'],
    ['release', 'git push -u origin ${branch}'],
  ]) {
    const guard = at(`assertCleanTree('${phase}')`);
    assert.ok(at(`assertOnBranch(branch, '${phase}')`) < guard, `the ${phase} tree sentinel runs after its HEAD sentinel`);
    assert.ok(guard < at(first), `the ${phase} tree sentinel runs before ${first}`);
  }
  assert.equal([...src.matchAll(/await assertCleanTree\('/g)].length, 4, 'tester, reviewer, documenter, release — and no commit at any of these doors');
  const release = at("assertCleanTree('release')");
  assert.ok(release < at('gh pr create --head'), 'the tree sentinel precedes the PR');
  assert.ok(release < at('git tag v${ver} && git push origin v${ver}'), '…and the tag');
});

test('executor role prompt: rule 10 — uncommitted edits reach neither the review nor the release; "done" is printed on an empty `git status --porcelain`', () => {
  const role = readFileSync(new URL('../scripts/swarm/roles/executor.md', import.meta.url), 'utf8');
  const start = role.indexOf('\n10. ');
  assert.ok(start !== -1, 'HARD RULES carry a rule 10');
  const rule = role.slice(start + 1, role.indexOf('\n\n', start));
  assert.match(rule, /Uncommitted edits reach neither the review nor the release/, 'the rule, in the issue’s words');
  assert.match(rule, /`git status --porcelain`/, '…and the check that proves it');
  assert.match(rule, /empty/i, 'an empty output is part of "done"');
  assert.match(rule, /rule 5/, 'the edits are still the executor’s to commit — the sentinel is a net, not a licence');
  assert.ok(start < role.indexOf('PROGRESS JOURNAL'), 'a HARD RULE, not a footnote after the journal');
});

test('the swarm README documents the tree sentinel — the invariant, both sentinels and the choice of a commit over a return round, in generic words', () => {
  const readme = readFileSync(new URL('../scripts/swarm/README.md', import.meta.url), 'utf8');
  assert.match(readme, /tree sentinel/i);
  assert.match(readme, /one tree/i, 'the invariant, stated');
  assert.match(readme, /commitLeftovers/);
  assert.match(readme, /assertCleanTree/);
  assert.match(readme, /`git status --porcelain`/);
  assert.match(readme, /return round/i, 'the remedy that was NOT chosen is named with its reason');
  assert.doesNotMatch(readme, /\/Users\/|\/home\/|[A-Za-z]:\\\\/, 'no machine-specific absolute path');
});

// ── Prod settle wait and the QA retry (CAR-373). The prod tester dispatched remote QA the
// moment the deploy answered ok=true. Run 47476381150 (v1.271.28, 2026-12-05): the «prod —
// all routes × all locales» job collected 502s on every route for eight and a half minutes
// and went red, while the same job was green on the releases before and after — a race
// with the production settle, not a defect of the task. The prod tester (remoteQa) now
// waits for the production to answer healthy before every dispatch, retries the race once
// and only once, and the evidence names the attempt. ──

// What `gh run view <id> --log-failed` prints for the red runs of 2026-12-05: the
// Regression step's report, every line prefixed with the job, the step and a timestamp.
// The 502s sit in http / http-error / console-error rows …
const PROD_LOG = 'prod — all routes × all locales\tUNKNOWN STEP\t2026-12-05T04:11:10.';
const prodRow = (ms, row) => `${PROD_LOG}${ms} ${row}`;
const SHELL_502 = '| pt-BR | / | http | shell returned 502 |';
const HTTP_ERROR_502 = '| ja | health | http-error | 502 /api/status/providers |';
const CONSOLE_502 = '| it | tracker | console-error | Error: HTTP 502 (GET /api/tracker?… · HTTP 502)     at call (<prod>/js/bundle.js?…     at async Promise.all (index 0)     at async <prod>/js/bundle.js?…     at async Object.render  |';
const CONSOLE_FETCH = '| ko | activity | console-error | Error: 네트워크 오류: Failed to fetch (GET /api/dashboard) — 서버가 응답하지 않습니다.     at call (<prod>/js/bundle.js?…     at async Promise.all (index 0)     at async <prod>/js/bundle.js?…     a |';
// … and no-title / lang rows are what a page that never loaded leaves behind.
const NO_TITLE = '| it | tracker | no-title | no h1 rendered |';
const WRONG_LANG = '| es | usage | lang | html lang=en |';
const RACE_LOG_47476381150 = [
  prodRow('1418219', '| kind | count |'), prodRow('1418497', '|---|---|'),
  prodRow('1418772', '| no-title | 5 |'), prodRow('1419048', '| console-error | 2 |'), prodRow('1419302', '| http-error | 44 |'), prodRow('1419525', '| lang | 4 |'),
  prodRow('1420388', NO_TITLE), prodRow('1421345', CONSOLE_502), prodRow('1423762', WRONG_LANG),
  prodRow('1424542', '| es | usage | http-error | 502 /css/v2-pipeline.css |'), prodRow('1446284', CONSOLE_FETCH),
].join('\n');
// Red runs that are NOT the race. Run 47439644554: the live-LLM job's table carries a
// provider's own 502 in a cell of its own — in none of the three kinds above.
const PROVIDER_502 = 'prod — live scan + LLM × all locales\tUNKNOWN STEP\t2026-12-04T22:42:18.6727241Z | ar | 502 · openrouter · 7s · 0 ch · lang ✗ | 200 · - · 2s · 0 ch · lang ✗ · A–G ✓ | — |';
// Run 45117341651: a runner image the browser does not support — and «502» inside a timestamp.
const RUNNER_ERROR = [
  'prod — all routes × all locales\tUNKNOWN STEP\t2026-11-23T05:22:29.5028276Z git version 2.56.1',
  'prod — all routes × all locales\tUNKNOWN STEP\t2026-11-23T05:22:29.3714408Z Error: ERROR: Playwright does not support chromium on ubuntu26.04-x64',
].join('\n');

test('qaSettleRace: a red run is the settle race when its report carries a 502 or a Failed-to-fetch finding — in any of the three transport kinds', () => {
  assert.equal(qaSettleRace(RACE_LOG_47476381150), true, 'the run of the issue');
  for (const row of [SHELL_502, HTTP_ERROR_502, CONSOLE_502, CONSOLE_FETCH]) {
    assert.equal(qaSettleRace(`${prodRow('0000001', row)}\n`), true, row.slice(0, 60));
  }
  // the report escapes a pipe inside a cell as \| — that must not cut the detail short
  assert.equal(qaSettleRace(prodRow('1', '| en | x | console-error | Error: a \\| b HTTP 502 |')), true);
  assert.equal(qaSettleRace(prodRow('1', '| http | 502 |')), true, 'the kinds table alone, when it counts 502 findings of kind http');
});

test('qaSettleRace: a red run without that finding is not the race — consequences, another status, another table, a bare number, no log', () => {
  assert.equal(qaSettleRace([prodRow('1', NO_TITLE), prodRow('2', WRONG_LANG)].join('\n')), false, 'no-title / lang alone');
  assert.equal(qaSettleRace([prodRow('1', '| kind | count |'), prodRow('2', '| no-title | 5 |'), prodRow('3', '| http-error | 44 |')].join('\n')), false, 'the kinds table of a report');
  assert.equal(qaSettleRace(prodRow('1', '| locale | route | kind | detail |')), false);
  assert.equal(qaSettleRace(prodRow('1', '| en | / | http | shell returned 500 |')), false, 'a real 500 is not retried on a guess');
  assert.equal(qaSettleRace(prodRow('1', '| en | /api/health | http-error | 404 /api/health |')), false);
  assert.equal(qaSettleRace(PROVIDER_502), false, 'the provider’s 502 in the live-LLM table');
  assert.equal(qaSettleRace(RUNNER_ERROR), false, '«502» inside a timestamp is not a finding');
  assert.equal(qaSettleRace(''), false, 'no failed-step log');
  assert.equal(qaSettleRace(undefined), false);
});

test('prodProbeOrigin: the https origin the environment names — nothing else is ever probed', () => {
  assert.equal(prodProbeOrigin({}), null, 'unset → no wait');
  assert.equal(prodProbeOrigin({ PROD_URL: 'https://example.org' }), 'https://example.org');
  assert.equal(prodProbeOrigin({ PROD_URL: ' https://example.org/ \n' }), 'https://example.org', 'a trailing slash and whitespace are trimmed');
  for (const bad of ['http://example.org', 'https://user:pw@example.org', 'https://example.org/app', 'https://example.org?x=1', 'example.org', 'not a url', '/']) {
    assert.equal(prodProbeOrigin({ PROD_URL: bad }), null, bad);
  }
});

test('loggableVersion: only a plain x.y.z, rebuilt from its numbers', () => {
  assert.equal(loggableVersion('1.271.32'), '1.271.32');
  assert.equal(loggableVersion('v1.2.3'), '?');
  assert.equal(loggableVersion('1.2.3\n[fake] line'), '?');
  assert.equal(loggableVersion(1.2), '?');
  assert.equal(loggableVersion(undefined), '?');
});

test('fromAlphabet: every character is copied from the alphabet — anything else is ?', () => {
  assert.equal(fromAlphabet('ECONNREFUSED', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 80), 'ECONNREFUSED');
  assert.equal(fromAlphabet(502, '0123456789', 3), '502');
  assert.equal(fromAlphabet('a\nb', 'ab', 10), 'a?b');
  assert.equal(fromAlphabet('abcdef', 'abcdef', 3), 'abc');
  assert.equal(fromAlphabet(undefined, 'ab', 3), '');
});

test('pingVerdict: healthy is HTTP 200 + ok:true + the released version — anything else names itself', () => {
  const ok = (version) => ({ status: 200, body: JSON.stringify({ ok: true, version }) });
  assert.equal(pingVerdict(ok('1.271.32'), '1.271.32'), 'ok');
  assert.equal(pingVerdict(ok('1.271.31'), '1.271.32'), 'version 1.271.31, expected 1.271.32', 'a process still serving the previous release');
  assert.equal(pingVerdict({ status: 502, body: 'Bad Gateway' }, '1.271.32'), 'http 502');
  assert.equal(pingVerdict({ status: 401, body: '' }, '1.271.32'), 'http 401');
  assert.equal(pingVerdict({ status: 200, body: '<html>Basic auth</html>' }, '1.271.32'), 'http 200 with a non-JSON body');
  assert.equal(pingVerdict({ status: 200, body: '{"ok":false}' }, '1.271.32'), 'http 200 without ok:true');
  assert.equal(pingVerdict({ status: 0, error: 'ECONNREFUSED' }, '1.271.32'), 'no answer (ECONNREFUSED)');
  assert.equal(pingVerdict(undefined, '1.271.32'), 'no answer (request failed)');
  // CodeQL #829/#830: the body is network data — a version that is not a plain x.y.z never reaches the log.
  assert.equal(pingVerdict(ok('1.271.31\u001b[2J'), '1.271.32'), 'version ?, expected 1.271.32');
  assert.equal(pingVerdict({ status: 200, body: '{"ok":true,"version":{"x":1}}' }, '1.271.32'), 'version ?, expected 1.271.32');
  assert.equal(pingVerdict({ status: 200, body: '{"ok":true}' }, '1.271.32'), 'version ?, expected 1.271.32');
  // …and neither does an error text or a status outside the alphabet it is rebuilt from.
  assert.equal(pingVerdict({ status: 0, error: 'fetch failed\n[2026-01-01] fake' }, '1.271.32'), 'no answer (fetch failed??2026-01-01? fake)');
  assert.equal(pingVerdict({ status: '5x2' }, '1.271.32'), 'http 5?2');
});

test('pingProbe: one GET answers the status and the body — a refused or a hung endpoint is an observation, never a throw', async (t) => {
  const server = createServer((req, res) => {
    if (req.url === '/down') { res.writeHead(502); res.end('Bad Gateway'); return; }
    if (req.url === '/hang') return; // never answers
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, version: '1.271.32' }));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.closeAllConnections(); return new Promise((r) => server.close(r)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.deepEqual(await pingProbe(`${base}/api/ping`), { status: 200, body: '{"ok":true,"version":"1.271.32"}' });
  assert.deepEqual(await pingProbe(`${base}/down`), { status: 502, body: 'Bad Gateway' });
  // A port that listened a moment ago: a true refusal. (Port 1 is not one — the fetch spec
  // forbids the low ports, and the answer is a bare TypeError, not ECONNREFUSED.)
  const reserved = createServer();
  await new Promise((r) => reserved.listen(0, '127.0.0.1', r));
  const closedPort = reserved.address().port;
  await new Promise((r) => reserved.close(r));
  const refused = await pingProbe(`http://127.0.0.1:${closedPort}/api/ping`);
  assert.equal(refused.status, 0);
  assert.match(refused.error, /ECONNREFUSED/);
  const hung = await pingProbe(`${base}/hang`, { timeoutMs: 200 });
  assert.equal(hung.status, 0);
  assert.match(hung.error, /Timeout/);
});

const ORIGIN = 'https://example.org';
const VER = '1.271.32';
const PING_OK = () => ({ status: 200, body: JSON.stringify({ ok: true, version: VER }) });
const PING_502 = () => ({ status: 502, body: 'Bad Gateway' });

// A settle wait with everything observable replaced: the probe answers from a list, the
// sleep records itself and moves a clock.
function prodClock(answers) {
  const seen = [], waits = [];
  let clock = 0;
  return {
    seen, waits,
    probe: async (url) => { seen.push(url); return answers[seen.length - 1]; },
    sleep: async (ms) => { waits.push(ms); clock += ms; },
    now: () => clock,
  };
}

test('awaitProdSettled: 3 healthy probes in a row, 20 s apart — a 502 in between starts the row again', async () => {
  const c = prodClock([PING_502(), PING_OK(), PING_OK(), PING_502(), PING_OK(), PING_OK(), PING_OK()]);
  const settled = await awaitProdSettled({ origin: ORIGIN, version: VER, probe: c.probe, sleep: c.sleep, now: c.now });
  assert.deepEqual(settled, { skipped: false, needed: 3, probes: 7, healthy: 5, elapsedMs: 120_000 });
  assert.deepEqual(c.waits, Array(6).fill(20_000), 'a wait before each probe after the first');
  assert.ok(c.seen.every((u) => u === `${ORIGIN}/api/ping`), 'the credential-free liveness route, and nothing else');
});

test('awaitProdSettled: a production already serving the release costs two waits — and the version must be the released one', async () => {
  const c = prodClock([PING_OK(), PING_OK(), PING_OK()]);
  assert.deepEqual(await awaitProdSettled({ origin: ORIGIN, version: VER, probe: c.probe, sleep: c.sleep, now: c.now }), { skipped: false, needed: 3, probes: 3, healthy: 3, elapsedMs: 40_000 });
  // The previous release still loaded: every probe is a 200, and it still never settles.
  const old = prodClock(Array(10).fill({ status: 200, body: JSON.stringify({ ok: true, version: '1.271.31' }) }));
  await assert.rejects(
    () => awaitProdSettled({ origin: ORIGIN, version: VER, probe: old.probe, sleep: old.sleep, now: old.now, maxWaitMs: 60_000 }),
    (e) => /prod did not settle within 1 min after the deploy/.test(String(e)) && /last answer: version 1\.271\.31, expected 1\.271\.32/.test(String(e)),
  );
});

test('awaitProdSettled: a production that never settles is given up at 20 min, the last answer named — never polled forever', async () => {
  const c = prodClock(Array(100).fill(PING_502()));
  await assert.rejects(
    () => awaitProdSettled({ origin: ORIGIN, version: VER, probe: c.probe, sleep: c.sleep, now: c.now }),
    (e) => /prod did not settle within 20 min after the deploy — 61 probe\(s\) of \/api\/ping, last answer: http 502/.test(String(e)),
  );
  assert.equal(c.seen.length, 61, 'probed at 0, 20, … 1200 s');
  assert.equal(c.waits.length, 60);
});

test('awaitProdSettled: no origin configured — skipped and said so; nothing is probed, nothing is waited', async () => {
  const c = prodClock([PING_OK()]);
  assert.deepEqual(await awaitProdSettled({ origin: null, version: VER, probe: c.probe, sleep: c.sleep, now: c.now }), { skipped: "PROD_URL is not set (or is not an https origin) in the orchestrator's environment", probes: 0 });
  assert.deepEqual(c.seen, []);
  assert.deepEqual(c.waits, []);
});

// A scripted gh for the run-id lookup, faithful about the one thing its first version got
// wrong — the run LIST. `gh run list` answers with the next scripted list: the JSON array
// `--json databaseId,event` prints, several runs, newest first. It is narrowed by the
// command's own `--event` the way the API narrows it, then printed through the command's
// own `--jq` expression by the real jq. (The first stub answered ONE id per call and
// emptied it when the command's filter excluded that id — so "the list without the previous
// run" could never hold an OLDER run, which on a workflow of hundreds of runs is all it
// holds until the dispatch registers. The reviewer's counterexample slipped through it.)
// Calls are logged.
const RUN_STUB = `#!/bin/bash
echo "$@" >> "$RUN_STUB_CALLS"
line=$(head -n 1 "$RUN_STUB_SCRIPT"); tail -n +2 "$RUN_STUB_SCRIPT" > "$RUN_STUB_SCRIPT.tmp"; mv "$RUN_STUB_SCRIPT.tmp" "$RUN_STUB_SCRIPT"
event= take=
for a in "$@"; do
  if [ -n "$take" ]; then printf -v "$take" '%s' "$a"; take=; continue; fi
  case "$a" in --event) take=event;; --jq) take=filter;; esac
done
[ -z "$event" ] || line=$(printf '%s' "$line" | jq -c --arg e "$event" '[.[] | select(.event == $e)]')
printf '%s' "$line" | jq -r "\${filter:-.}"
`;
const HAS_JQ = spawnSync('jq', ['--version'], { encoding: 'utf8' }).status === 0;
const needJq = (t) => { if (!HAS_JQ) t.skip('jq is not on PATH — the emulation of gh --jq needs it'); };
const RUN = (databaseId, event = 'workflow_dispatch') => ({ databaseId, event });
// What the list really holds before a dispatch registers: the previous run, and older ones.
const OLDER = [RUN(47439644554), RUN(45117341651)];
const PREVIOUS = [RUN(47476381150), ...OLDER];
const REGISTERED = [RUN(47501758592), ...PREVIOUS];
function runLookup(script, previous = '', opts = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-run-'));
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin', 'gh'), RUN_STUB, { mode: 0o755 });
  writeFileSync(join(dir, 'script'), script.map((l) => `${JSON.stringify(l)}\n`).join(''));
  const r = spawnSync('bash', ['-c', qaRunIdCommand(previous, { sleepSec: 0, ...opts })], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, RUN_STUB_SCRIPT: join(dir, 'script'), RUN_STUB_CALLS: join(dir, 'calls') },
  });
  const calls = readFileSync(join(dir, 'calls'), 'utf8');
  rmSync(dir, { recursive: true, force: true });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, calls };
}

test('qaRunIdCommand: the dispatch is not listed at once while older runs exist — the answer is the new run, never an older one', (t) => {
  needJq(t);
  // The reviewer's sequence: `before` = 47476381150; the dispatch is not listed at the first two
  // polls and the list behind it is two older runs; it is on top at the third.
  const r = runLookup([PREVIOUS, PREVIOUS, REGISTERED], '47476381150');
  assert.equal(r.code, 0, r.out);
  assert.equal(r.out.trim(), '47501758592', 'the run the dispatch created');
  assert.equal(r.calls.trim().split('\n').length, 3, 'polled until the new run was listed');
  assert.match(r.calls, /--event workflow_dispatch/, 'only a dispatch can be the answer');
  assert.doesNotMatch(r.calls, /select\(\.databaseId !=/, 'the list is never filtered and then read');
  // Nothing was newest before (no dispatch run existed): the first listed run is the new one.
  const first = runLookup([[], REGISTERED], '');
  assert.equal(first.out.trim(), '47501758592');
  assert.equal(first.calls.trim().split('\n').length, 2);
});

test('qaRunIdCommand: a dispatch that never registers a run is a failure — never an older run', (t) => {
  needJq(t);
  const stale = runLookup([PREVIOUS, PREVIOUS], '47476381150', { attempts: 2 });
  assert.equal(stale.code, 1, `answered "${stale.out.trim()}"`);
  assert.match(stale.out, /no remote-qa\.yml run was registered/);
  const none = runLookup([[], []], '', { attempts: 2 });
  assert.equal(none.code, 1);
});

test('qaRunIdCommand: a push to claude/** or the weekly schedule registering meanwhile is not the dispatch', (t) => {
  needJq(t);
  // Same workflow, other events: the site-and-links run of an agent branch, then the scheduled
  // one — on top of the list at the first two polls, before the dispatch registers.
  const pushed = [RUN(47600000001, 'push'), ...PREVIOUS];
  const scheduled = [RUN(47600000002, 'schedule'), ...PREVIOUS];
  const r = runLookup([pushed, scheduled, REGISTERED], '47476381150');
  assert.equal(r.code, 0, r.out);
  assert.equal(r.out.trim(), '47501758592');
  assert.equal(r.calls.trim().split('\n').length, 3);
});

test('qaRunIdCommand: a run id is digits, or nothing, before it reaches the shell', () => {
  assert.throws(() => qaRunIdCommand('47476381150; rm -rf /'), /run id/);
  assert.throws(() => qaRunIdCommand('null'), /run id/);
  assert.throws(() => qaRunIdCommand('', { attempts: 1.5 }), /attempts/);
});

const NEWEST = "gh run list --workflow=remote-qa.yml --event workflow_dispatch --limit 1 --json databaseId --jq '.[0].databaseId // empty'";
const DISPATCH = 'gh workflow run remote-qa.yml --ref main -f perf=true';
const WATCH = (id) => `gh run watch ${id} --exit-status`;
const JOBS = (id) => `gh run view ${id} --json jobs --jq '.jobs[] | "\\(.name): \\(.conclusion)"'`;
const FAILED_LOG = (id) => `gh run view ${id} --log-failed`;
const RED_RUN = '47476381150';
const GREEN_RUN = '47501758592';
const NO_RUNS = { code: 0, out: '', err: '' }; // jq `// empty`: no dispatch run existed
const LISTED = (id) => ({ code: 0, out: `${id}\n`, err: '' });
const ANSWER = (out) => ({ code: 0, out, err: '', all: out }); // the real runner's shape
const GREEN_JOBS = 'prod — all routes × all locales: success\nprod — perf probe (hot endpoints): success\nsite — all pages × all locales: success\nlinks — README ×17 + wiki: success';
const RED_JOBS = GREEN_JOBS.replace('prod — all routes × all locales: success', 'prod — all routes × all locales: failure');
// The first dispatch of a cycle: no run was ever listed. Then attempt 1 (the red run), then
// attempt 2 (the green one) — the second lookup must not be answered by the finished red run.
const RACE_THEN_GREEN = [NO_RUNS, OK, LISTED(RED_RUN), OK, ANSWER(RED_JOBS), ANSWER(RACE_LOG_47476381150), LISTED(RED_RUN), OK, LISTED(GREEN_RUN), OK, ANSWER(GREEN_JOBS)];
const RACE_THEN_RED = [NO_RUNS, OK, LISTED(RED_RUN), OK, ANSWER(RED_JOBS), ANSWER(RACE_LOG_47476381150), LISTED(RED_RUN), OK, LISTED(GREEN_RUN), OK, ANSWER(RED_JOBS)];

// The prod tester with everything observable replaced: a scripted shell (SCRIPTED), a
// scripted probe, a sleep that records and moves the clock. `order` is one timeline of
// probes, waits and shell commands — what ran before what.
function prodTester({ shell = [], answers = [], ...opts } = {}) {
  const s = SCRIPTED(...shell);
  const order = [];
  let clock = 0, k = 0;
  const deps = {
    exec: async (cmd) => { order.push(cmd); return s.exec(cmd); },
    probe: async (url) => { order.push(`probe ${answers[k]?.status}`); return answers[k++]; },
    sleep: async (ms) => { order.push(`sleep ${ms}`); clock += ms; },
    now: () => clock,
  };
  return { ...s, order, deps: { ...deps, ...opts } };
}
const SETTLED = (probes, healthy = probes, elapsedMs = (probes - 1) * 20_000) => ({ skipped: false, needed: 3, probes, healthy, elapsedMs });

test('remoteQa: QA is dispatched only after the production settled — 502 first, then 200 three times in a row', async () => {
  const t = prodTester({ shell: [NO_RUNS, OK, LISTED(GREEN_RUN), OK, ANSWER(GREEN_JOBS)], answers: [PING_502(), PING_OK(), PING_OK(), PING_OK()] });
  const qa = await remoteQa({ version: VER, origin: ORIGIN, ...t.deps });
  assert.deepEqual(t.order.slice(0, 7), ['probe 502', 'sleep 20000', 'probe 200', 'sleep 20000', 'probe 200', 'sleep 20000', 'probe 200']);
  assert.equal(t.ran[0], NEWEST, 'the first shell command comes after the settle wait — the dispatch no longer goes out at once');
  assert.equal(t.ran[1], DISPATCH);
  assert.deepEqual({ attempt: qa.attempt, of: qa.of, id: qa.id, jobs: qa.jobs, green: qa.green }, { attempt: 1, of: 1, id: GREEN_RUN, jobs: GREEN_JOBS, green: true });
  assert.deepEqual(qa.settled, SETTLED(4, 3));
});

test('remoteQa: a green first run is the verdict — attempt 1 of 1, no failed-log read, no retry', async () => {
  const t = prodTester({ shell: [NO_RUNS, OK, LISTED(GREEN_RUN), OK, ANSWER(GREEN_JOBS)], answers: [PING_OK(), PING_OK(), PING_OK()] });
  const qa = await remoteQa({ version: VER, origin: ORIGIN, ...t.deps });
  assert.deepEqual(t.ran, [NEWEST, DISPATCH, qaRunIdCommand(''), WATCH(GREEN_RUN), JOBS(GREEN_RUN)]);
  assert.deepEqual(qa.settled, SETTLED(3));
  assert.equal(qa.runs.length, 1);
});

test('remoteQa: a first run red by the 502 / Failed-to-fetch race gets ONE retry after the pause — the second result is the verdict', async () => {
  const t = prodTester({ shell: RACE_THEN_GREEN, answers: [PING_OK(), PING_OK(), PING_OK(), PING_502(), PING_OK(), PING_OK(), PING_OK()] });
  const qa = await remoteQa({ version: VER, origin: ORIGIN, ...t.deps });
  assert.deepEqual(t.ran, [
    NEWEST, DISPATCH, qaRunIdCommand(''), WATCH(RED_RUN), JOBS(RED_RUN), FAILED_LOG(RED_RUN),
    NEWEST, DISPATCH, qaRunIdCommand(RED_RUN), WATCH(GREEN_RUN), JOBS(GREEN_RUN),
  ], 'the second lookup excludes the red run, and nothing is read from the second run but its verdict');
  const settled = ['probe 200', 'sleep 20000', 'probe 200', 'sleep 20000', 'probe 200'];
  assert.deepEqual(t.order, [
    ...settled, NEWEST, DISPATCH, qaRunIdCommand(''), WATCH(RED_RUN), JOBS(RED_RUN), FAILED_LOG(RED_RUN),
    'sleep 180000', 'probe 502', 'sleep 20000', 'probe 200', 'sleep 20000', 'probe 200', 'sleep 20000', 'probe 200',
    NEWEST, DISPATCH, qaRunIdCommand(RED_RUN), WATCH(GREEN_RUN), JOBS(GREEN_RUN),
  ], 'the pause, then a fresh settle wait, before the second dispatch');
  assert.deepEqual({ attempt: qa.attempt, of: qa.of, id: qa.id, jobs: qa.jobs, green: qa.green }, { attempt: 2, of: 2, id: GREEN_RUN, jobs: GREEN_JOBS, green: true });
  assert.deepEqual(qa.runs.map((r) => [r.id, r.green]), [[RED_RUN, false], [GREEN_RUN, true]]);
  assert.deepEqual(qa.settled, SETTLED(4, 3), 'the settle wait of the attempt that passed');
});

test('remoteQa: a red second run is the verdict — there is no third attempt', async () => {
  const t = prodTester({ shell: RACE_THEN_RED, answers: Array(10).fill(PING_OK()) });
  await assert.rejects(
    () => remoteQa({ version: VER, origin: ORIGIN, ...t.deps }),
    (e) => /remote QA is not green \(attempt 2 of 2, run 47501758592\)/.test(String(e)) && /prod — all routes × all locales: failure/.test(String(e)),
  );
  assert.equal(t.ran.filter((c) => c === DISPATCH).length, 2);
  assert.deepEqual(t.ran.filter((c) => c.includes('--log-failed')), [FAILED_LOG(RED_RUN)], 'the second run is not read for the race again');
});

test('remoteQa: a red run without the race signature is the verdict at once — no retry on a guess', async () => {
  for (const log of [PROVIDER_502, RUNNER_ERROR, '']) {
    const t = prodTester({ shell: [NO_RUNS, OK, LISTED(RED_RUN), OK, ANSWER(RED_JOBS), ANSWER(log)], answers: [PING_OK(), PING_OK(), PING_OK()] });
    await assert.rejects(
      () => remoteQa({ version: VER, origin: ORIGIN, ...t.deps }),
      (e) => /remote QA is not green \(attempt 1 of 1, run 47476381150\)/.test(String(e)) && /no retry/.test(String(e)),
      JSON.stringify(log).slice(0, 60),
    );
    assert.deepEqual(t.ran, [NEWEST, DISPATCH, qaRunIdCommand(''), WATCH(RED_RUN), JOBS(RED_RUN), FAILED_LOG(RED_RUN)], 'exactly one dispatch');
  }
  // A failed-step log that cannot be read is no signature either.
  const unreadable = prodTester({ shell: [NO_RUNS, OK, LISTED(RED_RUN), OK, ANSWER(RED_JOBS), { code: 1, out: '', err: 'gh: log not found' }], answers: [PING_OK(), PING_OK(), PING_OK()] });
  await assert.rejects(() => remoteQa({ version: VER, origin: ORIGIN, ...unreadable.deps }), /could not be read/);
  assert.equal(unreadable.ran.filter((c) => c === DISPATCH).length, 1);
});

test('remoteQa: without PROD_URL the settle wait is skipped and said so — QA still runs, with its retry', async () => {
  const t = prodTester({ shell: RACE_THEN_GREEN });
  const qa = await remoteQa({ version: VER, origin: null, ...t.deps });
  assert.equal(t.ran[0], NEWEST, 'nothing is probed first');
  assert.deepEqual(t.order.filter((o) => /^(probe|sleep)/.test(o)), ['sleep 180000'], 'no probe at all — only the retry pause');
  assert.match(qa.settled.skipped, /PROD_URL is not set/);
  assert.equal(qa.attempt, 2);
});

test('remoteQa: a production that never settles dispatches nothing', async () => {
  const t = prodTester({ answers: Array(10).fill(PING_502()) });
  await assert.rejects(
    () => remoteQa({ version: VER, origin: ORIGIN, ...t.deps, maxWaitMs: 60_000 }),
    /prod did not settle within 1 min after the deploy — 4 probe\(s\)/,
  );
  assert.deepEqual(t.ran, []);
});

test('remoteQa: the live flag rides every dispatch; an unreadable run list, a refused dispatch or an unregistered run stops the tester', async () => {
  const t = prodTester({ shell: RACE_THEN_GREEN, answers: Array(10).fill(PING_OK()) });
  await remoteQa({ version: VER, origin: null, live: true, ...t.deps });
  assert.deepEqual(t.ran.filter((c) => c.startsWith('gh workflow run')), [`${DISPATCH} -f live=true`, `${DISPATCH} -f live=true`]);

  const unreadable = prodTester({ shell: [{ code: 1, out: '', err: 'gh: HTTP 502' }], answers: [PING_OK(), PING_OK(), PING_OK()] });
  await assert.rejects(() => remoteQa({ version: VER, origin: ORIGIN, ...unreadable.deps }), /cannot read the newest remote-qa run/);
  assert.deepEqual(unreadable.ran, [NEWEST], 'nothing is dispatched on a guess');

  // The dispatch's own failure is named — not a three-minute poll for a run that was never created.
  const refused = prodTester({ shell: [LISTED(RED_RUN), { code: 1, out: '', err: 'gh: could not find workflow' }], answers: [PING_OK(), PING_OK(), PING_OK()] });
  await assert.rejects(() => remoteQa({ version: VER, origin: ORIGIN, ...refused.deps }), /remote QA could not be dispatched \(exit 1\): gh: could not find workflow/);
  assert.deepEqual(refused.ran, [NEWEST, DISPATCH], 'no run is looked up after a refused dispatch');

  const unregistered = prodTester({ shell: [NO_RUNS, OK, { code: 1, out: 'no remote-qa.yml run was registered\n' }], answers: [PING_OK(), PING_OK(), PING_OK()] });
  await assert.rejects(() => remoteQa({ version: VER, origin: ORIGIN, ...unregistered.deps }), /no remote-qa run was registered for attempt 1/);
  assert.equal(unregistered.ran.filter((c) => c === DISPATCH).length, 1);

  // A run id that is not digits never reaches `gh run watch`.
  const odd = prodTester({ shell: [NO_RUNS, OK, { code: 0, out: 'abc\n' }], answers: [PING_OK(), PING_OK(), PING_OK()] });
  await assert.rejects(() => remoteQa({ version: VER, origin: ORIGIN, ...odd.deps }), /cannot identify the remote-qa run of attempt 1/);
  assert.equal(odd.ran.filter((c) => c.startsWith('gh run watch')).length, 0);
});

test('qaEvidenceLines: the release summary names the attempt the QA passed on, the red first run, and what the settle wait saw', () => {
  const one = { version: VER, attempt: 1, of: 1, id: GREEN_RUN, settled: SETTLED(3), retryPauseMs: 180_000, runs: [{ id: GREEN_RUN, green: true, settled: SETTLED(3) }] };
  assert.deepEqual(qaEvidenceLines(one), [
    'Prod settle wait: 3 healthy probes in a row at version 1.271.32 — 3 probe(s) over 40 s',
    'Prod QA (remote-qa perf): attempt 1 of 1, run 47501758592',
  ]);
  const two = { ...one, attempt: 2, of: 2, settled: SETTLED(7, 6, 140_000), runs: [{ id: RED_RUN, green: false, settled: SETTLED(3) }, { id: GREEN_RUN, green: true, settled: SETTLED(7, 6, 140_000) }] };
  assert.deepEqual(qaEvidenceLines(two), [
    'Prod settle wait (attempt 2): 3 healthy probes in a row at version 1.271.32 — 7 probe(s) over 140 s',
    'Prod QA (remote-qa perf): attempt 2 of 2, run 47501758592 — attempt 1 (run 47476381150) was red by the 502 / Failed-to-fetch race and was retried once after a 3 min pause',
  ]);
  const skipped = { ...one, settled: { skipped: "PROD_URL is not set (or is not an https origin) in the orchestrator's environment", probes: 0 } };
  assert.equal(qaEvidenceLines(skipped)[0], "Prod settle wait: skipped — PROD_URL is not set (or is not an https origin) in the orchestrator's environment");
});

test('orchestrator source: the prod tester runs through remoteQa() after the deploy, and the Done evidence names the attempt', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  const call = src.indexOf('await remoteQa(');
  const evidence = src.indexOf('qaEvidenceLines(qa)');
  assert.ok(call !== -1, 'the prod tester is remoteQa()');
  assert.ok(src.indexOf('deploy did not report ok=true') < call, '…after the deploy');
  assert.ok(call < evidence && evidence < src.indexOf('await doneIssue(issue, evidence)'), '…and the Linear evidence is built from its result');
  assert.equal([...src.matchAll(/gh workflow run remote-qa\.yml/g)].length, 1, 'remote QA is dispatched in one place only — no path around the settle wait');
});

test('the swarm README documents the prod settle wait and the QA retry, in generic words', () => {
  const readme = readFileSync(new URL('../scripts/swarm/README.md', import.meta.url), 'utf8');
  const at = readme.indexOf('## Prod settle wait and the QA retry');
  assert.ok(at !== -1, 'the rule has a section of its own');
  const end = readme.indexOf('\n## ', at + 1);
  const section = readme.slice(at, end === -1 ? undefined : end);
  assert.match(section, /\/api\/ping/);
  assert.match(section, /3 (?:times|probes) in a row, 20 s apart/i);
  assert.match(section, /20 min/);
  assert.match(section, /502/);
  assert.match(section, /Failed to fetch/);
  assert.match(section, /\bonce\b/);
  assert.match(section, /attempt 1 of 1/);
  assert.match(section, /attempt 2 of 2/);
  assert.match(section, /PROD_URL/);
  assert.match(section, /skipped/i);
  assert.doesNotMatch(section, /\/Users\/|\/home\/|[A-Za-z]:\\\\/, 'no machine-specific absolute path');
});

// The report escapes a backslash as \\ (md() in the remote-QA scripts), so a stack-trace row
// carries plenty. In a cell pattern where a backslash can be consumed EITHER as an escape
// pair OR as a single character, a row with no closing pipe has two ways to advance at every
// backslash — exponential backtracking (measured on the first pattern: 22 ms at 28
// backslashes, 234 ms at 36), and the tester stalls on one malformed line. A synchronous
// stall blocks the timers too, so node:test's own timeout cannot fire: the call runs in a
// child process under a wall-clock budget, and a stall is a clean failure.
test('qaSettleRace: a malformed row — backslashes and no closing pipe — cannot stall the tester', () => {
  const script = [
    `import { qaSettleRace } from ${JSON.stringify(ORCHESTRATOR.href)};`,
    "const row = (kind, tail) => `| ${kind} | ${'\\\\'.repeat(200)}${tail}`;",
    "console.log(qaSettleRace(row('console-error', ' no pipe on this line')), qaSettleRace(row('http-error', ' 502 and no closing pipe')));",
  ].join('\n');
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', timeout: 5000 });
  assert.equal(child.error, undefined, 'the tester must answer within the budget');
  assert.equal(child.signal, null, 'killed by the budget');
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout.trim(), 'false false', 'a malformed row is no finding — answered, not stalled');
});

// ── English commit messages / PR titles: squash-merge commits become permanent history, so the
// documenter emits an explicit English PR_TITLE rather than reusing a possibly non-English
// Linear issue title; the executor is told to write English commit messages. ──

test('parseDocumenterOutput: parses all four fields and takes only the first PR_TITLE line', () => {
  const out = [
    'CHLOG_FIXED:',
    '- **Added** new scan source',
    'CHLOG_NOTES:',
    '- Deliberately NOT changed: scanners outside scope',
    'STORY:',
    'The board was missing. The swarm added it. Users can scan it now.',
    'PR_TITLE:',
    'Add itjobs scan source',
    'extra explanatory line',
  ].join('\n');
  const parsed = parseDocumenterOutput(out);
  assert.equal(parsed.fixed, '- **Added** new scan source');
  assert.equal(parsed.notes, '- Deliberately NOT changed: scanners outside scope');
  assert.match(parsed.story, /^The board was missing/);
  assert.equal(parsed.prTitle, 'Add itjobs scan source');
});

test('parseDocumenterOutput: incomplete output without PR_TITLE is rejected', () => {
  const out = 'CHLOG_FIXED:\n- x\nCHLOG_NOTES:\n- Deliberately NOT changed: y\nSTORY:\n- z';
  assert.throws(() => parseDocumenterOutput(out), /documenter output incomplete/);
});

test('prTitleFor: identifier prefix, clean whitespace, hard 72-char cap', () => {
  assert.equal(prTitleFor('CAR-310', 'Add goldman scan source'), 'CAR-310: Add goldman scan source');
  const long = prTitleFor('CAR-310', `  Add\n${'x'.repeat(200)}  `);
  assert.ok(long.length <= 72, `subject length ${long.length} must stay <= 72`);
  assert.ok(long.startsWith('CAR-310: Add x'), 'identifier opens the subject and whitespace is collapsed');
  assert.ok(!/[\n\t]/.test(long), 'no control characters in the subject');
});

test('shellQuote: a model-written PR title cannot break out of the shell argument', () => {
  assert.equal(shellQuote("it's $(rm -rf /) `x`"), `'it'\\''s $(rm -rf /) \`x\`'`);
});

test('orchestrator source: PR title uses the English PR_TITLE, never the raw issue title', () => {
  const src = readFileSync(ORCHESTRATOR, 'utf8');
  assert.ok(src.includes("prTitleFor(issue.identifier, prTitle)"), 'PR title must be built from prTitle');
  assert.ok(!src.includes("`${issue.identifier}: ${issue.title}`"), 'raw issue title must not become the squash-merge commit');
  const qaLine = src.match(/QA regression prompt[^\n]*/)?.[0] || '';
  assert.ok(!qaLine.includes('issue.title'), 'committed QA prompt must use the English PR title');
  assert.ok(src.includes('note: `${prTitle}, shipped by the agent swarm`'), 'committed project context note must be English');
});

test('swarm role prompts: executor requires English commit messages; documenter emits PR_TITLE', () => {
  const executor = readFileSync(new URL('../scripts/swarm/roles/executor.md', import.meta.url), 'utf8');
  const documenter = readFileSync(new URL('../scripts/swarm/roles/documenter.md', import.meta.url), 'utf8');
  assert.match(executor, /conventional message in English/);
  assert.match(executor, /Never copy a non-English issue title/);
  assert.match(documenter, /PR_TITLE:/);
  assert.match(documenter, /written in English even when the ISSUE title above is/);
});
