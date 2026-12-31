/**
 * CAR-426 — privacy data-flow verification.
 *
 * The owner decision (2026-12-08) allows the phrase "your data is on your
 * computer" only where it is proven: local storage and the Ollama mode.
 * This suite proves the runtime contract on the real `/api/evaluate` path:
 *
 *   1. Ollama mode (LLM_PROVIDER=ollama + OLLAMA_BASE_URL) — the ONLY
 *      outbound request is the loopback call to the configured Ollama
 *      endpoint. No request leaves for a cloud host. The prompt sent to
 *      Ollama does contain the local CV/profile (that is the expected
 *      local processing, not egress); every request is on 127.0.0.1.
 *   2. Cloud-key mode (LLM_PROVIDER=openrouter + OPENROUTER_API_KEY) — the
 *      prompt, including the CV and profile text, is POSTed to the cloud
 *      provider host. This is why the landing/README copy must never say
 *      "your CV never leaves your computer" without naming the mode.
 *   3. Reading local views (CV, profile, dashboard, health) triggers zero
 *      outbound requests.
 *
 * The transport is intercepted by replacing globalThis.fetch with a
 * recorder + canned provider reply; the app's own HTTP server is reached
 * with the saved real fetch. No network, no real provider keys, temp
 * CAREER_OPS_ROOT — CI-isolated.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import {
  twoShapeAnswers,
  scoringFixture,
  renderBodyFixture,
  promptFromOpenAiBody,
} from './helpers/eval-two-step-stub.mjs';

const realFetch = globalThis.fetch;
const ROOT_TAG = 'CAR426';
const CV_MARKER = `${ROOT_TAG}_CV_PRIVATE_MARKER`;
const PROFILE_MARKER = `${ROOT_TAG}_PROFILE_PRIVATE_MARKER`;

// Every provider env var that could make the auto cascade reach a cloud host.
const PROVIDER_ENV = [
  'LLM_PROVIDER',
  'ANTHROPIC_API_KEY', 'GEMINI_API_KEY', 'OPENAI_API_KEY', 'QWEN_API_KEY',
  'OPENROUTER_API_KEY', 'GITHUB_MODELS_API_KEY', 'HERMES_API_KEY', 'HERMES_BASE_URL',
  'DEEPSEEK_API_KEY', 'ZAI_API_KEY', 'MOONSHOT_API_KEY', 'MINIMAX_API_KEY',
  'MISTRAL_API_KEY', 'XAI_API_KEY', 'TOGETHER_API_KEY', 'FIREWORKS_API_KEY',
  'OLLAMA_BASE_URL', 'OLLAMA_API_KEY', 'OLLAMA_MODEL',
  'ARK_API_KEY', 'ARK_CN_API_KEY',
];

const savedEnv = {};
let dir;
let createApp;
let bootedServer;
let baseUrl;
let hasOllamaKey;

const LONG_LINE = 'The candidate meets the requirement with direct platform evidence: owned the service end to end, ran on-call for it, and migrated the stack to the posted tooling. '.repeat(4);
const answers = twoShapeAnswers({
  scoring: scoringFixture({ company: 'Acme', role: 'Engineer', score: 4.0 }),
  body: renderBodyFixture({ line: LONG_LINE }),
});

function clearProviderEnv() {
  for (const k of PROVIDER_ENV) delete process.env[k];
}

function parseSse(text) {
  return String(text || '')
    .split('\n\n')
    .map((chunk) => {
      const event = (chunk.match(/^event: (.+)$/m) || [])[1];
      const data = (chunk.match(/^data: (.+)$/m) || [])[1];
      let parsed = null;
      if (data) { try { parsed = JSON.parse(data); } catch { /* raw */ } }
      return { event, data: parsed };
    })
    .filter((e) => e.event);
}

function installSpy(calls) {
  globalThis.fetch = async (input, opts = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || String(input);
    const headers = opts.headers || {};
    const body = typeof opts.body === 'string' ? opts.body : '';
    const host = (() => { try { return new URL(url).hostname; } catch { return ''; } })();
    calls.push({ url, host, headers, body });
    const prompt = promptFromOpenAiBody(body);
    const content = answers(prompt);
    return new Response(JSON.stringify({
      choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 12, completion_tokens: 6 },
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

async function postEvaluate() {
  const jd = 'Senior Platform Engineer at Acme. Kubernetes, Go and on-call ownership are required for this role. '.repeat(2);
  const res = await realFetch(`${baseUrl}/api/evaluate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jd }),
  });
  const text = await res.text();
  assert.equal(res.status, 200, `evaluate status — ${text.slice(0, 300)}`);
  const events = parseSse(text);
  assert.ok(events.some((e) => e.event === 'done'), `expected a done SSE event, got: ${events.map((e) => e.event).join(',')}`);
  assert.equal(events.some((e) => e.event === 'error'), false, `evaluate errored: ${text.slice(0, 400)}`);
  return events;
}

before(async () => {
  for (const k of PROVIDER_ENV) savedEnv[k] = process.env[k];
  clearProviderEnv();

  dir = mkdtempSync(resolve(tmpdir(), 'car426-privacy-'));
  for (const d of ['config', 'data', 'modes', 'reports', 'jds', 'output']) mkdirSync(resolve(dir, d), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), `# CV\n\n${CV_MARKER} — Platform engineer, Go, Kubernetes.\n`);
  writeFileSync(resolve(dir, 'config', 'profile.yml'), `candidate:\n  full_name: ${PROFILE_MARKER}\n`);
  writeFileSync(resolve(dir, 'config', 'memory.md'), 'Prefer concise answers.\n');
  writeFileSync(resolve(dir, 'config', 'two-pager.yml'), 'loves:\n  - platform work\n');
  writeFileSync(resolve(dir, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# pipeline\n');
  writeFileSync(resolve(dir, 'modes', '_shared.md'), '# shared\n');
  writeFileSync(resolve(dir, 'modes', 'oferta.md'), '# oferta\n');

  process.env.CAREER_OPS_ROOT = dir;
  process.env.EVAL_SCORE_CACHE = '0';
  process.env.LLM_PROVIDER = 'ollama';
  process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434/v1';

  ({ createApp } = await import('../server/index.mjs'));
  ({ hasOllamaKey } = await import('../server/lib/openai.mjs'));
  const app = createApp();
  bootedServer = await new Promise((r) => {
    const s = app.listen(0, '127.0.0.1', () => r(s));
  });
  baseUrl = `http://127.0.0.1:${bootedServer.address().port}`;
});

after(async () => {
  globalThis.fetch = realFetch;
  if (bootedServer) {
    bootedServer.closeAllConnections?.();
    await new Promise((r) => bootedServer.close(r));
  }
  for (const k of PROVIDER_ENV) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  delete process.env.CAREER_OPS_ROOT;
  delete process.env.EVAL_SCORE_CACHE;
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* best-effort */ }
});

test('Ollama mode: the only outbound request goes to loopback Ollama — no cloud egress', async () => {
  clearProviderEnv();
  process.env.LLM_PROVIDER = 'ollama';
  process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434/v1';
  process.env.CAREER_OPS_ROOT = dir;

  const calls = [];
  installSpy(calls);
  try {
    await postEvaluate();
  } finally {
    globalThis.fetch = realFetch;
  }

  assert.ok(calls.length >= 2, `expected scoring + render calls to Ollama, got ${calls.length}`);
  for (const c of calls) {
    assert.equal(c.host, '127.0.0.1', `Ollama mode must not contact a remote host, saw ${c.url}`);
    assert.ok(c.url.startsWith('http://127.0.0.1:11434/v1'), `Ollama endpoint expected, saw ${c.url}`);
  }
  const bodies = calls.map((c) => c.body);
  assert.ok(bodies.some((b) => b.includes(CV_MARKER)), 'the local Ollama prompt carries the CV (processed locally)');
  assert.ok(bodies.some((b) => b.includes(PROFILE_MARKER)), 'the local Ollama prompt carries the profile (processed locally)');
  assert.equal(calls.some((c) => /openrouter\.ai|anthropic\.com|googleapis\.com|openai\.com/i.test(c.host)), false,
    'no cloud AI provider host may be contacted in Ollama mode');
});

test('local reads (CV, profile, dashboard, health) make zero outbound requests', async () => {
  clearProviderEnv();
  process.env.LLM_PROVIDER = 'ollama';
  process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434/v1';
  process.env.CAREER_OPS_ROOT = dir;

  const calls = [];
  installSpy(calls);
  try {
    for (const path of ['/api/cv', '/api/profile', '/api/dashboard', '/api/health', '/api/config']) {
      const res = await realFetch(`${baseUrl}${path}`);
      assert.equal(res.status, 200, `${path} status`);
      await res.text();
    }
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.deepEqual(calls, [], `local views must not call fetch, saw: ${calls.map((c) => c.url).join(', ')}`);
});

test('cloud-key mode (OpenRouter): the prompt with CV + profile is sent to the provider', async () => {
  clearProviderEnv();
  process.env.LLM_PROVIDER = 'openrouter';
  process.env.OPENROUTER_API_KEY = 'sk-or-v1-car426-test-only-key-aaaaaaaaaaaaaaaa';
  process.env.CAREER_OPS_ROOT = dir;

  const calls = [];
  installSpy(calls);
  try {
    await postEvaluate();
  } finally {
    globalThis.fetch = realFetch;
  }

  assert.ok(calls.length >= 2, `expected scoring + render calls, got ${calls.length}`);
  for (const c of calls) {
    assert.equal(c.host, 'openrouter.ai', `cloud mode must go to the provider host, saw ${c.url}`);
    assert.equal(c.url, 'https://openrouter.ai/api/v1/chat/completions');
  }
  const bodies = calls.map((c) => c.body);
  assert.ok(bodies.some((b) => b.includes(CV_MARKER)), 'The CV text is sent to the cloud provider — this is why copy must disclose it');
  assert.ok(bodies.some((b) => b.includes(PROFILE_MARKER)), 'The profile text is sent to the cloud provider');
  assert.ok(calls.every((c) => String(c.headers.Authorization || '').startsWith('Bearer sk-or-v1-')),
    'provider key travels in the Authorization header');
});

test('pinned Ollama wins over a configured cloud key (LLM_PROVIDER=ollama)', async () => {
  clearProviderEnv();
  process.env.LLM_PROVIDER = 'ollama';
  process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434/v1';
  process.env.OPENROUTER_API_KEY = 'sk-or-v1-car426-test-only-key-aaaaaaaaaaaaaaaa';
  process.env.CAREER_OPS_ROOT = dir;

  const calls = [];
  installSpy(calls);
  try {
    await postEvaluate();
  } finally {
    globalThis.fetch = realFetch;
  }

  assert.ok(calls.length >= 2, `expected scoring + render calls to Ollama, got ${calls.length}`);
  for (const c of calls) {
    assert.equal(c.host, '127.0.0.1', `pinned Ollama must not contact a remote host, saw ${c.url}`);
  }
  assert.equal(calls.some((c) => /openrouter\.ai|anthropic\.com|googleapis\.com|openai\.com/i.test(c.host)), false,
    'a configured cloud key must not override an explicit Ollama pin');
});

test('auto order prefers a configured cloud provider over Ollama', async () => {
  clearProviderEnv();
  process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:11434/v1';
  process.env.OPENROUTER_API_KEY = 'sk-or-v1-car426-test-only-key-aaaaaaaaaaaaaaaa';
  process.env.CAREER_OPS_ROOT = dir;

  const calls = [];
  installSpy(calls);
  try {
    await postEvaluate();
  } finally {
    globalThis.fetch = realFetch;
  }

  assert.ok(calls.length >= 2, `expected scoring + render calls, got ${calls.length}`);
  for (const c of calls) {
    assert.equal(c.host, 'openrouter.ai', `auto with cloud + Ollama must use the cloud provider, saw ${c.url}`);
  }
  assert.equal(calls.some((c) => c.host === '127.0.0.1'), false,
    'auto mode must not silently pick Ollama while a cloud provider is configured');
});

test('Ollama is not available unless OLLAMA_BASE_URL is set', () => {
  clearProviderEnv();
  process.env.CAREER_OPS_ROOT = dir;
  try {
    assert.equal(hasOllamaKey(), false, 'Ollama must not look configured without OLLAMA_BASE_URL');
    process.env.OLLAMA_BASE_URL = 'http://localhost:11434/v1';
    assert.equal(hasOllamaKey(), true, 'setting OLLAMA_BASE_URL makes Ollama available');
  } finally {
    delete process.env.OLLAMA_BASE_URL;
  }
});
