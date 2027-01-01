/**
 * Mock Interview 2.0 routes (v1.90.0, roadmap Epic 15).
 *
 * A turn-by-turn conversational rehearsal driven by a role/company (+ optional
 * JD) and the candidate's own materials (cv.md, profile, two-pager, and the
 * STAR+R story bank at interview-prep/story-bank.md). Each turn:
 *   • empty history → the interviewer opens with a first question;
 *   • last turn is a candidate answer → concise per-answer feedback (strengths,
 *     the STAR gap, a tighter reframing) + a score + the next question.
 *
 *   POST /api/mock-interview/turn      → next interviewer turn (live or manual)
 *   POST /api/mock-interview/save      → persist a transcript (explicit user Save)
 *   GET  /api/mock-interview/sessions  → list saved mock sessions
 *   GET  /api/mock-interview/sessions/:name → one saved transcript (cleaned)
 *   DELETE /api/mock-interview/sessions/:name → remove a saved session
 *
 * Live turns go through the shared provider cascade (runActiveProvider); with
 * no key the route returns the ready-to-run prompt for the user to paste into
 * any LLM — the app's standard honest fallback, never a fabricated answer.
 * The only writes are the user's own `interview-prep/mock-*.md` on Save.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { PATHS, path as projPath, PROJECT_ROOT } from '../paths.mjs';
import { slugify, today } from '../parsers.mjs';
import { sanitizeJobDescription, sanitizePathName } from '../security.mjs';
import { bundleProjectContext, resolveLocale } from '../prompts.mjs';
import { cleanLlmMarkdown } from '../llm-output.mjs';
import { llmRateLimit, writeRateLimit } from '../rate-limit.mjs';
import { runActiveProvider, providerAvailable, providerErrorFields } from '../llm-dispatch.mjs';
import { runNodeScript } from '../runner.mjs';
import { parseJsonStdout, sanitizeDetail } from '../parent-relay.mjs';

// Strict YYYY-MM-DD gate for the optional weekly-digest range params — only a
// value that matches reaches the shelled-out arg list (runNodeScript uses an
// arg array, no shell, but validate anyway so a bad value degrades to the
// script's default current-week range instead of a script-side error).
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

const MAX_TURNS = 40;          // hard cap on history length accepted per request
const MAX_TEXT = 6000;         // per-turn answer/question length cap
const MAX_FIELD = 200;         // role / company length cap

const clip = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

// Resolve a session filename to an absolute path and PROVE it stays inside
// interview-prep/ (path-injection containment barrier). Returns null if the
// name escapes the directory. This is the guard CodeQL's js/path-injection
// query recognizes; slugify + sanitizePathName already strip traversal chars,
// but the containment check is the belt to their suspenders.
function resolveSessionFile(name) {
  const dir = resolve(PATHS.interviewPrepDir);
  const file = resolve(dir, name);
  return (file === dir || file.startsWith(dir + sep)) ? file : null;
}

/**
 * Write `doc` to `<base>.md`, or `<base>-2.md`, `<base>-3.md`… — the first name
 * that does not exist yet (create-exclusive, so concurrent saves can't clobber
 * each other). Returns the name written, or null when every suffix is taken.
 * `resolve` is the directory-containment guard. Shared with networking.mjs.
 */
export function writeExclusive(base, doc, resolveFile, maxTries = 100) {
  for (let i = 1; i <= maxTries; i += 1) {
    const name = i === 1 ? `${base}.md` : `${base}-${i}.md`;
    const file = resolveFile(name);
    if (!file) return null;
    try {
      writeFileSync(file, doc, { flag: 'wx' });
      return name;
    } catch (e) {
      if (e && e.code !== 'EEXIST') throw e;
    }
  }
  return null;
}

/** Coerce arbitrary request history to a bounded [{ speaker, text }] list. */
export function normalizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  // Keep the LAST turns: the prompt must see the answer being graded, not the
  // opening of a long session (slice(0, N) dropped the newest turns).
  return raw
    .filter((t) => t && typeof t === 'object')
    .map((t) => ({
      speaker: t.speaker === 'candidate' ? 'candidate' : 'interviewer',
      text: clip(t.text, MAX_TEXT).trim(),
    }))
    .filter((t) => t.text)
    .slice(-MAX_TURNS);
}

/**
 * Build the interviewer prompt. `ctx` is the inlined project context; `body`
 * carries role/company/jd/history. Exported for tests (pure string builder).
 */
export function buildInterviewPrompt(ctx, { role, company, jd, history, lang }) {
  const turns = normalizeHistory(history);
  const last = turns[turns.length - 1];
  const opening = turns.length === 0 || (last && last.speaker === 'interviewer');

  const transcript = turns.length
    ? turns.map((t) => `${t.speaker === 'candidate' ? 'CANDIDATE' : 'INTERVIEWER'}: ${t.text}`).join('\n\n')
    : '(no turns yet)';

  const instructions = opening
    ? [
      'Ask ONE focused opening interview question for this role. Make it specific',
      'to the role/JD and the candidate\'s background — not a generic "tell me',
      'about yourself" unless that genuinely fits. Output ONLY the question.',
    ]
    : [
      'The candidate has just answered. Respond as a rigorous but fair interviewer',
      'with EXACTLY these markdown sections:',
      '',
      '### Feedback',
      '- **Strengths** — what landed (1–3 bullets).',
      '- **Gaps** — what was missing or vague, in STAR+R terms (Situation, Task,',
      '  Action, Result, Reflection). Name the specific missing dimension.',
      '- **Tighter version** — one or two sentences showing how to reframe the',
      '  answer more crisply, grounded ONLY in the candidate\'s real materials',
      '  below (never invent achievements or numbers).',
      '',
      '### Score',
      'A single line `Score: N/5` with a one-clause justification.',
      '',
      '### Next question',
      'One follow-up question that probes the weakest part of the last answer.',
    ];

  return [
    ctx,
    '<mock_interview>',
    `You are conducting a mock job interview for the role of "${clip(role, MAX_FIELD) || 'the target role'}"` +
      (company ? ` at ${clip(company, MAX_FIELD)}` : '') + '.',
    'Ground every question and every piece of feedback in the candidate materials',
    'inlined above (CV, profile, two-pager, and story bank if present). Never',
    'fabricate experience the candidate does not have; if their materials are',
    'thin on something the role needs, probe it as a genuine gap.',
    jd ? `\nJOB DESCRIPTION:\n${jd}\n` : '',
    'CONVERSATION SO FAR:',
    transcript,
    '',
    ...instructions,
    '',
    lang && lang !== 'en' ? `Respond in the candidate's language (${lang}).` : '',
    '</mock_interview>',
    '',
  ].filter((x) => x !== '').join('\n');
}

export function registerInterviewRoutes(app) {
  app.post('/api/mock-interview/turn', llmRateLimit, async (req, res) => {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const role = clip(body.role, MAX_FIELD).trim();
    const company = clip(body.company, MAX_FIELD).trim();
    // A JD is optional; when present, sanitize it like every other JD ingress.
    const jd = body.jd ? sanitizeJobDescription(body.jd) : '';
    if (!role && !jd) {
      return res.status(400).json({ error: 'a target role or a job description is required' });
    }
    const lang = resolveLocale(req);
    const ctx = bundleProjectContext({
      extraFiles: [{ label: 'interview-prep/story-bank.md (candidate STAR+R stories — authoritative, do not invent)', path: PATHS.storyBank }],
    });
    const prompt = buildInterviewPrompt(ctx, { role, company, jd, history: body.history, lang });

    if (!body.run) {
      return res.json({
        mode: 'manual',
        prompt,
        message: providerAvailable()
          ? 'Set { run: true } to run this turn live, or copy the prompt into any LLM.'
          : 'No API key set — copy this prompt into any LLM (Claude Code, ChatGPT, Gemini…).',
      });
    }

    const r = await runActiveProvider(prompt);
    if (r.mode === 'too-large') {
      return res.status(413).json({ error: 'prompt too large', details: [`assembled prompt is ${r.size} bytes; soft cap is ${r.cap}.`] });
    }
    if (r.mode === 'manual') {
      return res.json({ mode: 'manual', prompt, message: 'No provider available — copy this prompt into any LLM.' });
    }
    if (r.error) return res.status(502).json({ mode: r.mode, prompt, error: r.error, ...providerErrorFields(r) });
    return res.json({ mode: r.mode, prompt, markdown: cleanLlmMarkdown(r.markdown), usage: r.usage });
  });

  // Persist a finished transcript to the user layer. Explicit user action.
  app.post('/api/mock-interview/save', writeRateLimit(), async (req, res) => {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const role = clip(body.role, MAX_FIELD).trim();
    const company = clip(body.company, MAX_FIELD).trim();
    const transcript = clip(body.transcript, MAX_TEXT * MAX_TURNS);
    if (!transcript.trim()) return res.status(400).json({ error: 'transcript is required' });
    const slug = slugify([company, role].filter(Boolean).join('-') || 'session') || 'session';
    // Defense-in-depth: slugify already strips path chars, but route the final
    // filename through sanitizePathName too and re-assert the mock-*.md shape
    // so the write target can never escape interview-prep/ (path-injection).
    const base = sanitizePathName(`mock-${slug}-${today()}`);
    if (!base.startsWith('mock-') || !resolveSessionFile(`${base}.md`)) {
      return res.status(400).json({ error: 'could not derive a safe session name' });
    }
    const doc = [
      `# Mock interview — ${role || 'role'}${company ? ` @ ${company}` : ''}`,
      '', `_Saved ${today()}_`, '', transcript.trim(), '',
    ].join('\n');
    // A second save of the same role/company on the same day used to overwrite
    // the first; create-exclusive ('wx') with a -2, -3… suffix instead.
    try {
      mkdirSync(PATHS.interviewPrepDir, { recursive: true });
      const name = writeExclusive(base, doc, resolveSessionFile);
      if (!name) return res.status(409).json({ error: 'too many sessions with this name today' });
      return res.json({ ok: true, name });
    } catch {
      return res.status(500).json({ error: 'failed to save session' });
    }
  });

  app.get('/api/mock-interview/sessions', (_req, res) => {
    if (!existsSync(PATHS.interviewPrepDir)) return res.json({ sessions: [] });
    const sessions = readdirSync(PATHS.interviewPrepDir)
      .filter((f) => f.startsWith('mock-') && f.endsWith('.md'))
      .map((f) => {
        const stat = statSync(projPath('interview-prep', f));
        return { name: f, size: stat.size, mtime: stat.mtime };
      })
      .sort((a, b) => new Date(b.mtime) - new Date(a.mtime));
    res.json({ sessions });
  });

  app.get('/api/mock-interview/sessions/:name', (req, res) => {
    const safe = sanitizePathName(req.params.name);
    const file = safe && safe.startsWith('mock-') && safe.endsWith('.md') ? resolveSessionFile(safe) : null;
    if (!file) return res.status(400).json({ error: 'invalid name' });
    if (!existsSync(file)) return res.status(404).json({ error: 'not found' });
    res.json({ name: safe, markdown: cleanLlmMarkdown(readFileSync(file, 'utf8')) });
  });

  app.delete('/api/mock-interview/sessions/:name', writeRateLimit(), (req, res) => {
    const safe = sanitizePathName(req.params.name);
    const file = safe && safe.startsWith('mock-') && safe.endsWith('.md') ? resolveSessionFile(safe) : null;
    if (!file) return res.status(400).json({ error: 'invalid name' });
    if (!existsSync(file)) return res.status(404).json({ error: 'not found' });
    unlinkSync(file);
    res.json({ ok: true, deleted: safe });
  });

  // v1.133.0 — Weekly Interview Digest.
  // Shells out to the zero-LLM `weekly-digest.mjs` script (JSON stdout:
  // a mechanical roll-up of `interview-prep/sessions/*.md` — which companies
  // you interviewed with this week, rounds, recurring competencies, and
  // best-effort open gaps from question-bank.md) instead of reimplementing
  // the session-schema parser — that script stays the source of truth. An
  // empty range is a valid `available:true` digest with empty arrays (NOT a
  // failure). Read-only; fail-soft { available:false } when the script is
  // absent (CI, standalone installs) so the panel shows an honest note.
  app.get('/api/interview/weekly-digest', llmRateLimit, async (req, res) => {
    const script = 'weekly-digest.mjs';
    if (!existsSync(resolve(PROJECT_ROOT, script))) {
      res.json({ available: false, reason: 'script-not-found' });
      return;
    }
    // Optional range: pass --from/--to ONLY when BOTH are valid YYYY-MM-DD
    // (the script rejects exactly one of the pair); otherwise fall
    // through to its default current-week range.
    const from = String(req.query.from || '');
    const to = String(req.query.to || '');
    const args = YMD_RE.test(from) && YMD_RE.test(to) ? ['--from', from, '--to', to] : [];
    const r = await runNodeScript(script, args, { timeoutMs: 30_000 });
    const data = parseJsonStdout(r.stdout);
    if (r.code !== 0 || !data) {
      res.json({
        available: false,
        reason: r.killed ? 'timeout' : 'script-error',
        detail: sanitizeDetail(r.stderr),
      });
      return;
    }
    res.json({ available: true, ...data });
  });
}
