// Parent #7941 — CRLF tolerance of the scan-history readers.
//
// web-ui's own history readers split the file on `\n` only, so a file written
// with CRLF line endings (a Windows edit, a sync tool) hands every reader a
// last cell carrying a trailing `\r`. The cell reads happen to `.trim()` that
// away; this suite pins the tolerance at the reader boundary itself (the
// split), so the guarantee no longer depends on each reader remembering to
// trim. One read did NOT trim: the pipeline walk's `## Processed` heading test
// anchors at `$` without the `m` flag, so `## Processed\r` matched nothing and
// every row under it read as pending — the last test below is red on the
// `split('\n')` tree.
//
// CI-isolated: CAREER_OPS_ROOT is a temp dir, no network, no server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

let en;
let dir;

before(async () => {
  dir = mkdtempSync(resolve(tmpdir(), 'scan-history-crlf-'));
  mkdirSync(resolve(dir, 'data'), { recursive: true });
  mkdirSync(resolve(dir, 'config'), { recursive: true });
  writeFileSync(resolve(dir, 'cv.md'), '# CV\n');
  writeFileSync(resolve(dir, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  process.env.CAREER_OPS_ROOT = dir;
  en = await import('../server/lib/en-scanner.mjs');
});

after(() => {
  delete process.env.CAREER_OPS_ROOT;
  rmSync(dir, { recursive: true, force: true });
});

const URL_A = 'https://boards.greenhouse.io/acme/jobs/7';
const URL_B = 'https://jobs.example.com/engineer/2';

test('collectSeenUrls: a CRLF scan-history row pins its URL like an LF row', () => {
  // web-ui's own row shape (date | source | id | company | title | url |
  // closes_at) — closes_at is the LAST cell, where a \r would land.
  writeFileSync(resolve(dir, 'data', 'scan-history.tsv'),
    `2026-11-20\tgreenhouse\t1\tAcme\tEngineer\t${URL_A}\t2026-12-20\r\n`, 'utf8');
  const { seen } = en.collectSeenUrls();
  assert.ok(seen.has(URL_A), `the CRLF history row pins its URL — got: ${[...seen].join(', ')}`);
});

test('collectSeenUrls: a CRLF pipeline.md row pins its URL like an LF row', () => {
  writeFileSync(resolve(dir, 'data', 'pipeline.md'),
    `# Pipeline\n\n\`\`\`\r\n${URL_B}\r\n\`\`\`\r\n`, 'utf8');
  const { seen } = en.collectSeenUrls();
  assert.ok(seen.has(URL_B), `the CRLF pipeline row pins its URL — got: ${[...seen].join(', ')}`);
});

test('collectSeenUrls: a CRLF parent-format observational row does not pin', () => {
  // A pipeline.md without the URL, so this test reads its own history row only
  // (the previous test pinned URL_B through the pipeline file).
  writeFileSync(resolve(dir, 'data', 'pipeline.md'), '# Pipeline\n\n```\n```\n', 'utf8');
  // Parent shape (url | first_seen | portal | title | company | status …),
  // CRLF: the status cell — `skipped_location` — is a visibility-only status
  // that must stay recognisable, terminator or not.
  writeFileSync(resolve(dir, 'data', 'scan-history.tsv'),
    `${URL_B}\t2026-11-20\tgh\tEngineer\tAcme\tskipped_location\r\n`, 'utf8');
  const { seen } = en.collectSeenUrls();
  assert.ok(!seen.has(URL_B), 'an observational row never pins, CRLF or not');
});

test('collectSeenUrls: a CRLF `## Processed` heading is recognised — a finished row does not re-pin a released URL (#7941)', () => {
  // A history row the 30-day window has released, and the same URL finished in
  // the pipeline (a fence row under `## Processed`). The heading is the only
  // thing that says the entry is finished: unrecognised, the row re-pins the
  // URL as still pending and the scan-history TTL never gets to release it.
  writeFileSync(resolve(dir, 'data', 'scan-history.tsv'),
    `${URL_B}\t2020-01-01\tgh\tEngineer\tAcme\tadded\r\n`, 'utf8');
  writeFileSync(resolve(dir, 'data', 'pipeline.md'),
    `# Pipeline\r\n\r\n## Processed\r\n\r\n\`\`\`\r\n${URL_B}\r\n\`\`\`\r\n`, 'utf8');
  const { seen } = en.collectSeenUrls({ recheckAfterDays: 30 });
  assert.deepEqual([...seen], [],
    `a finished CRLF entry does not re-pin a released URL — got: ${[...seen].join(', ')}`);
  // Control — the same file in LF reads the same way, so the assertion is about
  // the line endings and nothing else.
  writeFileSync(resolve(dir, 'data', 'pipeline.md'),
    `# Pipeline\n\n## Processed\n\n\`\`\`\n${URL_B}\n\`\`\`\n`, 'utf8');
  assert.deepEqual([...en.collectSeenUrls({ recheckAfterDays: 30 }).seen], []);
  // And an UNFINISHED CRLF entry still re-pins (the heading is read, not ignored).
  writeFileSync(resolve(dir, 'data', 'pipeline.md'),
    `# Pipeline\r\n\r\n## Pending\r\n\r\n\`\`\`\r\n${URL_B}\r\n\`\`\`\r\n`, 'utf8');
  assert.deepEqual([...en.collectSeenUrls({ recheckAfterDays: 30 }).seen], [URL_B],
    'a pending CRLF entry re-pins its URL, as with LF');
});
