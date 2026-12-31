/**
 * CAR-431 — client views render localized provider errors and refresh the
 * header on a rejected key, and the Hindi provider labels use Hindi UI terms.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAssembledDict } from './helpers/i18n-vm.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(resolve(ROOT, ...p), 'utf8');

test('CAR-431 evaluate.js localizes provider errors and refreshes the header', () => {
  const src = read('public', 'js', 'views', 'evaluate.js');
  assert.match(src, /ProviderStatus\.explainError/);
  assert.match(src, /explain\.message/);
  assert.match(src, /explain\.hint/);
  assert.match(src, /explain\.detail/);
  assert.match(src, /provider\.authCta/);
  assert.match(src, /provider\.healthCta/);
  assert.match(src, /toast\.details/);
  assert.match(src, /err\.data = data/, 'the SSE error frame payload is kept on the thrown error');
  assert.match(src, /document\.dispatchEvent\(new CustomEvent\('providers-changed'\)\)/);
  assert.doesNotMatch(src, /\son(?:click|error|load)\s*=/i, 'no inline handlers');
});

test('CAR-431 auto-pipeline.js localizes provider errors and refreshes the header', () => {
  const src = read('public', 'js', 'lib', 'auto-pipeline.js');
  assert.match(src, /ProviderStatus\.explainError/);
  assert.match(src, /explain\.message/);
  assert.match(src, /explain\.hint/);
  assert.match(src, /explain\.detail/);
  assert.match(src, /provider\.authCta/);
  assert.match(src, /provider\.healthCta/);
  assert.match(src, /toast\.details/);
  assert.match(src, /renderError\(data\.step, data\.message, data\)/);
  assert.match(src, /document\.dispatchEvent\(new CustomEvent\('providers-changed'\)\)/);
  assert.doesNotMatch(src, /\son(?:click|error|load)\s*=/i, 'no inline handlers');
});

test('CAR-431 orientation.js localizes provider errors like docs-assistant', () => {
  const src = read('public', 'js', 'views', 'orientation.js');
  assert.match(src, /ProviderStatus\.explainError/);
  assert.match(src, /explain\.message/);
  assert.match(src, /explain\.hint/);
  assert.match(src, /explain\.detail/);
  assert.match(src, /provider\.authCta/);
  assert.match(src, /provider\.healthCta/);
  assert.match(src, /toast\.details/);
  assert.doesNotMatch(src, /\son(?:click|error|load)\s*=/i, 'no inline handlers');
});

test('CAR-431 Hindi provider labels use the Hindi Settings/Health labels', () => {
  const dict = loadAssembledDict();
  const settings = dict['nav.config'].hi;
  const health = dict['health.title'].hi;
  assert.equal(settings, 'ऐप सेटिंग्स');
  assert.equal(health, 'स्वास्थ्य');
  for (const key of ['provider.authHint', 'provider.authCta', 'provider.healthCta']) {
    const v = dict[key].hi;
    assert.ok(v && typeof v === 'string', `${key} missing hi value`);
    assert.doesNotMatch(v, /\bSettings\b|\bHealth\b/, `${key}.hi still carries English labels: ${v}`);
  }
  assert.ok(dict['provider.authHint'].hi.includes(settings), 'authHint names ऐप सेटिंग्स');
  assert.ok(dict['provider.authHint'].hi.includes(health), 'authHint names स्वास्थ्य');
  assert.ok(dict['provider.authCta'].hi.includes(settings), 'authCta names ऐप सेटिंग्स');
  assert.ok(dict['provider.healthCta'].hi.includes(health), 'healthCta names स्वास्थ्य');
});
