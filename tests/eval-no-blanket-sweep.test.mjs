// The no-blanket-version-sweep grader reads the per-release arrow chain in
// .claude/PROJECT-CONTEXT.md. Once the unit count crossed 10,000, a 4-digit-only
// regex skipped the newest record and anchored head at the older 9992, so every
// release commit failed the grader (CAR-435).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTestCountArrows } from '../evals/workflow/run.mjs';

test('parseTestCountArrows: a 5-digit newest record is read as the head of the chain', () => {
  const ctx = [
    '> **Repo state.** v1.271.84 (2026-12-30 — 9992 → 10006 tests: **v1.271.84** — release) (',
    '> previous state: 2026-12-29 — 9992 → 9992 tests: **v1.271.83** — release)',
  ].join('\n');
  const arrows = parseTestCountArrows(ctx);
  assert.deepEqual(arrows, [['9992', '10006'], ['9992', '9992']]);
  assert.equal(arrows[0][1], '10006');
});

test('parseTestCountArrows: multi-digit counts on both sides are accepted', () => {
  const ctx = '10006 → 10012 tests; 999 → 10006 tests; 12345 → 12345 tests';
  assert.deepEqual(parseTestCountArrows(ctx), [
    ['10006', '10012'],
    ['999', '10006'],
    ['12345', '12345'],
  ]);
});
