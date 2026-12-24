/**
 * Tracker «interesting» marks — a starred shortlist on top of
 * `data/applications.md`, without touching the tracker table itself.
 *
 *   GET  /api/tracker/interesting → 200 { nums: number[] }   (ascending)
 *   POST /api/tracker/interesting { row, interesting } → 200 { ok: true, nums }
 *
 * Marks live in the user layer at `data/tracker-interesting.json`
 * (`{ nums: [...] }`, keyed by the tracker row #). The write is a
 * read-modify-write under withFileLock + atomicWrite, re-reading INSIDE the
 * lock so two quick toggles never drop each other. Reads fail safe: a
 * missing or corrupt file yields an empty list.
 */
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { PATHS } from '../paths.mjs';
import { withFileLock, atomicWrite } from '../file-lock.mjs';
import { writeRateLimit } from '../rate-limit.mjs';

// Far above any real tracker; bounds the file a hostile client could grow.
export const MAX_INTERESTING = 5000;

const isRowNum = (n) => typeof n === 'number' && Number.isInteger(n) && n >= 1;

export function readInteresting() {
  if (!existsSync(PATHS.trackerInteresting)) return [];
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(PATHS.trackerInteresting, 'utf8'));
  } catch {
    return [];
  }
  const nums = parsed && Array.isArray(parsed.nums) ? parsed.nums : [];
  return [...new Set(nums.filter(isRowNum))].sort((a, b) => a - b);
}

export function registerTrackerInterestingRoutes(app) {
  app.get('/api/tracker/interesting', (_req, res) => {
    res.json({ nums: readInteresting() });
  });

  app.post('/api/tracker/interesting', writeRateLimit(), async (req, res) => {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { row, interesting } = body;
    if (!isRowNum(row)) {
      return res.status(400).json({ error: 'row must be a positive integer' });
    }
    if (typeof interesting !== 'boolean') {
      return res.status(400).json({ error: 'interesting must be a boolean' });
    }
    let result;
    try {
      await withFileLock(PATHS.trackerInteresting, () => {
        const set = new Set(readInteresting());
        if (interesting) {
          if (!set.has(row) && set.size >= MAX_INTERESTING) {
            result = { status: 400, error: `at most ${MAX_INTERESTING} interesting rows` };
            return;
          }
          set.add(row);
        } else {
          set.delete(row);
        }
        const nums = [...set].sort((a, b) => a - b);
        mkdirSync(dirname(PATHS.trackerInteresting), { recursive: true });
        atomicWrite(PATHS.trackerInteresting, JSON.stringify({ nums }, null, 2));
        result = { nums };
      });
    } catch {
      return res.status(500).json({ error: 'failed to save interesting marks' });
    }
    if (result.error) return res.status(result.status).json({ error: result.error });
    return res.json({ ok: true, nums: result.nums });
  });
}
