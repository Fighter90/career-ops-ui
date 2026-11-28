// Parent #7941 — CRLF tolerance of the scan-history readers.
//
// web-ui's own history readers split the file on `\n` only, so a file written
// with CRLF line endings (a Windows edit, a sync tool) hands every reader a
// last cell carrying a trailing `\r`. Today every downstream read happens to
// `.trim()` that away; this suite pins the tolerance at the reader boundary
// itself (the split), so the guarantee no longer depends on each reader
// remembering to trim.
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
