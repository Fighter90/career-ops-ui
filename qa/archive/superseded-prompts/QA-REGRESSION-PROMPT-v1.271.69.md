# QA regression prompt — v1.271.69

Swarm release (CAR-338). Story: Appending a new job URL to a `pipeline.md` written with CRLF line endings produced a line with the wrong ending, leaving the checklist inconsistent or unreadable after the write. The change makes the append path detect the file's convention and emit CRLF entries for CRLF files, with tests covering the round trip and checklist parsing. Users whose pipeline file uses CRLF now get clean, consistently formatted entries when URLs are added.

- Gates at ship time: see the CHANGELOG entry for 1.271.69 and the release workflow run.
- Spot check: Preserve CRLF in pipeline.md when appending URLs behaves as described; no regressions on the touched surfaces.
