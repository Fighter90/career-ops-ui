/**
 * public/js/lib/score-tone.js — 4-tier fit-score tone (parent web/ port #3,
 * v1.128.0). Loads the browser global the same way the other pure-client-lib
 * tests do (new Function(window, src)) — CI-isolated, no DOM.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let ScoreTone;

before(() => {
  const win = {};
  const src = readFileSync(resolve(ROOT, 'public/js/lib/score-tone.js'), 'utf8');
  new Function('window', src)(win);
  ScoreTone = win.ScoreTone;
});

test('scoreNum: first number from strings/numbers, NaN otherwise', () => {
  assert.equal(ScoreTone.scoreNum('4.1/5'), 4.1);
  assert.equal(ScoreTone.scoreNum('3.0'), 3.0);
  assert.equal(ScoreTone.scoreNum(4.2), 4.2);
  assert.ok(Number.isNaN(ScoreTone.scoreNum('B+')));
  assert.ok(Number.isNaN(ScoreTone.scoreNum('')));
  assert.ok(Number.isNaN(ScoreTone.scoreNum(null)));
});

test('scoreTone: four numeric tiers at 4.2 / 3.8 / 3.0', () => {
  assert.equal(ScoreTone.scoreTone(4.8), 'good');
  assert.equal(ScoreTone.scoreTone(4.2), 'good');
  assert.equal(ScoreTone.scoreTone(4.0), 'warn');
  assert.equal(ScoreTone.scoreTone(3.8), 'warn');
  assert.equal(ScoreTone.scoreTone(3.4), 'muted');
  assert.equal(ScoreTone.scoreTone(3.0), 'muted');
  assert.equal(ScoreTone.scoreTone(2.9), 'bad');
  assert.equal(ScoreTone.scoreTone('4.3/5'), 'good');
});

test('scoreTone: letter-grade fallback when unparsable', () => {
  assert.equal(ScoreTone.scoreTone('A-'), 'good');
  assert.equal(ScoreTone.scoreTone('B'), 'warn');
  assert.equal(ScoreTone.scoreTone('C+'), 'muted');
  assert.equal(ScoreTone.scoreTone('D'), 'bad');
  assert.equal(ScoreTone.scoreTone('F'), 'bad');
});

test('scoreTone: a not-yet-scored row is neutral (muted), never red', () => {
  // A pending/unevaluated row (no score) must not render red — it reads muted.
  assert.equal(ScoreTone.scoreTone(''), 'muted');
  assert.equal(ScoreTone.scoreTone('   '), 'muted');
  assert.equal(ScoreTone.scoreTone(null), 'muted');
  assert.equal(ScoreTone.scoreTone(undefined), 'muted');
  assert.equal(ScoreTone.scoreClass(''), 'score-muted');
});

test('scoreClass: maps tone → tracker CSS class (4 tiers)', () => {
  assert.equal(ScoreTone.scoreClass(4.5), 'score-high');
  assert.equal(ScoreTone.scoreClass(3.9), 'score-mid');
  assert.equal(ScoreTone.scoreClass(3.2), 'score-muted');
  assert.equal(ScoreTone.scoreClass(2.0), 'score-low');
});

// v1.243.0 — placeholder sentinels ("—", "N/A", "TBD") are not grades: the
// first-char fallback read "—" as bad (nothing ≥ A) and coloured an
// unevaluated row red. The grade fallback now requires an actual A–F
// letter grade; anything else stays neutral.

test('scoreTone: placeholder sentinels stay neutral (muted), never red', () => {
  for (const sentinel of ['—', '–', 'N/A', 'TBD', 'Pending', 'n/a']) {
    assert.equal(ScoreTone.scoreTone(sentinel), 'muted', sentinel);
    assert.equal(ScoreTone.scoreClass(sentinel), 'score-muted', sentinel);
  }
});

test('scoreTone: real letter grades still take the grade fallback', () => {
  assert.equal(ScoreTone.scoreTone('A'), 'good');
  assert.equal(ScoreTone.scoreTone('a-'), 'good');
  assert.equal(ScoreTone.scoreTone('B+'), 'warn');
  assert.equal(ScoreTone.scoreTone('C'), 'muted');
  assert.equal(ScoreTone.scoreTone('D'), 'bad');
  assert.equal(ScoreTone.scoreTone('F'), 'bad');
});

// CAR-369 (parent #8316) — de/fr/ru trackers write the Score cell with a comma
// decimal ("4,2/5", often markdown-bold). The server already reads it as 4.2
// (parseApplications, v1.241.0); this helper — the ONE client-side score
// read, shared with role-stats.js and the #/stats view — knew only the dot
// and turned the same cell into 4.

test('CAR-369: scoreNum reads a comma decimal like the server does (4,2/5 → 4.2)', () => {
  assert.equal(ScoreTone.scoreNum('4,2/5'), 4.2);
  assert.equal(ScoreTone.scoreNum('**4,2/5**'), 4.2, 'markdown-bold cell');
  assert.equal(ScoreTone.scoreNum('3,5/5'), 3.5);
  assert.equal(ScoreTone.scoreNum(' 2,75 '), 2.75, 'two decimals, padded');
});

test('CAR-369: the dot behaviour is unchanged; empty / garbage stays NaN', () => {
  assert.equal(ScoreTone.scoreNum('3.8/5'), 3.8);
  assert.equal(ScoreTone.scoreNum('**4.2/5**'), 4.2, 'markdown-bold cell');
  assert.equal(ScoreTone.scoreNum('4'), 4);
  assert.equal(ScoreTone.scoreNum(4.2), 4.2, 'a number passes through');
  assert.ok(Number.isNaN(ScoreTone.scoreNum(NaN)), 'a non-finite number is not a score');
  for (const bad of ['', '   ', 'N/A', '—', 'B+', '**—**', null, undefined]) {
    assert.ok(Number.isNaN(ScoreTone.scoreNum(bad)), `not a score: ${String(bad)}`);
  }
});

test('CAR-369: a comma score takes its real tone tier (4,2/5 is good, not warn)', () => {
  // Thresholds 4.2 / 3.8 / 3.0: the old read (4, 3) dropped each row a tier.
  assert.equal(ScoreTone.scoreTone('4,2/5'), 'good');
  assert.equal(ScoreTone.scoreTone('3,9/5'), 'warn');
  assert.equal(ScoreTone.scoreTone('3,5/5'), 'muted');
  assert.equal(ScoreTone.scoreClass('2,9/5'), 'score-low');
});

test('CAR-369: parseScore is the null-returning form the #/stats readers share', () => {
  assert.equal(ScoreTone.parseScore('4,2/5'), 4.2);
  assert.equal(ScoreTone.parseScore('**4,2/5**'), 4.2, 'markdown-bold cell');
  assert.equal(ScoreTone.parseScore('3,5/5'), 3.5);
  assert.equal(ScoreTone.parseScore('3.8/5'), 3.8, 'the dot read is unchanged');
  assert.equal(ScoreTone.parseScore(4.2), 4.2, 'a number passes through');
  assert.deepEqual(
    ['', '—', 'N/A', 'B+', null, undefined, NaN].map((s) => ScoreTone.parseScore(s)),
    [null, null, null, null, null, null, null],
    'empty / garbage → null (never 0, never NaN)',
  );
  // One read in two shapes: the null form is scoreNum with NaN folded to null.
  for (const s of ['4,2/5', '3.8/5', 'B+', '']) {
    const n = ScoreTone.scoreNum(s);
    assert.equal(ScoreTone.parseScore(s), Number.isNaN(n) ? null : n, `score ${s}`);
  }
});
