# Progress journal — CAR-323

## State
Wave 3 (partial reads / board truncation) done on all seven named sources:
glints, feishu-jobs, alibaba, computrabajo, arbeitsagentur, deutschebahn, getro.
Each source now calls `markTruncated(jobs, reason, { fetched })` on a stop it
already warns about, and leaves a complete walk unmarked. Red-first tests added
per source; `npm run test:ci` = 9903 tests / 9898 pass / 0 fail / 5 skip.

Marks per source:
- glints: `fetch-error` (later page request failed), `unrecognised-page`
  (later page carried no `data` array).
- feishu-jobs: `fetch-error` (HTTP or in-band `code != 0`), `page-cap` only on
  a full page at `max_pages`.
- alibaba: `fetch-error`, `page-cap` via the raw page count.
- computrabajo: every stopped walk carries its reason (`page-cap` for `cap`,
  the stop reason otherwise); a full page landing exactly on `max_jobs` while
  trailing cards repeat seen ids is a cap.
- arbeitsagentur: `fetch-error` when any keyword request or the remote pass
  failed while another answered (all-fail still throws).
- deutschebahn: `fetch-error`, `source-reports-more` (empty page inside the
  reported total), `page-cap` (cap warning only).
- getro: `fetch-error` (later page failed after a success), `page-cap` (cap
  warning only).

## Next step
Commit (`fix(scan): … — CAR-323`) and report.

## Known problems
- getro retries a failed page through `fetchJsonWithRetry`, so a capped
  page-failure test sees 4 requests (page 0 + 3 attempts), not 2.
- `resolveMaxJobs` in computrabajo hard-caps `max_jobs` at 15, so a 20-card
  page can only land exactly on the cap when trailing cards repeat seen ids.

## Rejected approaches
- Marking page-0 failures / all-fail walks: they already throw, so a mark would
  be dead code.
- Marking getro/deutschebahn short-page and age-cutoff ends: those mean the
  board ended, not a partial read.
- `page-cap` when the cap covered the reported total: unmarked on purpose.
