// The locale-fanout grader judges every locale changelog the tree carries (CAR-367).
//
// gradeLocaleFanout (evals/workflow/run.mjs) held a literal list of 16 locales. Tamil
// (v1.245.0) and Vietnamese (v1.255.0) arrived after it was written, so CHANGELOG.ta.md and
// CHANGELOG.vi.md were never looked at: a release could ship either without the new entry,
// or with it twice, and the grader still answered "16/16".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('the locale-fanout grader counts every locale changelog on disk — ta and vi included', () => {
  const locales = readdirSync(ROOT).filter((f) => /^CHANGELOG\..+\.md$/.test(f));
  assert.ok(locales.includes('CHANGELOG.ta.md') && locales.includes('CHANGELOG.vi.md'), 'the tree carries the two mirrors the literal list predates');
  const version = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
  const run = spawnSync(process.execPath, ['evals/workflow/run.mjs'], { cwd: ROOT, encoding: 'utf8' });
  const line = run.stdout.split('\n').find((l) => l.includes('locale-fanout-integrity') && l.includes(' at '));
  assert.ok(line, `the grader's count line is missing:\n${run.stdout}\n${run.stderr}`);
  assert.ok(line.includes(`${locales.length}/${locales.length} at ${version}`), `judged ${line.trim()} — the tree carries ${locales.length} locale changelogs`);
});
