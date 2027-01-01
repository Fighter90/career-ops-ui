/**
 * Issue #728 — configuration surface for the evaluation budgets and the
 * Anthropic up-front-thinking controls:
 *   - KNOWN_KEYS / KEY_GROUPS expose EVAL_SCORING_MAX_TOKENS,
 *     EVAL_RENDER_MAX_TOKENS, ANTHROPIC_THINKING and ANTHROPIC_EFFORT;
 *   - #/config field descriptors offer the validated select domains;
 *   - validateConfig rejects typos/out-of-range caps and accepts 256..32768;
 *   - POST /api/config writes, applies live and clears the keys.
 *
 * CI-isolated: mkdtemp CAREER_OPS_ROOT; no network beyond the local server.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NEW_KEYS = ['EVAL_SCORING_MAX_TOKENS', 'EVAL_RENDER_MAX_TOKENS', 'ANTHROPIC_THINKING', 'ANTHROPIC_EFFORT'];

let server, baseUrl, dir, envPath, envConfig;

function loadClientFields() {
  const src = readFileSync(resolve(ROOT, 'public/js/views/config/field-specs.js'), 'utf8');
  const ctx = createContext({ window: {} });
  runInContext(src, ctx);
  const specs = ctx.window.ConfigFieldSpecs;
  if (!specs || !Array.isArray(specs.FIELDS)) {
    throw new Error('field-specs.js did not populate window.ConfigFieldSpecs.FIELDS');
  }
  return Array.from(specs.FIELDS, (f) => ({
    key: f.key,
    kind: f.kind,
    options: f.options ? Array.from(f.options) : undefined,
    defaultValue: f.defaultValue,
    labelKey: f.labelKey,
    hintKey: f.hintKey,
  }));
}

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'issue728-config-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  mkdirSync(resolve(dir, 'modes'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# CV\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(dir, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# pipeline\n');
  writeFileSync(resolve(dir, 'modes', 'oferta.md'), 'oferta\n');
  envPath = resolve(dir, '.env');
  writeFileSync(envPath, '');
  for (const k of NEW_KEYS) delete process.env[k];
  process.env.CAREER_OPS_ROOT = dir;
  envConfig = await import('../server/lib/env-config.mjs');
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      r();
    });
  });
});

after(async () => {
  for (const k of NEW_KEYS) delete process.env[k];
  delete process.env.CAREER_OPS_ROOT;
  if (server) {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  }
  try { rmSync(dir, { recursive: true, force: true }); } catch {}
});

async function postConfig(body) {
  const r = await fetch(`${baseUrl}/api/config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

test('issue-728: KNOWN_KEYS/KEY_GROUPS and #/config descriptors expose all four knobs', async () => {
  for (const k of NEW_KEYS) {
    assert.ok(envConfig.KNOWN_KEYS.includes(k), `${k} missing from KNOWN_KEYS`);
    assert.equal(envConfig.KEY_GROUPS[k], 'runtime', `${k} must have a KEY_GROUPS entry`);
  }
  const fields = loadClientFields();
  const byKey = new Map(fields.map((f) => [f.key, f]));
  assert.equal(byKey.get('EVAL_SCORING_MAX_TOKENS')?.labelKey, 'config.scoringMaxTokens');
  assert.equal(byKey.get('EVAL_SCORING_MAX_TOKENS')?.hintKey, 'config.scoringMaxTokensHint');
  assert.equal(byKey.get('EVAL_RENDER_MAX_TOKENS')?.labelKey, 'config.renderMaxTokens');
  assert.equal(byKey.get('EVAL_RENDER_MAX_TOKENS')?.hintKey, 'config.renderMaxTokensHint');
  const thinking = byKey.get('ANTHROPIC_THINKING');
  assert.equal(thinking?.kind, 'select');
  assert.deepEqual(thinking?.options, ['auto', 'on', 'off']);
  assert.equal(thinking?.defaultValue, 'auto');
  const effort = byKey.get('ANTHROPIC_EFFORT');
  assert.equal(effort?.kind, 'select');
  assert.deepEqual(effort?.options, ['low', 'medium', 'high', 'xhigh', 'max']);
  // The live GET payload carries the keys and their group so the form renders them.
  const cfg = await fetch(`${baseUrl}/api/config`).then((r) => r.json());
  for (const k of NEW_KEYS) {
    assert.ok(cfg.keys.includes(k), `${k} missing from GET /api/config keys`);
    assert.equal(cfg.groups[k], 'runtime');
  }
});

test('issue-728: validateConfig accepts the 256..32768 bounds and rejects bad caps/enums', () => {
  const ok = envConfig.validateConfig({
    EVAL_SCORING_MAX_TOKENS: '256',
    EVAL_RENDER_MAX_TOKENS: '32768',
    ANTHROPIC_THINKING: 'on',
    ANTHROPIC_EFFORT: 'max',
  });
  assert.deepEqual(ok, { ok: true, errors: [] });
  // Empty values are the documented unset path.
  assert.equal(envConfig.validateConfig({
    EVAL_SCORING_MAX_TOKENS: '', EVAL_RENDER_MAX_TOKENS: '', ANTHROPIC_THINKING: '', ANTHROPIC_EFFORT: '',
  }).ok, true);
  // Whitespace is normalised before validation.
  assert.equal(envConfig.validateConfig({
    EVAL_SCORING_MAX_TOKENS: ' 4096 ', ANTHROPIC_THINKING: '  off  ', ANTHROPIC_EFFORT: ' high ',
  }).ok, true);

  const badValues = [
    { EVAL_SCORING_MAX_TOKENS: '255' },
    { EVAL_SCORING_MAX_TOKENS: '32769' },
    { EVAL_RENDER_MAX_TOKENS: '12.5' },
    { EVAL_RENDER_MAX_TOKENS: 'lots' },
    { ANTHROPIC_THINKING: 'sometimes' },
    { ANTHROPIC_EFFORT: 'extreme' },
  ];
  for (const bad of badValues) {
    const [key] = Object.keys(bad);
    const r = envConfig.validateConfig(bad);
    assert.equal(r.ok, false, `${key}=${bad[key]} should be rejected`);
    assert.match(r.errors.join('\n'), new RegExp(key), `${key}: error must name the field`);
  }
});

test('issue-728: POST /api/config saves, applies, rejects and clears the knobs', async () => {
  const ok = await postConfig({
    EVAL_SCORING_MAX_TOKENS: '4096',
    EVAL_RENDER_MAX_TOKENS: '2048',
    ANTHROPIC_THINKING: 'on',
    ANTHROPIC_EFFORT: 'high',
  });
  assert.equal(ok.status, 200);
  const text = readFileSync(envPath, 'utf8');
  for (const line of [
    'EVAL_SCORING_MAX_TOKENS=4096',
    'EVAL_RENDER_MAX_TOKENS=2048',
    'ANTHROPIC_THINKING=on',
    'ANTHROPIC_EFFORT=high',
  ]) {
    assert.ok(text.includes(line), `missing ${line} in .env`);
  }
  assert.equal(process.env.EVAL_SCORING_MAX_TOKENS, '4096');
  assert.equal(process.env.EVAL_RENDER_MAX_TOKENS, '2048');
  assert.equal(process.env.ANTHROPIC_THINKING, 'on');
  assert.equal(process.env.ANTHROPIC_EFFORT, 'high');

  const badEnum = await postConfig({ ANTHROPIC_THINKING: 'sometimes' });
  assert.equal(badEnum.status, 400);
  assert.match((badEnum.json.details || []).join(' '), /ANTHROPIC_THINKING/);
  const badCap = await postConfig({ EVAL_SCORING_MAX_TOKENS: '100' });
  assert.equal(badCap.status, 400);
  assert.match((badCap.json.details || []).join(' '), /EVAL_SCORING_MAX_TOKENS/);
  assert.ok(readFileSync(envPath, 'utf8').includes('EVAL_SCORING_MAX_TOKENS=4096'),
    'a rejected write must leave the saved value untouched');

  const cleared = await postConfig({
    EVAL_SCORING_MAX_TOKENS: '', EVAL_RENDER_MAX_TOKENS: '', ANTHROPIC_THINKING: '', ANTHROPIC_EFFORT: '',
  });
  assert.equal(cleared.status, 200);
  const envAfter = readFileSync(envPath, 'utf8');
  for (const k of NEW_KEYS) {
    assert.ok(!new RegExp(`^${k}=`, 'm').test(envAfter), `${k} should be removed from .env`);
    assert.equal(process.env[k], undefined, `${k} should be removed from process.env`);
  }
});
