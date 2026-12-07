# Tracker ★ interesting shortlist — v1.271.36 (external PR #689)

**Contributor:** @goldbillka. **Owner go:** "проверь, замержи и задеплой" (2026-12-07).

## What shipped
- `server/lib/routes/tracker-interesting.mjs`: `GET /api/tracker/interesting` → `{ nums }`; `POST` `{ row, interesting }` with strict validation (positive integer row, boolean flag), `writeRateLimit`, `withFileLock` + `atomicWrite`, re-read inside the lock, cap 5000. Reads fail safe on a missing or corrupt file.
- `PATHS.trackerInteresting` = `data/tracker-interesting.json` (user layer). `applications.md` is never written.
- `#/tracker`: ★ toggle per row (aria-pressed, optimistic with rollback + toast, in-flight guard) and a «★ Interesting only» filter that loads all rows once so the shortlist spans every server page; the Funnel follows the filter.
- i18n: 3 keys × 18 locales; snapshot regenerated.
- Site: the contributors block drops the AI-assistant commit identity (`claude`).

## Review notes
- No new ingress beyond the two JSON routes; no LLM surface; the test is CI-isolated (mkdtemp root, dynamic import in `before()`, 127.0.0.1:0).
- Known limit kept: marks are keyed by the tracker row #.

## Verification
- Merge result of PR head 6b71cd2b on main 7dfdd2f4: `npm test` 9057 pass + the root-only `car104` local failure (CI counts it) → 9058; i18n audit clean; changelog parity ×17 at v1.271.36.
- `wiki-banner-check --tests 9058`: 18 Home pages match v1.271.36 (routes 41).
