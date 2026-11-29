/**
 * Static guards on .github/workflows/*.yml — the properties a code review
 * found missing once (v1.241.0 hardening). Parses the YAML with js-yaml;
 * runs nothing, needs no network and no parent project.
 */
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WF = join(ROOT, '.github', 'workflows');
let yaml;
const wf = {};
const raw = {};

before(async () => {
  yaml = (await import('js-yaml')).default;
  for (const f of readdirSync(WF).filter((x) => x.endsWith('.yml'))) {
    raw[f] = readFileSync(join(WF, f), 'utf8');
    wf[f] = yaml.load(raw[f]);
  }
});

const runs = (job) => (job.steps || []).map((s) => s.run || '').join('\n');
const stepRun = (file, job, name) => (wf[file].jobs[job].steps.find((s) => (s.name || '').startsWith(name)) || {}).run || '';

test('every job declares least-privilege permissions', () => {
  const missing = [];
  for (const [f, d] of Object.entries(wf)) {
    for (const [jn, j] of Object.entries(d.jobs)) if (!j.permissions) missing.push(`${f}:${jn}`);
  }
  assert.deepEqual(missing, []);
});

test('no ${{ }} expression is spliced into a run: script (pass via env)', () => {
  const hits = [];
  for (const [f, d] of Object.entries(wf)) {
    for (const [jn, j] of Object.entries(d.jobs)) {
      for (const m of runs(j).matchAll(/\$\{\{[^}]*\}\}/g)) hits.push(`${f}:${jn} ${m[0]}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('ci.yml runs the full release gate and the workflow evals', () => {
  const unit = runs(wf['ci.yml'].jobs.unit);
  assert.match(unit, /npm run test:ci/);
  assert.match(unit, /node evals\/workflow\/run\.mjs/);
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  for (const gate of ['npm test', 'check-no-also-leftovers', 'check-changelog-parity', 'i18n-audit']) {
    assert.ok(pkg.scripts['test:ci'].includes(gate), `test:ci lost ${gate}`);
  }
});

test('ai-review: write scopes only on the job that needs them', () => {
  const d = wf['ai-review.yml'];
  assert.deepEqual(d.permissions, { contents: 'read' });
  assert.equal(d.jobs['push-review'].permissions.contents, 'write');
  assert.equal(d.jobs['pr-review'].permissions['pull-requests'], 'write');
  assert.notEqual(d.jobs['pr-review'].permissions.contents, 'write');
});

test('deploy-pages: the OIDC token and pages:write never reach the build job', () => {
  const d = wf['deploy-pages.yml'];
  assert.ok(!d.permissions['id-token'] && !d.permissions.pages);
  assert.ok(!d.jobs.build.permissions['id-token'] && !d.jobs.build.permissions.pages);
  assert.equal(d.jobs.deploy.permissions['id-token'], 'write');
});

test('remote-qa: production secrets only in jobs bound to the production environment', () => {
  const d = wf['remote-qa.yml'];
  for (const [jn, j] of Object.entries(d.jobs)) {
    const usesSecrets = /secrets\./.test(JSON.stringify(j));
    if (usesSecrets) assert.equal(j.environment, 'production', `${jn} reads secrets without environment: production`);
  }
  assert.match(d.jobs.prod.if, /github\.event_name != 'push'/);
  assert.match(d.jobs['prod-live'].if, /workflow_dispatch/);
});

test('a job that installs playwright browsers names an ubuntu-XX.YY image, never ubuntu-latest', () => {
  // 2026-11-23: the scheduled Remote QA went red at `playwright install` —
  // ubuntu-latest is Ubuntu 26 and no playwright release carries that image's
  // deps list (ci.yml e2e/code-quality were pinned for the same reason on
  // 2026-10-19; remote-qa.yml and dashboard-screenshots.yml were not).
  // deploy.yml installs browsers over ssh, on the server — not on the runner.
  const unpinned = [];
  for (const [f, d] of Object.entries(wf)) {
    for (const [jn, j] of Object.entries(d.jobs)) {
      if (/playwright install --with-deps/.test(runs(j)) && !/^ubuntu-\d\d\.\d\d$/.test(String(j['runs-on']))) {
        unpinned.push(`${f}:${jn} runs-on=${j['runs-on']}`);
      }
    }
  }
  assert.deepEqual(unpinned, []);
});

test('release: tag arrives via env, is validated, and an empty body fails', () => {
  const notes = stepRun('release.yml', 'release', 'Extract release notes');
  const step = wf['release.yml'].jobs.release.steps.find((s) => (s.name || '').startsWith('Extract release notes'));
  assert.match(step.env.TAG, /inputs\.tag/);
  assert.match(notes, /\[\[ "\$TAG" =~ \^v\[0-9\]/);
  assert.match(notes, /no CHANGELOG\.md entry body/);
  assert.equal(wf['release.yml'].permissions.contents, 'read');
});

test('deploy: rollback restores deps, files deleted upstream are removed after backup', () => {
  const dep = stepRun('deploy.yml', 'deploy', 'Deploy');
  assert.match(dep, /install_deps rollback/);
  assert.match(dep, /reinstalled\[\$d\]=1/);
  assert.match(dep, /--no-renames --diff-filter=D/);
  // the deleted list is added to the backup BEFORE the tarball is written
  assert.ok(dep.indexOf('cat "$BK/$n.deleted" >> "$BK/$n.existing"') < dep.indexOf('tar -C "$d" -czf'));
  assert.match(dep, /hosts\.conf/, 'ALLOWED_HOSTS drop-in must stay');
});

test('deploy recon: the hourly-scan script is summarised, never printed', () => {
  const recon = stepRun('deploy.yml', 'deploy', 'Recon');
  const block = recon.slice(recon.indexOf('sec hourly-scan'), recon.indexOf('sec node-heap'));
  assert.ok(block.length > 0);
  assert.doesNotMatch(block, /grep -n|sed /, 'line contents (even masked) must not reach the public log');
  assert.match(block, /carries credentials/);
});

test('wiki-sync decodes the patch subject; publish 409 only from npm error lines', () => {
  assert.match(stepRun('wiki-sync.yml', 'apply', 'Apply and push'), /git mailinfo/);
  const pub = stepRun('publish-package.yml', 'publish', 'Publish');
  assert.match(pub, /grep -E '\^npm \(error\|ERR!\)'/);
  assert.doesNotMatch(pub, /\|409\|/);
});

test('v1.241.1: deploy waits for a running scan/eval before restarting, and always resumes the timers', () => {
  const src = readFileSync(join(WF, 'deploy.yml'), 'utf8');
  const hold = src.indexOf('hold_timers\n');
  const restart = src.indexOf('systemctl restart "$SERVICE"\n          healthy "$UI_REF"');
  const resume = src.indexOf('resume_timers\n          trap - ERR');
  assert.ok(hold > 0 && restart > hold && resume > restart, 'hold → restart → healthy → resume');
  const rollback = src.slice(src.indexOf('rollback() {'), src.indexOf('rollback() {') + 400);
  assert.match(rollback, /resume_timers/, 'a failed deploy still restarts the timers');
  // A running oneshot is "activating" — `is-active` would say it is not running.
  assert.match(src, /ActiveState --value "\$u"/);
  assert.match(src, /activating\|deactivating\)/);
  const wait = Number(src.match(/SCAN_WAIT_S:-(\d+)/)[1]);
  const jobMin = Number(src.match(/timeout-minutes: (\d+)/)[1]);
  assert.ok(wait / 60 + 15 <= jobMin, `scan wait ${wait}s leaves room in the ${jobMin}-min job`);
});

test('deploy: the anti-downgrade guard is executable — no ref defaults, guard precedes Deploy', () => {
  const d = wf['deploy.yml'];
  // (а) a bare Run-workflow click must leave both refs empty so the guard's -z fires
  const inputs = d.on.workflow_dispatch.inputs;
  assert.ok(!inputs.ui_ref.default, 'ui_ref must have no default (a bare click must not downgrade prod)');
  assert.ok(!inputs.parent_ref.default, 'parent_ref must have no default');
  const steps = d.jobs.deploy.steps;
  // (б) a guard step exists and is gated on mode=deploy
  const gi = steps.findIndex(
    (s) => (s.name || '').startsWith('Guard') && s.if === "inputs.mode == 'deploy'",
  );
  assert.ok(gi >= 0, 'guard step with if: inputs.mode == deploy is missing');
  const guard = steps[gi];
  assert.equal(guard.env.GUARD_UI_REF, '${{ inputs.ui_ref }}', 'guard must read the ui_ref input');
  assert.equal(guard.env.GUARD_PARENT_REF, '${{ inputs.parent_ref }}', 'guard must read the parent_ref input');
  // (в) guard runs BEFORE the Deploy step in the jobs sequence
  const di = steps.findIndex((s) => s.name === 'Deploy');
  assert.ok(di > gi, 'the guard must precede the Deploy step');
  // (г) empty-checks on BOTH refs + a ::error, so a partial fill cannot pass
  assert.match(guard.run, /if \[ -z "\$GUARD_UI_REF" \] \|\| \[ -z "\$GUARD_PARENT_REF" \]/);
  assert.match(guard.run, /::error::/);
});

test('deploy provider mode: NEW_PROVIDER is charset-validated before it reaches the remote shell', () => {
  const steps = wf['deploy.yml'].jobs.deploy.steps;
  const prov = steps.find((s) => (s.name || '').startsWith('Switch LLM_PROVIDER'));
  assert.ok(prov, 'provider step missing');
  const run = prov.run || '';
  // strict non-empty charset gate with a ::error (input.provider is the only
  // input spliced raw into a remote shell command line: a value containing a
  // quote would break out of it and run arbitrary code on prod)
  assert.match(run, /\[\[ "\$NEW_PROVIDER" =~ \^\[A-Za-z0-9_-\]\+\$ \]\]/, 'charset gate missing');
  assert.match(run, /::error::provider must match/, 'the gate must fail loudly');
  // the gate precedes BOTH the ssh splice and the derived key-guard grep
  const gate = run.indexOf('NEW_PROVIDER" =~');
  assert.ok(gate < run.indexOf('ssh prod'), 'gate must run before the remote shell splice');
  assert.ok(gate < run.indexOf('_API_KEY='), 'gate must run before the derived key-guard grep');
  // the key guard must derive its pattern from the validated name only
  assert.match(run, /grep -qE "\^\$\{NEW_PROVIDER\^\^\}_API_KEY=\.\+"/);
  // defence in depth: the Configure ssh whitelist loop covers it too
  const ssh = steps.find((s) => (s.name || '') === 'Configure ssh');
  assert.match(ssh.run, /for v in APP_DIR PARENT_REF UI_REF SERVICE NEW_PROVIDER; do/);
  assert.equal(ssh.env.NEW_PROVIDER, '${{ inputs.provider }}', 'Configure ssh must receive the provider input');
});

test('deploy hermes mode: journal/unit output is case-insensitively filtered and value-masked', () => {
  const hermes = stepRun('deploy.yml', 'deploy', 'Hermes');
  // (а) the old case-sensitive filter is gone — it let api_key=… / ApiKey=… through
  assert.doesNotMatch(hermes, /grep -vE "Key\|TOKEN\|SECRET\|PASSWORD"/, 'case-sensitive filter must go');
  // the replacement is case-insensitive and covers the api_key family
  assert.match(hermes, /grep -viE '\(api\[_-\]\?key\|token\|secret\|password\|authorization\)'/);
  // (б) values after '=' are masked and lines truncated — one shared redact() helper
  assert.match(hermes, /sed -E 's\/\(=\[\^ \]\{4\}\)\[\^ \]\*\/\\1…\/g; s\/\(\.\{80\}\)\.\*\/\\1…\/'/);
  // every public sink in the step pipes through it
  assert.match(hermes, /printf '%s\\n' "\$unit" \| redact/, 'unit-file dump unfiltered');
  assert.match(hermes, /echo "journal unreadable"; \} \| redact/, 'hermes-gateway journal unfiltered');
  assert.match(hermes, /journalctl -u claude-bridge -n 15[^\n]*\| redact \| tail -8/, 'claude-bridge journal unfiltered');
});

test('deploy hermes mode: HERMES_BASE_URL masks the query string like recon does', () => {
  const hermes = stepRun('deploy.yml', 'deploy', 'Hermes');
  // the app-view line carries both masks: basic-auth creds AND a ?token=… query
  assert.match(
    hermes,
    /sed -E 's#:\/\/\[\^\/@\]\+@#:\/\/…@#; s#\[\?\]\.\*\$#\?…#'/,
    'the hermes BASE_URL line must mask basic-auth and the query string',
  );
});

test('deploy hermes mode: honours inputs.app_dir (no hardcoded env path)', () => {
  const steps = wf['deploy.yml'].jobs.deploy.steps;
  const hermesStep = steps.find((s) => (s.name || '').startsWith('Hermes'));
  assert.ok(hermesStep, 'hermes step missing');
  // like the provider step: APP_DIR must reach the remote script via env
  assert.equal(hermesStep.env && hermesStep.env.APP_DIR, '${{ inputs.app_dir }}',
    'hermes step must receive inputs.app_dir (an empty APP_DIR silently falls back)');
  const hermes = hermesStep.run || '';
  assert.doesNotMatch(hermes, /\/opt\/career-ops\/src\/\.env/, 'hardcoded .env path must go');
  assert.match(hermes, /'\^HERMES_BASE_URL=.*' "\$APP_DIR\/\.env"/, 'the app-view must read $APP_DIR/.env');
});

test('deploy public check: PUBLIC_URL is https-validated before any curl', () => {
  const pub = stepRun('deploy.yml', 'deploy', 'Public check');
  assert.ok(pub.length > 0, 'public check step missing');
  // an input/secret reaching curl's argument list: a leading '-' would be
  // parsed as options, and a non-https origin would downgrade the check
  const gate = pub.indexOf('case "$PUBLIC_URL" in');
  assert.ok(gate > 0, 'https gate missing');
  const block = pub.slice(gate, gate + 220);
  assert.match(block, /https:\/\/\*\) ;;/, 'https:// must be the only accepted shape');
  assert.match(block, /::error::/, 'the rejection must fail loudly');
  assert.match(block, /exit 1/, 'the rejection must stop the step');
  assert.ok(gate < pub.indexOf('curl -sS'), 'the gate must precede the first curl');
});

// The one executable guard here: lock_sum decides whether the deploy reinstalls
// production deps on the server. Every release commit bumps the package's OWN version
// in package-lock.json together with package.json, and that alone reinstalled deps each
// time (the v1.271.18 deploy: 14 minutes, ~6 of them `npm ci`). A version-only change
// must keep node_modules; a dependency change must still reinstall; an unparseable
// lockfile falls back to the raw file sum (the old behaviour — never a false "unchanged").
test('deploy: lock_sum ignores the package\'s own version, never a dependency change', (t) => {
  const dep = stepRun('deploy.yml', 'deploy', 'Deploy');
  // the definition as written: a one-liner, or a block whose closing brace sits at its own indentation
  const m = dep.match(/\n[ \t]*lock_sum\(\) \{[^\n]*\}[ \t]*\n/) || dep.match(/\n([ \t]*)lock_sum\(\) \{[\s\S]*?\n\1\}/);
  assert.ok(m, 'lock_sum() definition not found in the Deploy step');
  if (spawnSync('bash', ['-c', 'command -v sha256sum']).status !== 0) { t.skip('sha256sum is not on PATH'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'lock-sum-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const lock = (version, deps = { express: '4.18.2' }) => `${JSON.stringify({
    name: 'career-ops-ui', version, lockfileVersion: 3, requires: true,
    packages: {
      '': { name: 'career-ops-ui', version, dependencies: Object.fromEntries(Object.entries(deps).map(([k, v]) => [k, `^${v}`])) },
      ...Object.fromEntries(Object.entries(deps).map(([k, v]) => [`node_modules/${k}`, { version: v }])),
    },
  }, null, 2)}\n`;
  const sum = (content) => {
    mkdirSync(join(dir, 'app'));
    writeFileSync(join(dir, 'app', 'package-lock.json'), content);
    const r = spawnSync('bash', ['-c', `${m[0].trimStart()}\nlock_sum "$1"`, '_', join(dir, 'app')]);
    rmSync(join(dir, 'app'), { recursive: true, force: true });
    assert.equal(r.status, 0, `lock_sum failed: ${r.stderr}`);
    return String(r.stdout).trim();
  };
  const base = sum(lock('1.271.18'));
  assert.match(base, /^[0-9a-f]{64}$/, 'a sha256 of the lockfile');
  assert.equal(base, sum(lock('1.271.19')), 'a version-only change must keep node_modules');
  assert.notEqual(base, sum(lock('1.271.18', { express: '4.19.0' })), 'a re-pinned dependency must reinstall');
  assert.notEqual(base, sum(lock('1.271.18', { express: '4.18.2', cookieparser: '1.4.6' })), 'an added dependency must reinstall');
  assert.notEqual(sum(lock('1.271.18', { express: '4.18.2', cookieparser: '1.4.6' })), sum(lock('1.271.18')), 'a removed dependency must reinstall');
  assert.notEqual(base, sum('{ not json'), 'an unparseable lockfile is the raw file sum, never a false "unchanged"');
  assert.notEqual(sum('{ not json'), sum('{ not json, differently'), '…and a different broken file differs too');
});
