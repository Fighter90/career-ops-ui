/**
 * response-compression.mjs — on-the-fly gzip/brotli for JSON and text
 * responses (CAR-380). The only static compression this app had was the
 * prebuilt SPA bundle; API JSON (e.g. /api/scan-results) shipped raw.
 *
 * Built on node:zlib — no new runtime dependency. Only res.send() bodies
 * above the threshold are compressed; SSE streams (res.write/end) and the
 * streamed bundle are untouched. Best-effort: any compression error falls
 * through to the original uncompressed send.
 */
import { gzipSync, brotliCompressSync, constants as zlibConstants } from 'node:zlib';

export const COMPRESSION_THRESHOLD = 1024;
const COMPRESSIBLE_RE = /^(?:application\/(?:[\w.+-]+\+)?json|application\/(?:javascript|xml)|text\/(?!event-stream)[\w.+-]+|image\/svg\+xml)$/i;

function preferredEncoding(header) {
  if (typeof header !== 'string' || !header.trim()) return null;
  const q = new Map();
  for (const part of header.split(',')) {
    const [rawName, ...params] = part.trim().split(';');
    const name = rawName.trim().toLowerCase();
    if (!name) continue;
    let quality = 1;
    for (const param of params) {
      const m = /^\s*q\s*=\s*([\d.]+)\s*$/i.exec(param);
      if (m) quality = Number(m[1]);
    }
    if (!Number.isFinite(quality) || quality <= 0) continue;
    q.set(name, Math.max(q.get(name) ?? 0, quality));
  }
  const star = q.get('*') ?? 0;
  const br = q.get('br') ?? star;
  const gzip = q.get('gzip') ?? star;
  if (br > 0 && br >= gzip) return 'br';
  if (gzip > 0) return 'gzip';
  return null;
}

function appendVary(existing, value) {
  if (!existing) return value;
  const raw = Array.isArray(existing) ? existing.join(', ') : String(existing);
  const names = raw.split(',').map((s) => s.trim().toLowerCase());
  if (names.includes(value.toLowerCase())) return raw;
  return `${raw}, ${value}`;
}

export function responseCompressionMiddleware({ threshold = COMPRESSION_THRESHOLD } = {}) {
  return function responseCompression(req, res, next) {
    const encoding = preferredEncoding(req.headers['accept-encoding']);
    if (!encoding) return next();
    const originalSend = res.send;
    res.send = function sendCompressed(body) {
      try {
        if (req.method !== 'HEAD' && body != null && res.statusCode !== 204 && res.statusCode !== 304 && !res.getHeader('Content-Encoding')) {
          const type = String(res.getHeader('Content-Type') || '').split(';')[0].trim();
          if (COMPRESSIBLE_RE.test(type)) {
            const buf = Buffer.isBuffer(body) ? body : (typeof body === 'string' ? Buffer.from(body) : null);
            if (buf && buf.length >= threshold) {
              const compressed = encoding === 'br'
                ? brotliCompressSync(buf, {
                    params: {
                      [zlibConstants.BROTLI_PARAM_QUALITY]: 4,
                      [zlibConstants.BROTLI_PARAM_SIZE_HINT]: buf.length,
                    },
                  })
                : gzipSync(buf, { level: 6 });
              if (compressed.length < buf.length) {
                res.setHeader('Content-Encoding', encoding);
                res.setHeader('Vary', appendVary(res.getHeader('Vary'), 'Accept-Encoding'));
                body = compressed;
              }
            }
          }
        }
      } catch { /* compression is best-effort — send the original bytes */ }
      return originalSend.call(this, body);
    };
    next();
  };
}

export const __compression = { preferredEncoding, appendVary };
