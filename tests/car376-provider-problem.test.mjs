/**
 * CAR-376 — a rejected LLM provider key must be visible in the UI, not hidden
 * behind a healthy "Live eval" badge or a raw English 502 detail.
 *
 * Server contract:
 *   - auth-class failures (HTTP 401/403 or auth-shaped messages) are recorded
 *     per provider; success clears the record;
 *   - /api/status/providers exposes `providerProblem` for the active provider;
 *   - provider 502 responses carry `{ code: 'provider_auth', provider }`;
 *   - saving a provider key via POST /api/config clears the record.
 *
 * Client contract (static + vm):
 *   - app.js renders the header problem state with Settings/Health links;
 *   - provider-status.js::explainError localizes the failure and keeps raw
 *     detail separate;
 *   - docs-assistant / docs-fab / llm-page-kit use the localized explanation.
 *
 * CI-isolated: CAREER_OPS_ROOT -> mkdtemp before server imports, provider HTTP
 * mocked by host, 127.0.0.1 only, no real network.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { loadAssembledDict, I18N_LANGS } from './helpers/i18n-vm.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(resolve(ROOT, ...p), 'utf8');
const realFetch = globalThis.fetch;
const PROVIDER_KEY_RE = /_API_KEY$|^OLLAMA_BASE_URL$|^LLM_PROVIDER$/;

let server; let baseUrl; let root;
let classifyProviderFailure; let recordProviderFailure; let recordProviderSuccess;
let getProviderProblem; let clearProviderProblems; let providerErrorFields; let PROVIDER_AUTH_CODE;
let sanitizeProviderMessage;
let runActiveProvider;
const savedEnv = {};

before(async () => {
  for (const k of Object.keys(process.env)) {
    if (PROVIDER_KEY_RE.test(k)) { savedEnv[k] = process.env[k]; delete process.env[k]; }
  }
  root = mkdtempSync(resolve(tmpdir(), 'car376-'));
  mkdirSync(resolve(root, 'config'), { recursive: true });
  mkdirSync(resolve(root, 'data'), { recursive: true });
  writeFileSync(resolve(root, 'cv.md'), '# CV\n');
  writeFileSync(resolve(root, 'portals.yml'), 'tracked_companies: []\n');
  process.env.CAREER_OPS_ROOT = root;

  ({ classifyProviderFailure, recordProviderFailure, recordProviderSuccess,
     getProviderProblem, clearProviderProblems, providerErrorFields,
     PROVIDER_AUTH_CODE, sanitizeProviderMessage } = await import('../server/lib/provider-health.mjs'));
  ({ runActiveProvider } = await import('../server/lib/llm-dispatch.mjs'));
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
  globalThis.fetch = realFetch;
  if (server) await new Promise((r) => server.close(r));
  delete process.env.CAREER_OPS_ROOT;
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  try { rmSync(root, { recursive: true, force: true }); } catch {}
});

beforeEach(() => {
  globalThis.fetch = realFetch;
  for (const k of Object.keys(process.env)) if (PROVIDER_KEY_RE.test(k)) delete process.env[k];
  clearProviderProblems();
});

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function stubProvider(host, handler) {
  globalThis.fetch = async (u, o = {}) => {
    if (String(u).includes(host)) return handler(u, o);
    return realFetch(u, o);
  };
}

const OPENROUTER_KEY = 'sk-or-v1-' + 'a'.repeat(40);

// ── server: classification + in-memory problem store ───────────────────────

test('CAR-376 classifyProviderFailure: auth statuses/messages vs ordinary failures', () => {
  assert.equal(classifyProviderFailure({ status: 401, error: 'OpenRouter API: User not found.' }), 'auth');
  // 403 alone is not an auth verdict (providers also use it for moderation).
  assert.equal(classifyProviderFailure({ status: 403, error: 'Forbidden' }), null);
  assert.equal(classifyProviderFailure({ status: 403, error: 'Input was flagged by moderation' }), null);
  assert.equal(classifyProviderFailure({ status: 403, error: 'Anthropic API: invalid x-api-key' }), 'auth');
  assert.equal(classifyProviderFailure({ error: 'Anthropic API: invalid x-api-key' }), 'auth');
  assert.equal(classifyProviderFailure({ error: 'OpenAI API: Incorrect API key provided' }), 'auth');
  assert.equal(classifyProviderFailure({ error: 'Gemini API: API key not valid.' }), 'auth');
  assert.equal(classifyProviderFailure({ error: 'Unauthorized' }), 'auth');
  assert.equal(classifyProviderFailure({ status: 500, error: 'Anthropic API: overloaded_error' }), null);
  assert.equal(classifyProviderFailure({ status: 429, error: 'rate limit exceeded' }), null);
  assert.equal(classifyProviderFailure({ error: 'Anthropic API: authentication_error' }), 'auth');
  assert.equal(classifyProviderFailure({ error: 'DeepSeek API: Authentication Fails' }), 'auth');
  assert.equal(classifyProviderFailure({ error: 'timeout' }), null);
  assert.equal(classifyProviderFailure({ error: 'permission denied' }), null);
  assert.equal(classifyProviderFailure({}), null);
  assert.equal(classifyProviderFailure(), null);
  // A malformed/out-of-range status is ignored, not mistaken for an auth code.
  assert.equal(classifyProviderFailure({ status: 999, error: 'timeout' }), null);
  assert.equal(classifyProviderFailure({ status: 'not-a-code', error: 'timeout' }), null);
});

test('CAR-376 provider-health store records only auth failures; success/clear removes them', () => {
  assert.equal(recordProviderFailure(null, { status: 401, error: 'Unauthorized' }), null);
  assert.equal(recordProviderFailure('openrouter', { status: 500, error: 'boom' }), null);
  assert.equal(getProviderProblem('openrouter'), null);

  const p = recordProviderFailure('openrouter', { status: 401, error: 'OpenRouter API: User not found.' });
  assert.equal(p.provider, 'openrouter');
  assert.equal(p.kind, 'auth');
  assert.equal(p.status, 401);
  assert.equal(p.message, 'OpenRouter API: User not found.');
  assert.match(p.at, /^\d{4}-\d{2}-\d{2}T/);
  assert.deepEqual(getProviderProblem('openrouter'), p);
  assert.equal(getProviderProblem('openai'), null);
  assert.equal(getProviderProblem(null), null);

  // A non-auth failure leaves an existing problem in place (the key is still bad).
  assert.equal(recordProviderFailure('openrouter', { status: 503, error: 'upstream down' }), null);
  assert.equal(getProviderProblem('openrouter').message, 'OpenRouter API: User not found.');

  recordProviderSuccess('openrouter');
  assert.equal(getProviderProblem('openrouter'), null);
  recordProviderSuccess(null);

  // Raw provider diagnostics never carry a credential fragment through the
  // unauthenticated status endpoint.
  const redacted = recordProviderFailure('openai', { status: 401,
    error: 'OpenAI API: Incorrect API key provided: sk-proj-abcdef1234567890. See platform.openai.com' });
  assert.ok(redacted);
  assert.doesNotMatch(redacted.message, /abcdef1234567890/);
  assert.match(redacted.message, /Incorrect API key provided/);
  assert.match(redacted.message, /sk-\*\*\*/);
  assert.equal(getProviderProblem('openai').message, redacted.message);
  clearProviderProblems();

  const samples = [
    ['Bearer sk-proj-abcdef1234567890 failed', /Bearer \*\*\*/, /abcdef1234567890/],
    ['Gemini key AIzaSyD-abcdefghijklmnop rejected', /AIza\*\*\*/, /SyD-abcdefghijklmnop/],
    ['bad api_key=abcdef1234567890', /api_key=\*\*\*/, /abcdef1234567890/],
    ['prefix rk-live-abcdef1234567890 expired', /rk-\*\*\*/, /abcdef1234567890/],
    ['groq gsk_abcdefghijklmnopqrstuvwx rejected', /gsk_\*\*\*/, /abcdefghijklmnopqrstuvwx/],
    ['huggingface hf_AbCdEfGhIjKl rejected', /hf_\*\*\*/, /AbCdEfGhIjKl/],
    ['fireworks fw_abcdefghijklmnopqrstuv12 rejected', /fw_\*\*\*/, /abcdefghijklmnopqrstuv12/],
    ['token=abc123def456 rejected', /token=\*\*\*/, /abc123def456/],
    ['token: AbCdEfGhIjKlMnOp rejected', /token: \*\*\*/, /AbCdEfGhIjKlMnOp/],
    ['api_key=sk_live_abcdefghijklmnop rejected', /api_key=\*\*\*/, /sk_live_abcdefghijklmnop/],
    ['secret: hunter2xyz rejected', /secret: \*\*\*/, /hunter2xyz/],
    ['opaque abcdefghijklmnopqrstuvwxyz123456 rejected', /\*\*\*/, /abcdefghijklmnopqrstuvwxyz123456/],
  ];
  for (const [raw, kept, leaked] of samples) {
    const p = recordProviderFailure('openai', { status: 401, error: raw });
    assert.ok(p, raw);
    assert.match(p.message, kept);
    assert.doesNotMatch(p.message, leaked);
  }
  // Model ids are diagnostics, not secrets — they must survive redaction.
  const modelMessage = sanitizeProviderMessage('claude-3-5-sonnet-20241022 not available for gemini-2.5-flash-preview-05-20; Invalid token: expired_or_revoked; meta_llama_3_1_70b_instruct');
  assert.match(modelMessage, /claude-3-5-sonnet-20241022/);
  assert.match(modelMessage, /gemini-2\.5-flash-preview-05-20/);
  assert.match(modelMessage, /Invalid token: expired_or_revoked/);
  assert.match(modelMessage, /meta_llama_3_1_70b_instruct/);
  assert.match(sanitizeProviderMessage('HF_HUB_ENABLE_HF_TRANSFER is unset'), /HF_HUB_ENABLE_HF_TRANSFER/);
  clearProviderProblems();

  recordProviderFailure('anthropic', { error: 'Anthropic API: invalid x-api-key' });
  assert.ok(getProviderProblem('anthropic'));
  clearProviderProblems();
  assert.equal(getProviderProblem('anthropic'), null);
});

test('CAR-376 providerErrorFields mirrors provider + auth code onto 502 bodies', () => {
  assert.equal(PROVIDER_AUTH_CODE, 'provider_auth');
  assert.deepEqual(providerErrorFields({ mode: 'openrouter', code: 'provider_auth' }), { provider: 'openrouter', code: 'provider_auth' });
  assert.deepEqual(providerErrorFields({ mode: 'openai' }), { provider: 'openai' });
  assert.deepEqual(providerErrorFields({ mode: '' }), {});
  assert.deepEqual(providerErrorFields({ code: 'ENOENT' }), {}, 'non-provider error codes never leak into the provider frame');
  assert.deepEqual(providerErrorFields(null), {});
});

// ── server: dispatch records/clears the provider problem ───────────────────

test('CAR-376 runActiveProvider records a 401 rejection and clears it on success', async () => {
  process.env.OPENROUTER_API_KEY = OPENROUTER_KEY;
  stubProvider('openrouter.ai', () => jsonResponse({ error: { message: 'User not found.' } }, 401));
  const bad = await runActiveProvider('hello');
  assert.equal(bad.mode, 'openrouter');
  assert.match(bad.error, /^OpenRouter API: User not found\.$/);
  assert.equal(bad.code, 'provider_auth');
  const problem = getProviderProblem('openrouter');
  assert.ok(problem, 'the rejected key is recorded');
  assert.equal(problem.kind, 'auth');
  assert.equal(problem.status, 401);
  assert.match(problem.message, /User not found\./);

  stubProvider('openrouter.ai', () => jsonResponse({ choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }] }));
  const good = await runActiveProvider('hello');
  assert.equal(good.mode, 'openrouter');
  assert.equal(good.markdown, 'ok');
  assert.equal(getProviderProblem('openrouter'), null, 'a working call clears the problem');
});

test('CAR-376 runActiveProvider: a non-auth error is not reported as a key problem', async () => {
  process.env.OPENAI_API_KEY = 'sk-' + 'b'.repeat(40);
  stubProvider('api.openai.com', () => jsonResponse({ error: { message: 'server overloaded' } }, 500));
  const r = await runActiveProvider('hi');
  assert.equal(r.mode, 'openai');
  assert.equal(r.code, undefined);
  assert.match(r.error, /server overloaded/);
  assert.equal(getProviderProblem('openai'), null);
});

// ── server: routes expose and clear the problem ────────────────────────────

test('CAR-376 docs-assistant 502 carries code/provider, /api/status/providers exposes providerProblem, success clears it', async () => {
  process.env.OPENROUTER_API_KEY = OPENROUTER_KEY;
  stubProvider('openrouter.ai', () => jsonResponse({ error: { message: 'User not found.' } }, 401));

  let st = await (await fetch(`${baseUrl}/api/status/providers`)).json();
  assert.equal(st.activeProvider, 'openrouter');
  assert.equal(st.providerProblem, null, 'before any real call the key is merely configured');

  const bad = await fetch(`${baseUrl}/api/docs-assistant/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ question: 'How do I scan job portals?', run: true, lang: 'en' }),
  });
  assert.equal(bad.status, 502);
  const badBody = await bad.json();
  assert.equal(badBody.code, 'provider_auth');
  assert.equal(badBody.provider, 'openrouter');
  assert.match(badBody.error, /OpenRouter API: User not found\./);
  assert.ok(Array.isArray(badBody.sections), 'sections still returned for diagnostics/manual fallback');

  st = await (await fetch(`${baseUrl}/api/status/providers`)).json();
  assert.ok(st.providerProblem, 'the header status now reports a problem');
  assert.equal(st.providerProblem.provider, 'openrouter');
  assert.equal(st.providerProblem.kind, 'auth');
  assert.equal(st.providerProblem.status, 401);
  assert.match(st.providerProblem.message, /User not found\./);

  stubProvider('openrouter.ai', () => jsonResponse({ choices: [{ message: { content: 'Open Scan and run it.' }, finish_reason: 'stop' }] }));
  const ok = await fetch(`${baseUrl}/api/docs-assistant/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ question: 'How do I scan job portals?', run: true, lang: 'en' }),
  });
  assert.equal(ok.status, 200);
  st = await (await fetch(`${baseUrl}/api/status/providers`)).json();
  assert.equal(st.providerProblem, null, 'a successful call clears the header problem');
});

test('CAR-376 POST /api/config saving a provider key clears the recorded problem', async () => {
  recordProviderFailure('openrouter', { status: 401, error: 'OpenRouter API: User not found.' });
  assert.ok(getProviderProblem('openrouter'));
  const res = await fetch(`${baseUrl}/api/config`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ OPENROUTER_API_KEY: 'sk-or-v1-' + 'd'.repeat(40) }),
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  assert.equal(getProviderProblem('openrouter'), null);
});

// ── client: explainError localizes and keeps diagnostics separate ──────────

function loadProviderStatus(lang = 'en') {
  const dict = JSON.parse(JSON.stringify(loadAssembledDict()));
  const ctxWindow = {};
  vm.runInNewContext(read('public/js/lib/provider-status.js'), { window: ctxWindow });
  const t = (k, f) => {
    const row = dict[k];
    if (!row) return f ?? k;
    return row[lang] || row.en || f || k;
  };
  return { ProviderStatus: ctxWindow.ProviderStatus, t, dict };
}

test('CAR-376 ProviderStatus.explainError: auth error → localized message, hint, raw detail; other errors → null', () => {
  const { ProviderStatus, t } = loadProviderStatus('en');
  assert.equal(ProviderStatus.explainError(new Error('boom'), t), null);
  // Our own server's 403 (request guard) is not a provider key rejection.
  const guard = new Error('cross-site request refused (POST /api/docs-assistant/ask · HTTP 403)');
  guard.status = 403;
  assert.equal(ProviderStatus.explainError(guard, t), null);
  // A provider moderation 403 is not a rejected key either.
  const moderated = new Error('Input was flagged by moderation (POST /api/docs-assistant/ask · HTTP 403)');
  moderated.status = 403;
  moderated.data = { status: 403, error: 'Input was flagged by moderation' };
  assert.equal(ProviderStatus.explainError(moderated, t), null);

  const err = new Error('OpenRouter API: User not found. (POST /api/docs-assistant/ask · HTTP 502)');
  err.status = 502;
  err.data = { error: 'OpenRouter API: User not found.', code: 'provider_auth', provider: 'openrouter' };
  const ex = ProviderStatus.explainError(err, t);
  assert.ok(ex);
  assert.equal(ex.kind, 'provider_auth');
  assert.equal(ex.provider, 'openrouter');
  assert.equal(ex.message, 'OpenRouter rejected the API key.');
  assert.equal(ex.hint, 'Check the key in Settings → API keys or on the Health page.');
  assert.equal(ex.detail, 'OpenRouter API: User not found.');

  // Raw message shape (older payloads/SSE frames) still resolves the provider.
  const raw = new Error('OpenRouter API: User not found. (POST /api/docs-assistant/ask · HTTP 502)');
  assert.equal(ProviderStatus.explainError(raw, t).message, 'OpenRouter rejected the API key.');

  // No provider label anywhere → generic localized copy.
  const generic = ProviderStatus.explainError(new Error('Incorrect API key provided'), t);
  assert.equal(generic.message, 'The LLM provider rejected the API key.');

  // Russian UI gets Russian copy (not the raw English server detail).
  const ru = loadProviderStatus('ru');
  const exRu = ru.ProviderStatus.explainError(err, ru.t);
  assert.equal(exRu.message, ru.dict['provider.authRejected'].ru.replace('{provider}', 'OpenRouter'));
  assert.match(exRu.message, /[\u0400-\u04FF]/);
  assert.equal(exRu.hint, ru.dict['provider.authHint'].ru);
  assert.equal(exRu.detail, 'OpenRouter API: User not found.');
});

test('CAR-376 ProviderStatus.live() carries the providerProblem for live-eval gating', async () => {
  const dict = JSON.parse(JSON.stringify(loadAssembledDict()));
  const ctxWindow = {};
  vm.runInNewContext(read('public/js/lib/provider-status.js'), { window: ctxWindow });
  const PS = ctxWindow.ProviderStatus;
  ctxWindow.API = { get: async () => ({
    activeProvider: 'openrouter', activeModel: 'x', keysConfigured: ['openrouter'],
    providerProblem: { provider: 'openrouter', kind: 'auth', status: 401, message: 'OpenRouter API: User not found.', at: '2026-12-24T00:00:00.000Z' },
  }) };
  const live = await PS.live();
  assert.equal(live.available, true);
  assert.equal(live.activeProvider, 'openrouter');
  assert.equal(live.problem.provider, 'openrouter');
  ctxWindow.API = { get: async () => { throw new Error('offline'); } };
  const down = await PS.live();
  assert.equal(down.available, false);
  assert.equal(down.problem, null);
  assert.ok(dict['provider.authHint'].en);
});

test('CAR-376 LlmPageKit.postJSON keeps status/data and emits providers-changed on provider_auth', async () => {
  const kitSrc = read('public/js/lib/llm-page-kit.js');
  const kitWindow = { I18n: { t: (k, f) => f ?? k, getLang: () => 'en' } };
  const dispatched = [];
  let nextResponse = { ok: false, status: 502, statusText: 'Bad Gateway', text: async () => JSON.stringify({ error: 'OpenRouter API: User not found.', code: 'provider_auth', provider: 'openrouter' }) };
  const ctx = {
    window: kitWindow,
    document: { dispatchEvent: (ev) => dispatched.push(ev.type) },
    CustomEvent: class { constructor(type) { this.type = type; } },
    fetch: async () => nextResponse,
    AbortController,
    setTimeout,
    clearTimeout,
    UI: { el: () => null },
  };
  vm.runInNewContext(kitSrc, ctx);
  await assert.rejects(
    () => kitWindow.LlmPageKit.postJSON('/api/docs-assistant/ask', { question: 'x' }, undefined),
    (e) => {
      assert.equal(e.status, 502);
      assert.equal(e.data.code, 'provider_auth');
      assert.equal(e.data.provider, 'openrouter');
      assert.match(e.message, /OpenRouter API: User not found\./);
      return true;
    },
  );
  assert.deepEqual(dispatched, ['providers-changed']);

  // A plain 400 never triggers the global provider refresh.
  nextResponse = { ok: false, status: 400, statusText: 'Bad Request', text: async () => JSON.stringify({ error: 'validation failed', details: ['question: required'] }) };
  await assert.rejects(
    () => kitWindow.LlmPageKit.postJSON('/api/docs-assistant/ask', {}, undefined),
    (e) => e.status === 400 && Array.isArray(e.details),
  );
  assert.deepEqual(dispatched, ['providers-changed']);
});

// ── client: static wiring gates ────────────────────────────────────────────

test('CAR-376 header problem state + event refresh wired in app.js', () => {
  const app = read('public/js/app.js');
  assert.match(app, /st\.providerProblem/, 'header renders the provider problem state');
  assert.match(app, /provider\.authRejected/);
  assert.match(app, /provider\.authRejectedGeneric/);
  assert.match(app, /provider\.authHint/);
  assert.match(app, /provider\.authCta/);
  assert.match(app, /provider\.healthCta/);
  assert.match(app, /onboarding-problem/);
  assert.match(app, /addEventListener\('providers-changed'/, 'header refreshes after a key rejection');
  assert.match(app, /#\/config\?tab=api-keys/);
  assert.match(app, /#\/health/);
});

test('CAR-376 docs-assistant, docs-fab and health use the localized explanation', () => {
  const docs = read('public/js/views/docs-assistant.js');
  assert.match(docs, /ProviderStatus\.explainError/);
  assert.match(docs, /explain\.hint/);
  assert.match(docs, /provider\.authCta/);
  assert.match(docs, /provider\.healthCta/);
  assert.match(docs, /toast\.details/);
  const fab = read('public/js/lib/docs-fab.js');
  assert.match(fab, /ProviderStatus\.explainError/);
  assert.match(fab, /explain\.hint/);
  const health = read('public/js/views/health.js');
  assert.match(health, /providerProblem/);
  assert.match(health, /provider\.authRejected/);
  const api = read('public/js/api.js');
  assert.match(api, /provider_auth/, 'API.call refreshes the header on provider_auth');
  assert.match(api, /providers-changed/);
  const kit = read('public/js/lib/llm-page-kit.js');
  assert.match(kit, /err\.status = res\.status/);
  assert.match(kit, /err\.data = data/);
  assert.match(kit, /provider_auth/);
  assert.match(kit, /providers-changed/);
});

test('CAR-376 URL-shaped provider problem links stay CSP-safe (no inline handlers)', () => {
  for (const file of ['public/js/app.js', 'public/js/views/docs-assistant.js', 'public/js/lib/docs-fab.js', 'public/js/views/health.js']) {
    const src = read(file);
    assert.doesNotMatch(src, /\son(?:click|error|load)\s*=/i, `${file}: no inline handlers`);
  }
});

test('CAR-376 client and server auth-message regexes stay identical', () => {
  const extract = (src, name) => {
    const m = src.match(new RegExp(`const ${name} = (\\/.*?\\/i);`));
    return m && m[1];
  };
  const serverRe = extract(read('server/lib/provider-health.mjs'), 'AUTH_ERROR_RE');
  const clientRe = extract(read('public/js/lib/provider-status.js'), 'AUTH_DETAIL_RE');
  assert.ok(serverRe, 'server AUTH_ERROR_RE found');
  assert.ok(clientRe, 'client AUTH_DETAIL_RE found');
  assert.equal(clientRe, serverRe, 'update both auth-message regexes together');
});

test('CAR-376 new i18n keys exist in all 18 locales and keep the {provider} placeholder', () => {
  const dict = loadAssembledDict();
  const keys = ['provider.authRejected', 'provider.authRejectedGeneric', 'provider.authHint', 'provider.authCta', 'provider.healthCta'];
  for (const key of keys) {
    assert.ok(dict[key], `missing ${key}`);
    for (const lang of I18N_LANGS) {
      assert.ok(typeof dict[key][lang] === 'string' && dict[key][lang].length > 0, `${lang} missing ${key}`);
    }
  }
  for (const lang of I18N_LANGS) {
    assert.ok(dict['provider.authRejected'][lang].includes('{provider}'), `${lang} lost {provider}`);
  }
});
