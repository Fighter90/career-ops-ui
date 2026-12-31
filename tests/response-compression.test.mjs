/**
 * CAR-380 — HTTP response compression (gzip/br) for JSON/text API responses.
 * CI-isolated: mkdtemp CAREER_OPS_ROOT + in-process server on 127.0.0.1:0;
 * raw node:http requests inspect the wire bytes (fetch would auto-decompress).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';

let server, port, dir;

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'compress-'));
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# CV\n');
  writeFileSync(resolve(dir, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(dir, 'data', 'applications.md'), '');
  const row = {
    company: 'Acme', title: 'Senior Backend Engineer', location: 'Berlin, Germany',
    source: 'greenhouse', url: 'https://x/1', description: 'word '.repeat(800),
  };
  writeFileSync(resolve(dir, 'data', 'last-scan.json'), JSON.stringify({
    en: { kind: 'en', when: '2026-10-08T10:00:00Z', fresh: [row], filtered: [row] }, ru: null,
  }));
  process.env.CAREER_OPS_ROOT = dir;
  const { createApp } = await import('../server/index.mjs');
  const app = createApp();
  await new Promise((r) => { server = app.listen(0, '127.0.0.1', () => { port = server.address().port; r(); }); });
});

after(async () => {
  if (server) { server.closeAllConnections?.(); await new Promise((r) => server.close(r)); }
  delete process.env.CAREER_OPS_ROOT;
});

function rawGet(path, headers = {}) {
  return new Promise((resolveP, rejectP) => {
    const req = http.request({ host: '127.0.0.1', port, path, method: 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolveP({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', rejectP);
    req.end();
  });
}

test('gzip and br are negotiated for JSON above the threshold', async () => {
  const plain = await rawGet('/api/scan-results?page=1&size=1');
  assert.equal(plain.headers['content-encoding'], undefined, 'no Accept-Encoding → identity');
  assert.ok(plain.body.length > 1024, 'fixture response is above the compression threshold');

  const gz = await rawGet('/api/scan-results?page=1&size=1', { 'Accept-Encoding': 'gzip, deflate' });
  assert.equal(gz.headers['content-encoding'], 'gzip');
  assert.match(String(gz.headers.vary || ''), /Accept-Encoding/i);
  assert.ok(gz.body.length < plain.body.length, 'gzip body is smaller');
  assert.deepEqual(JSON.parse(gunzipSync(gz.body).toString('utf8')), JSON.parse(plain.body.toString('utf8')));

  const br = await rawGet('/api/scan-results?page=1&size=1', { 'Accept-Encoding': 'gzip, deflate, br' });
  assert.equal(br.headers['content-encoding'], 'br', 'br is preferred when accepted');
  assert.ok(br.body.length < plain.body.length, 'brotli body is smaller');
  assert.deepEqual(JSON.parse(brotliDecompressSync(br.body).toString('utf8')), JSON.parse(plain.body.toString('utf8')));

  const qzero = await rawGet('/api/scan-results?page=1&size=1', { 'Accept-Encoding': 'gzip;q=0, br;q=0' });
  assert.equal(qzero.headers['content-encoding'], undefined, 'q=0 disables the encoding');
});

test('small responses are left uncompressed', async () => {
  const plain = await rawGet('/api/scan-results/aggregates?scope=fresh');
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.ok(plain.body.length < 1024, `expected a small fixture payload (got ${plain.body.length})`);
  const r = await rawGet('/api/scan-results/aggregates?scope=fresh', { 'Accept-Encoding': 'gzip, br' });
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-encoding'], undefined);
});

test('legacy bare snapshot compresses too', async () => {
  const gz = await rawGet('/api/scan-results', { 'Accept-Encoding': 'gzip' });
  assert.equal(gz.headers['content-encoding'], 'gzip');
  assert.ok(JSON.parse(gunzipSync(gz.body).toString('utf8')).en, 'decompresses to the snapshot');
});
