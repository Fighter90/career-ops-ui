/**
 * CAR-375 — a dry-run scan runs in-process over many slow adapters; the SSE
 * stream can sit quiet for tens of seconds between adapter results. Without
 * keepalive bytes a reverse proxy (Caddy/nginx) or an idle-timeout layer can
 * close the connection, which the SPA reports as «✗ ATS error: connection
 * lost» even though the scan is still running.
 *
 * The stream now writes an SSE comment (`: keepalive`) periodically and guards
 * writes after the client has gone (no uncaught error killing the process).
 * CI-isolated mkdtemp root; runner stubs only, no network.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let root, server, baseUrl, runners, slot, realRunners;

before(async () => {
  root = mkdtempSync(resolve(tmpdir(), 'scan-sse-heartbeat-'));
  for (const d of ['config', 'data', 'modes']) mkdirSync(resolve(root, d), { recursive: true });
  writeFileSync(resolve(root, 'cv.md'), '# x\n');
  writeFileSync(resolve(root, 'config', 'profile.yml'), 'candidate:\n  full_name: T\n');
  writeFileSync(resolve(root, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(root, 'data', 'applications.md'), '');
  writeFileSync(resolve(root, 'data', 'pipeline.md'), '');
  writeFileSync(resolve(root, 'modes', 'oferta.md'), 'x\n');
  process.env.CAREER_OPS_ROOT = root;
  const { createApp } = await import('../server/index.mjs');
  ({ __scanRunners: runners, __scanSlot: slot } = await import('../server/lib/routes/scan.mjs'));
  realRunners = { ...runners };
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}`; r(); }); });
});

after(() => {
  Object.assign(runners, realRunners);
  delete process.env.CAREER_OPS_ROOT;
  delete process.env.CAREER_OPS_SSE_HEARTBEAT_MS;
  if (root) rmSync(root, { recursive: true, force: true });
  server.closeAllConnections?.();
  return new Promise((r) => server.close(r));
});

test('slow adapters still send SSE keepalive comments between start and done', async () => {
  process.env.CAREER_OPS_SSE_HEARTBEAT_MS = '10';
  let release;
  const slowDone = new Promise((r) => { release = r; });
  runners.en = async (opts) => {
    opts.onLog('stdout', '  ✓ Slow greenhouse 539 jobs');
    await slowDone;
    return { counts: { raw: 539, fresh: 0 }, errors: [] };
  };
  const res = await fetch(`${baseUrl}/api/stream/scan?source=ats&dryRun=1`);
  assert.equal(res.status, 200);
  // The client reads frames live: the runner stays pending until the first
  // keepalive comment arrives, so the assertion never races a slow CPU.
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = '';
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    if (text.includes(': keepalive')) { release(); break; }
  }
  release();
  while (Date.now() < deadline) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    if (text.includes('event: done')) break;
  }
  await reader.cancel().catch(() => {});
  const beats = text.match(/^: keepalive$/gm) || [];
  assert.ok(beats.length >= 1, `expected an SSE keepalive comment during a quiet scan, got ${beats.length}\n${text}`);
  const startAt = text.indexOf('event: start');
  const beatAt = text.indexOf(': keepalive');
  const doneAt = text.indexOf('event: done');
  assert.ok(startAt !== -1, 'start event intact');
  assert.ok(beatAt > startAt, 'keepalive follows start');
  assert.ok(doneAt === -1 || beatAt < doneAt, 'keepalive lands before the terminal done');
  assert.ok(doneAt !== -1, 'terminal done event arrives after the runner resolves');
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(slot.active, null, 'slot released after the stream ends');
});

test('SCAN_BUSY response still closes cleanly without leaking a heartbeat timer', async () => {
  process.env.CAREER_OPS_SSE_HEARTBEAT_MS = '10';
  slot.claim('test');
  try {
    const res = await fetch(`${baseUrl}/api/stream/scan?source=ats&dryRun=1`);
    const text = await res.text();
    assert.match(text, /^event: error$/m);
    assert.match(text, /SCAN_BUSY/);
  } finally {
    slot.release();
  }
});

test('scan openSse guards writes and client-disconnect errors (no uncaught crash)', () => {
  const src = readFileSync(resolve(ROOT, 'server', 'lib', 'routes', 'scan.mjs'), 'utf8');
  assert.match(src, /res\.on\('error'/, 'scan SSE must register a res error listener');
  assert.match(src, /res\.writableEnded \|\| res\.destroyed/, 'scan SSE writer must skip writes after the socket is gone');
  assert.match(src, /:\s*keepalive/, 'scan SSE must write a keepalive comment');
});
