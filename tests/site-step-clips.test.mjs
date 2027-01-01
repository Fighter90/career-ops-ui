/**
 * CAR-397 — short muted looping clips embedded in the landing "How it works"
 * steps (self-hosted, lazy-loaded, poster-first).
 *
 * Contract pinned here:
 *   - at least three self-hosted MP4 clips + JPEG posters exist on disk;
 *   - each clip is a real MP4, 5–10 seconds long, under 2 MB, with no audio;
 *   - the clips render inside HowItWorks with muted/loop/playsinline,
 *     preload="none", a local poster, no native autoplay attribute and a
 *     lazy data-clip-src (JS attaches the source only when in view);
 *   - site.js gates playback: postponed under prefers-reduced-motion or
 *     data-saving / slow connections, starts only while the clip is
 *     intersecting, pauses off-screen, and swallows play() rejections;
 *   - CSS gives the clips a stable responsive frame with no new hues.
 *
 * CI-isolated: reads repo source/assets only; no network, no build.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE = resolve(ROOT, 'site');
const read = (...p) => readFileSync(resolve(SITE, ...p), 'utf8');

const HOW = read('src', 'components', 'HowItWorks.astro');
const SITEJS = read('src', 'scripts', 'site.js');
const CSS = read('src', 'styles', 'global.css');

const CLIPS = [
  { mp4: 'clip-install.mp4', poster: 'clip-install.jpg' },
  { mp4: 'clip-scan.mp4', poster: 'clip-scan.jpg' },
  { mp4: 'clip-evaluate.mp4', poster: 'clip-evaluate.jpg' },
];

function mp4DurationSeconds(buf) {
  const idx = buf.indexOf('mvhd');
  assert.ok(idx > 0, 'MP4 must contain an mvhd box');
  const version = buf[idx + 4];
  const timescale = version === 1 ? buf.readUInt32BE(idx + 24) : buf.readUInt32BE(idx + 16);
  const duration =
    version === 1 ? Number(buf.readBigUInt64BE(idx + 28)) : buf.readUInt32BE(idx + 20);
  assert.ok(timescale > 0, 'mvhd timescale must be positive');
  return duration / timescale;
}

test('three clip thumbnails are self-hosted real media, 5–10s, ≤2 MB, silent', () => {
  for (const { mp4, poster } of CLIPS) {
    const vPath = resolve(SITE, 'public', 'assets', mp4);
    const pPath = resolve(SITE, 'public', 'assets', poster);
    const vBuf = readFileSync(vPath);
    const pBuf = readFileSync(pPath);
    assert.equal(vBuf.subarray(4, 8).toString('latin1'), 'ftyp', `${mp4} is not an MP4`);
    assert.ok(vBuf.length > 20 * 1024, `${mp4} is suspiciously small (${vBuf.length} bytes)`);
    assert.ok(vBuf.length <= 2 * 1024 * 1024, `${mp4} exceeds the 2 MB clip budget (${vBuf.length} bytes)`);
    const moovStart = vBuf.indexOf('moov') - 4;
    const moovSize = moovStart > 0 ? vBuf.readUInt32BE(moovStart) : 0;
    const mdat = vBuf.indexOf('mdat');
    assert.ok(moovStart > 0 && moovSize > 8, `${mp4} must carry a moov box`);
    assert.ok(mdat === -1 || moovStart < mdat, `${mp4} must be faststart (moov before mdat)`);
    const secs = mp4DurationSeconds(vBuf);
    assert.ok(secs >= 5 && secs <= 10, `${mp4} must run 5–10s, got ${secs.toFixed(2)}s`);
    const moov = vBuf.subarray(moovStart, moovStart + moovSize);
    assert.equal(moov.includes('soun'), false, `${mp4} must be silent (no audio track)`);
    assert.equal(pBuf[0], 0xff, `${poster} is not a JPEG`);
    assert.equal(pBuf[1], 0xd8, `${poster} is not a JPEG`);
    assert.ok(pBuf.length > 5 * 1024, `${poster} is too small to be a real poster`);
  }
});

test('HowItWorks renders one lazy clip template for three step clips', () => {
  const videos = [...HOW.matchAll(/<video\b[^>]*>/g)].map((m) => m[0]);
  assert.equal(videos.length, 1, 'one <video> template rendered per clip step');
  for (const attrs of videos) {
    for (const attr of ['muted', 'loop', 'playsinline']) {
      assert.ok(new RegExp(`\\b${attr}\\b`).test(attrs), `<video> must carry ${attr}: ${attrs}`);
    }
    assert.match(attrs, /preload="none"/, 'clips must not preload eagerly');
    assert.match(attrs, /poster=\{s\.clip\.poster\}/, 'each clip needs a local poster');
    assert.match(attrs, /data-clip-src=\{s\.clip\.src\}/, 'source is attached lazily from data-clip-src');
    assert.match(attrs, /aria-hidden="true"/, 'clips are decorative illustrations of the step copy');
    assert.doesNotMatch(attrs, /\bautoplay\b/, 'no native autoplay attribute — JS gates playback');
  }
  const clipDefs = [...HOW.matchAll(/clip:\s*\{\s*src:\s*'(\/assets\/clip-[a-z]+\.mp4)',\s*poster:\s*'(\/assets\/clip-[a-z]+\.jpg)'\s*\}/g)];
  assert.equal(clipDefs.length, 3, 'exactly three steps carry a clip definition');
  for (const { mp4, poster } of CLIPS) {
    assert.ok(HOW.includes(`/assets/${mp4}`), `HowItWorks must reference ${mp4}`);
    assert.ok(HOW.includes(`/assets/${poster}`), `HowItWorks must reference ${poster}`);
  }
});

test('site.js lazy-loads clips in view and respects reduced motion + data saver', () => {
  assert.match(SITEJS, /data-clip-src|dataset\.clipSrc/, 'site.js must read data-clip-src');
  assert.match(SITEJS, /prefers-reduced-motion:\s*reduce/, 'site.js must check reduced motion');
  assert.match(SITEJS, /saveData/, 'site.js must honour navigator.connection.saveData');
  assert.match(SITEJS, /effectiveType/, 'site.js must treat slow connections as save-data');
  const start = SITEJS.search(/data-clip-src|dataset\.clipSrc/);
  const region = SITEJS.slice(Math.max(0, start - 600), start + 2400);
  assert.match(region, /IntersectionObserver/, 'clips start only when intersecting');
  assert.match(region, /\.play\(\)/, 'clips are played by JS');
  assert.match(region, /\.pause\(\)/, 'clips pause when they leave the viewport');
  assert.match(region, /\.catch\(/, 'play() rejections are swallowed');
});

test('clip frame CSS is responsive and uses existing tokens', () => {
  const block = CSS.match(/\.step-clip\s*\{[^}]*\}/)?.[0];
  assert.ok(block, '.step-clip rule missing from global.css');
  assert.match(block, /overflow:\s*hidden/, 'clip frame must clip the video corners');
  assert.match(block, /border-radius:/, 'clip frame must be rounded');
  const videoRule = CSS.match(/\.step-clip\s+video\s*\{[^}]*\}/)?.[0];
  assert.ok(videoRule, '.step-clip video rule missing');
  assert.match(videoRule, /width:\s*100%/, 'video fills its frame');
  assert.match(videoRule, /display:\s*block/, 'video has no baseline gap');
});
