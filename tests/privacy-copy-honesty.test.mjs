/**
 * CAR-426 — privacy copy honesty gate.
 *
 * The owner decision (2026-12-08) allows "your data is on your computer" only
 * for local storage and the Ollama mode; with a cloud provider key the prompt
 * (including the CV) is sent to that provider. The runtime proof lives in
 * tests/privacy-ollama-egress.test.mjs; this gate pins the public copy to it:
 *
 *   - the landing hero / FAQ / methodology / meta description no longer claim
 *     the CV never leaves the computer, and name Ollama (the local option) in
 *     all 19 site locales;
 *   - every README carries the privacy section (local files vs AI provider vs
 *     Ollama, Nominatim/map, and the separate cvstart.org website analytics) —
 *     checked with language-neutral tokens (Ollama, Nominatim, cvstart.org).
 *
 * CI-isolated: reads repo files only; no server / network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SITE_I18N = resolve(ROOT, 'site', 'src', 'i18n');

const SITE_LOCALES = [
  'en', 'es', 'fr', 'pt-BR', 'ko', 'ja', 'ru', 'zh-CN', 'zh-TW',
  'pl', 'da', 'ar', 'de', 'it', 'tr', 'hi', 'ta', 'vi',
];

const dict = (loc) => JSON.parse(readFileSync(resolve(SITE_I18N, `${loc}.json`), 'utf8'));

test('every site locale names Ollama in the hero privacy claim (local option)', () => {
  for (const loc of SITE_LOCALES) {
    const d = dict(loc);
    assert.ok(typeof d['hero.privacy'] === 'string' && d['hero.privacy'].length > 0, `${loc} hero.privacy missing`);
    assert.match(d['hero.privacy'], /Ollam/i,
      `${loc} hero.privacy must name the local Ollama option — got: ${d['hero.privacy']}`);
  }
});

test('landing copy no longer promises that the CV never leaves the computer', () => {
  const en = dict('en');
  assert.doesNotMatch(en['hero.privacy'], /never leave your computer/i);
  assert.doesNotMatch(en['faq.a2'], /never leaves your computer/i);
  assert.doesNotMatch(en['method.neverBody'], /everything runs locally on your machine/i);
  assert.match(en['hero.privacy'], /stored on your computer/i);
  assert.match(en['hero.privacy'], /provider you choose/i);
  assert.match(en['faq.a2'], /provider you choose/i);
  assert.match(en['faq.a3'], /provider you configured/i);
  assert.match(en['method.neverBody'], /provider you choose/i);
});

test('every site locale mentions Ollama in the FAQ and methodology privacy copy', () => {
  for (const loc of SITE_LOCALES) {
    const d = dict(loc);
    for (const key of ['faq.a2', 'faq.a3', 'method.neverBody']) {
      assert.ok(typeof d[key] === 'string' && d[key].length > 0, `${loc} ${key} missing`);
      assert.match(d[key], /Ollam/i,
        `${loc} ${key} must name Ollama as the local option — got: ${d[key]}`);
    }
  }
});

test('site meta description drops the absolute "100% local" claim and keeps {adapters}', () => {
  for (const loc of SITE_LOCALES) {
    const d = dict(loc);
    assert.ok(d['meta.desc'].includes('{adapters}'), `${loc} meta.desc lost {adapters}`);
    assert.doesNotMatch(d['meta.desc'], /100\s*%/, `${loc} meta.desc still claims 100% local: ${d['meta.desc']}`);
  }
});

test('EN README carries the verified privacy data-flow section', () => {
  const readme = readFileSync(resolve(ROOT, 'README.md'), 'utf8');
  assert.match(readme, /^## Privacy: what stays on your computer, what goes to an AI provider/m,
    'README.md missing the privacy section heading');
  const section = readme.slice(readme.indexOf('## Privacy: what stays on your computer, what goes to an AI provider'));
  const end = section.indexOf('\n## ', 4);
  const body = end === -1 ? section : section.slice(0, end);
  assert.match(body, /cv\.md/, 'section names the local CV file');
  assert.match(body, /Ollama/, 'section names the local Ollama mode');
  assert.match(body, /AI provider whose key you configured/i, 'section discloses the cloud-provider path');
  assert.match(body, /Nominatim/, 'section names the map geocoder');
  assert.match(body, /cvstart\.org/, 'section distinguishes the cvstart.org website from the app');
});

test('every README carries the privacy section tokens (Ollama, Nominatim, cvstart.org)', () => {
  const readmes = readdirSync(ROOT).filter((f) => /^README(\..+)?\.md$/.test(f));
  assert.ok(readmes.length >= 18, `expected 18 READMEs, found ${readmes.length}`);
  for (const name of readmes) {
    const text = readFileSync(resolve(ROOT, name), 'utf8');
    for (const token of ['Ollama', 'Nominatim', 'cvstart.org']) {
      assert.ok(text.includes(token), `${name} missing privacy-section token ${token}`);
    }
  }
});
