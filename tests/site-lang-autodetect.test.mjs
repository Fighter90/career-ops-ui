/**
 * CAR-396 — first visit to cvstart.org auto-detects the browser language.
 *
 * The root `/` (default English) redirects a first-time visitor whose browser
 * prefers a supported locale to that locale's home (`/ru/`), stores the
 * auto/made choice so a manual English selection is never overridden later,
 * and leaves crawlers on the canonical English URL (SEO). Non-root pages keep
 * the existing suggestion banner.
 *
 * CI-isolated: the language-banner IIFE is evaluated in a node:vm with DOM /
 * navigator / localStorage / location stubs — no browser, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_JS = resolve(ROOT, 'site/src/scripts/site.js');
const SOURCE = readFileSync(SITE_JS, 'utf8');
const START = SOURCE.indexOf('/* --------------------------------------------------------- language banner */');
const END = SOURCE.indexOf('/* ------------------------------------------------------- live GitHub stars */');
const BANNER_SNIPPET = SOURCE.slice(START, END);

const LOCALES = [
  { code: 'en', slug: '', endonym: 'English', flag: '🇬🇧', path: '/' },
  { code: 'ru', slug: 'ru', endonym: 'Русский', flag: '🇷🇺', path: '/ru/' },
  { code: 'de', slug: 'de', endonym: 'Deutsch', flag: '🇩🇪', path: '/de/' },
  { code: 'zh-CN', slug: 'zh-cn', endonym: '简体中文', flag: '🇨🇳', path: '/zh-cn/' },
  { code: 'zh-TW', slug: 'zh-tw', endonym: '繁體中文', flag: '🇹🇼', path: '/zh-tw/' },
];

function runBanner({
  pathname = '/',
  locale = 'en',
  languages = ['en-US'],
  stored = null,
  userAgent = 'Mozilla/5.0 (Macintosh)',
  webdriver = false,
  throwStorage = false,
} = {}) {
  assert.ok(START >= 0 && END > START, 'language banner block must exist in site.js');
  const store = new Map();
  if (stored !== null) store.set('cvstart-lang', stored);
  const redirects = [];
  const elements = new Map();
  const el = (id) => {
    if (!elements.has(id)) {
      elements.set(id, {
        id,
        textContent: '',
        href: '',
        handlers: {},
        addEventListener(type, fn) { this.handlers[type] = fn; },
      });
    }
    return elements.get(id);
  };
  const banner = {
    dataset: { locales: JSON.stringify(LOCALES), text: 'Open {lang}' },
    hidden: true,
    querySelector(sel) { return el(sel); },
  };
  const document = {
    documentElement: { dataset: { locale } },
    getElementById(id) { return id === 'lang-banner' ? banner : null; },
  };
  const navigator = { languages, language: languages[0], userAgent, webdriver };
  const localStorage = {
    getItem(k) {
      if (throwStorage) throw new Error('blocked');
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (throwStorage) throw new Error('blocked');
      store.set(k, String(v));
    },
  };
  const window = { location: { pathname, replace(url) { redirects.push(url); } } };
  const ctx = createContext({ window, document, navigator, localStorage, console });
  runInContext(BANNER_SNIPPET, ctx);
  return {
    redirects,
    get stored() { return store.has('cvstart-lang') ? store.get('cvstart-lang') : null; },
    bannerHidden: banner.hidden,
    bannerText: el('#lang-banner-text').textContent,
    linkHref: el('#lang-banner-link').href,
    linkClick: () => el('#lang-banner-link').handlers.click?.(),
    dismissClick: () => el('#lang-banner-dismiss').handlers.click?.(),
  };
}

test('CAR-396: first root visit with Russian browser redirects to /ru/ and remembers it', () => {
  const r = runBanner({ languages: ['ru-RU', 'ru', 'en-US'] });
  assert.deepEqual(r.redirects, ['/ru/']);
  assert.equal(r.stored, 'ru');
  assert.equal(r.bannerHidden, true, 'no banner when redirecting');
});

test('CAR-396: manual English choice is never overridden on later root visits', () => {
  const r = runBanner({ languages: ['ru-RU', 'ru'], stored: 'en' });
  assert.deepEqual(r.redirects, []);
  assert.equal(r.bannerHidden, true);
});

test('CAR-396: manual non-English choice is honoured on the root; explicit locale URL is left alone', () => {
  const root = runBanner({ languages: ['en-US'], stored: 'ru' });
  assert.deepEqual(root.redirects, ['/ru/']);
  const explicit = runBanner({ pathname: '/ru/', locale: 'ru', languages: ['de-DE'] });
  assert.deepEqual(explicit.redirects, [], 'an explicit localized URL must never redirect');
});

test('CAR-396: crawlers and webdriver sessions keep the canonical English root', () => {
  for (const opts of [
    { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' },
    { userAgent: 'Mozilla/5.0 (compatible; bingbot/2.0)' },
    { webdriver: true },
  ]) {
    const r = runBanner({ languages: ['ru-RU'], ...opts });
    assert.deepEqual(r.redirects, [], JSON.stringify(opts));
  }
});

test('CAR-396: non-root pages keep the suggestion banner and never redirect', () => {
  const ruCurrent = runBanner({ pathname: '/ru/', locale: 'ru', languages: ['ru-RU'] });
  assert.deepEqual(ruCurrent.redirects, []);
  assert.equal(ruCurrent.bannerHidden, true, 'same language → no banner');

  const deSuggestion = runBanner({ pathname: '/methodology/', locale: 'en', languages: ['de-DE'] });
  assert.deepEqual(deSuggestion.redirects, []);
  assert.equal(deSuggestion.bannerHidden, false);
  assert.equal(deSuggestion.linkHref, '/de/');
  assert.match(deSuggestion.bannerText, /Deutsch/);
});

test('CAR-396: accept-language variants resolve (zh-TW → /zh-tw/, fallback unsupported stays put)', () => {
  const tw = runBanner({ languages: ['zh-Hant-TW'] });
  assert.deepEqual(tw.redirects, ['/zh-tw/']);
  const unsupported = runBanner({ languages: ['uk-UA'] });
  assert.deepEqual(unsupported.redirects, []);
  assert.equal(unsupported.bannerHidden, true);
});

test('CAR-396: banner link and dismiss remember the choice; blocked storage still allows first-visit redirect', () => {
  const shown = runBanner({ pathname: '/help/', locale: 'en', languages: ['ru-RU'] });
  shown.linkClick();
  assert.equal(shown.stored, 'ru');
  const dismissed = runBanner({ pathname: '/help/', locale: 'en', languages: ['ru-RU'] });
  dismissed.dismissClick();
  assert.equal(dismissed.stored, 'en');
  const blocked = runBanner({ languages: ['ru-RU'], throwStorage: true });
  assert.deepEqual(blocked.redirects, ['/ru/'], 'private mode still gets the first-visit redirect');
});
