/**
 * CAR-431 — structured provider errors ride the eval/auto-pipeline SSE error
 * frames and the orientation 502 body.
 *
 * eval-two-step used to collapse runActiveProvider's { error, code, mode }
 * into a plain Error, so the SSE error frame only carried { message, step }.
 * The client could not localize the rejected key or refresh the header.
 *
 * Contract pinned here:
 *   - POST /api/evaluate (SSE error frame) carries `step`, `code` and
 *     `provider` for a rejected provider key;
 *   - POST /api/auto-pipeline (SSE error frame) carries `step`, `code` and
 *     `provider` on the evaluate step;
 *   - POST /api/orientation/generate (502 JSON) carries `provider` and
 *     `code`;
 *   - the rejection is recorded in /api/status/providers providerProblem.
 *
 * CI-isolated: mkdtemp CAREER_OPS_ROOT, provider HTTP mocked at the host
 * boundary, safe-fetch transport + DNS stubbed, server on 127.0.0.1 only.
 */
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { promises as dns } from 'node:dns';

const PROVIDER_KEY_RE = /_API_KEY$|_TOKEN$|^OLLAMA_BASE_URL$|^LLM_PROVIDER$/;
const realFetch = globalThis.fetch;
const realLookup = dns.lookup;
const savedEnv = {};
const savedCareerOpsRoot = process.env.CAREER_OPS_ROOT;
let server;
let baseUrl;
let root;
let restoreTransport = null;
let clearProviderProblems;

before(async () => {
  for (const k of Object.keys(process.env)) {
    if (PROVIDER_KEY_RE.test(k)) { savedEnv[k] = process.env[k]; delete process.env[k]; }
  }
  savedEnv.LLM_RATE_LIMIT = process.env.LLM_RATE_LIMIT;
  process.env.LLM_RATE_LIMIT = '1000/60s';
  root = mkdtempSync(resolve(tmpdir(), 'car431-'));
  for (const d of ['config', 'data', 'modes', 'output', 'reports']) mkdirSync(resolve(root, d), { recursive: true });
  writeFileSync(resolve(root, 'cv.md'), '# CV\nSenior backend engineer.\n');
  writeFileSync(resolve(root, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(root, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(root, 'data', 'applications.md'), '');
  for (const m of ['_shared', 'oferta']) writeFileSync(resolve(root, 'modes', `${m}.md`), `# ${m}\n`);
  process.env.CAREER_OPS_ROOT = root;

  ({ clearProviderProblems } = await import('../server/lib/provider-health.mjs'));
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
  dns.lookup = realLookup;
  if (restoreTransport) restoreTransport();
  if (server) await new Promise((r) => server.close(r));
  for (const k of Object.keys(process.env)) {
    if (PROVIDER_KEY_RE.test(k)) delete process.env[k];
  }
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  if (savedCareerOpsRoot === undefined) delete process.env.CAREER_OPS_ROOT;
  else process.env.CAREER_OPS_ROOT = savedCareerOpsRoot;
  try { rmSync(root, { recursive: true, force: true }); } catch {}
});

beforeEach(() => {
  globalThis.fetch = realFetch;
  dns.lookup = realLookup;
  if (restoreTransport) { restoreTransport(); restoreTransport = null; }
  for (const k of Object.keys(process.env)) if (PROVIDER_KEY_RE.test(k)) delete process.env[k];
  clearProviderProblems();
});

const OPENROUTER_KEY = 'sk-or-v1-' + 'a'.repeat(40);
const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function stubProvider(host, handler) {
  globalThis.fetch = async (u, o = {}) => {
    if (String(u).includes(host)) return handler(u, o);
    return realFetch(u, o);
  };
}

function sseEvents(text) {
  return text.split('\n\n').filter(Boolean).map((b) => ({
    event: (b.match(/^event: (.+)$/m) || [])[1],
    data: JSON.parse((b.match(/^data: (.+)$/m) || [, 'null'])[1]),
  }));
}

const JOB_URL = 'https://jobs.example.com/acme/42';
const JOB_HTML = '<html><body><h1>Platform Engineer at Acme</h1><p>'
  + 'We build distributed systems in Go. '.repeat(10) + '</p></body></html>';

test('CAR-431 /api/evaluate SSE error frame preserves code/provider for a rejected key', async () => {
  process.env.OPENROUTER_API_KEY = OPENROUTER_KEY;
  stubProvider('openrouter.ai', () => jsonResponse({ error: { message: 'User not found.' } }, 401));
  const res = await fetch(`${baseUrl}/api/evaluate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jd: 'Senior Platform Engineer at Acme. Kubernetes, Go, on-call. '.repeat(3) }),
  });
  assert.equal(res.status, 200);
  const events = sseEvents(await res.text());
  const err = events.find((e) => e.event === 'error');
  assert.ok(err, `expected an SSE error frame: ${JSON.stringify(events)}`);
  assert.equal(err.data.step, 'scoring');
  assert.match(err.data.message, /scoring step failed/);
  assert.equal(err.data.code, 'provider_auth');
  assert.equal(err.data.provider, 'openrouter');
  assert.ok(!events.some((e) => e.event === 'done'), 'no done frame after a provider failure');

  const st = await (await fetch(`${baseUrl}/api/status/providers`)).json();
  assert.equal(st.providerProblem?.provider, 'openrouter');
  assert.equal(st.providerProblem?.kind, 'auth');
});

test('CAR-431 /api/auto-pipeline SSE error frame preserves code/provider on the evaluate step', async () => {
  process.env.OPENROUTER_API_KEY = OPENROUTER_KEY;
  const { _setTransport } = await import('../server/lib/safe-fetch.mjs');
  dns.lookup = async () => ({ address: '93.184.216.34', family: 4 });
  restoreTransport = _setTransport(async () => ({
    status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from(JOB_HTML),
  }));
  stubProvider('openrouter.ai', () => jsonResponse({ error: { message: 'User not found.' } }, 401));
  const res = await fetch(`${baseUrl}/api/auto-pipeline`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: JOB_URL }),
  });
  assert.equal(res.status, 200);
  const events = sseEvents(await res.text());
  const err = events.find((e) => e.event === 'error');
  assert.ok(err, `expected an SSE error frame: ${JSON.stringify(events.map((e) => [e.event, e.data]))}`);
  assert.equal(err.data.step, 'evaluate');
  assert.match(err.data.message, /scoring step failed/);
  assert.equal(err.data.code, 'provider_auth');
  assert.equal(err.data.provider, 'openrouter');
  assert.ok(!events.some((e) => e.event === 'done'), 'no done frame after a provider failure');
});

test('CAR-431 /api/orientation/generate 502 body preserves code/provider for a rejected key', async () => {
  process.env.OPENROUTER_API_KEY = OPENROUTER_KEY;
  stubProvider('openrouter.ai', () => jsonResponse({ error: { message: 'User not found.' } }, 401));
  const res = await fetch(`${baseUrl}/api/orientation/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ run: true, lang: 'en' }),
  });
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.equal(body.code, 'provider_auth');
  assert.equal(body.provider, 'openrouter');
  assert.match(body.error, /OpenRouter API: User not found\./);
});
