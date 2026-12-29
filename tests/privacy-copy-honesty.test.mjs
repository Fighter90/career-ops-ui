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
 *     all 18 site locales; the local option is qualified (a local Ollama
 *     endpoint, the default 127.0.0.1 bind) and no "100% local" tile remains;
 *   - every README carries the privacy section (local files vs AI provider vs
 *     Ollama, Nominatim/map, and the separate cvstart.org website analytics) —
 *     checked with language-neutral tokens (Ollama, Nominatim, cvstart.org)
 *     and the exact local Ollama contract (OLLAMA_BASE_URL + localhost default).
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
  assert.doesNotMatch(en['faq.a2'], /never leaves? your computer/i);
  assert.doesNotMatch(en['faq.a2'], /never leave your machine/i);
  assert.doesNotMatch(en['method.neverBody'], /everything runs locally on your machine/i);
  assert.doesNotMatch(en['method.neverBody'], /\bno telemetry\b/i);
  assert.doesNotMatch(en['prov.lead'], /fully local/i);
  assert.match(en['hero.privacy'], /stored on your computer/i);
  assert.match(en['hero.privacy'], /provider you choose/i);
  assert.match(en['hero.privacy'], /Ollama selected at a local endpoint/i);
  assert.match(en['faq.a2'], /provider you choose/i);
  assert.match(en['faq.a2'], /Ollama selected at a local endpoint/i);
  assert.match(en['faq.a3'], /provider you configured/i);
  assert.match(en['faq.a3'], /by default/i);
  assert.match(en['method.neverBody'], /provider you choose/i);
  assert.match(en['method.neverBody'], /no app telemetry/i);
  assert.match(en['method.neverBody'], /local Ollama endpoint/i);
  assert.match(en['features.11.desc'], /by default/i);
  assert.match(en['prov.lead'], /local Ollama/i);
});

test('no site locale keeps an absolute Ollama promise ("never leaves")', () => {
  // "never"/absolute-never words in every site locale, plus the CJK phrasings
  // that say "does not leave" without a standalone "never" token.
  const ABSOLUTE = /\bnever\b|никогда|jamais|nunca|nigdy|\bnie\b|\bmai\b|aldrig|أبدًا|لا تغادر|asla|कभी|ஒருபோதும்|không bao giờ|決して|絶対|出ません|出ない|離れません|벗어나|절대|않습니다|不会离开|不會離開|绝不|絕不|从不|從不|永远不|永遠不|不离开|不離開/i;
  for (const loc of SITE_LOCALES) {
    const d = dict(loc);
    for (const key of ['hero.privacy', 'faq.a2']) {
      assert.doesNotMatch(d[key], ABSOLUTE,
        `${loc} ${key} keeps an absolute promise: ${d[key]}`);
    }
  }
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

test('site meta description and stat band drop every absolute "100% local" claim', () => {
  for (const loc of SITE_LOCALES) {
    const d = dict(loc);
    assert.ok(d['meta.desc'].includes('{adapters}'), `${loc} meta.desc lost {adapters}`);
    assert.doesNotMatch(d['meta.desc'], /100\s*%/, `${loc} meta.desc still claims 100% local: ${d['meta.desc']}`);
    for (const [k, v] of Object.entries(d)) {
      assert.doesNotMatch(String(v), /100\s*%/, `${loc} ${k} still claims 100%: ${v}`);
    }
  }
  const stats = readFileSync(resolve(ROOT, 'site', 'src', 'components', 'StatsBar.astro'), 'utf8');
  assert.doesNotMatch(stats, /100\s*%/, 'StatsBar.astro still renders a 100% local tile');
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
  assert.match(body, /AI provider endpoint whose key you configured/i, 'section discloses the cloud-provider path');
  assert.match(body, /Nominatim/, 'section names the map geocoder');
  assert.match(body, /cvstart\.org/, 'section distinguishes the cvstart.org website from the app');
  assert.match(body, /http:\/\/localhost:11434\/v1/, 'section uses the real local Ollama example URL');
  assert.doesNotMatch(body, /127\.0\.0\.1:11434/, 'section must not invent a 127.0.0.1 Ollama default');
  assert.match(body, /LLM_PROVIDER=ollama/, 'section tells the user to pin Ollama explicitly');
  assert.match(body, /by default[^\n]*`?127\.0\.0\.1`?/i, 'section qualifies the 127.0.0.1 bind as the default');
  assert.match(body, /app itself sends no telemetry/i, 'section separates app telemetry from the site');
  assert.doesNotMatch(body, /redacts secrets/i, 'section must not claim secret redaction the activity log does not do');
  assert.match(body, /AI egress is pinned by `tests\/privacy-ollama-egress\.test\.mjs`/,
    'section scopes the test claim to the AI egress path');
});

test('READMEs disclose the scanner target_roles fallback instead of claiming scans send no profile', () => {
  const readmes = readdirSync(ROOT).filter((f) => /^README(\..+)?\.md$/.test(f));
  assert.ok(readmes.length >= 18, `expected 18 READMEs, found ${readmes.length}`);
  for (const name of readmes) {
    const text = readFileSync(resolve(ROOT, name), 'utf8');
    assert.ok(text.includes('target_roles'),
      `${name} must disclose that some scan sources fall back to config/profile.yml target_roles`);
    assert.ok(text.includes('config/profile.yml'),
      `${name} must name config/profile.yml as the target_roles source`);
  }
  const en = readFileSync(resolve(ROOT, 'README.md'), 'utf8');
  const section = en.slice(en.indexOf('## Privacy: what stays on your computer, what goes to an AI provider'));
  const end = section.indexOf('\n## ', 4);
  const body = end === -1 ? section : section.slice(0, end);
  assert.doesNotMatch(body, /Job scans fetch public job boards \(no CV or profile\)/,
    'EN README still claims scans send no profile data');
  assert.match(body, /target_roles/, 'EN README privacy section must name the target_roles fallback');
  assert.match(body, /portals\.yml/, 'EN README privacy section must keep portals.yml as the primary scan query source');
});

test('every README carries the privacy section tokens (Ollama, Nominatim, cvstart.org, local Ollama contract)', () => {
  const readmes = readdirSync(ROOT).filter((f) => /^README(\..+)?\.md$/.test(f));
  assert.ok(readmes.length >= 18, `expected 18 READMEs, found ${readmes.length}`);
  for (const name of readmes) {
    const text = readFileSync(resolve(ROOT, name), 'utf8');
    for (const token of ['Ollama', 'Nominatim', 'cvstart.org', 'http://localhost:11434/v1', 'LLM_PROVIDER=ollama', 'HOST']) {
      assert.ok(text.includes(token), `${name} missing privacy-section token ${token}`);
    }
  }
});
