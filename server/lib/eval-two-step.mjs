/**
 * eval-two-step.mjs — the orchestration shared by /api/evaluate and the
 * auto-pipeline's eval step (CAR-229/230), made DETERMINISTIC in v1.268.1
 * (CAR-239).
 *
 * scoring (en JSON, temperature 0, fixed seed where accepted, ≤120 s)
 * → render (locale body, ≤300 s) → server-side assembly (header +
 * SCORE_SUMMARY + yaml block) → validation. A bad scoring JSON gets exactly
 * one retry; a body missing blocks gets one stricter retry and then the
 * server-side fallback body. Every deviation is surfaced as a warning,
 * never silently swallowed.
 *
 * CAR-239 determinism layers, in order:
 *   1. temperature 0 on the scoring step (RENDER keeps its own temperature).
 *   2. a fixed seed (EVAL_SCORE_SEED, default 42) sent to providers that
 *      accept one (the OpenAI-compatible family); Anthropic/Gemini silently
 *      ignore it.
 *   3. self-consistency where no seed is accepted: EVAL_SCORE_SAMPLES
 *      parallel scoring calls (default 3 without seed support, 1 with),
 *      MEDIAN of each sub-score, then the final score is computed once from
 *      the medians. Every sample's usage is absorbed.
 *   4. the scoring cache (scoring-cache.mjs): a repeat of the same
 *      scoring input (header + JD + CV + profile + model) skips the
 *      provider entirely — stage name 'scoring (cached)'. Disable with
 *      EVAL_SCORE_CACHE=0.
 *
 * CAR-245 (2026-11-05 report-length analysis): the render prompt carries an
 * anchored depth floor (≥3 bullets/block, 1500–2500 words) instead of the
 * v1.268.0 ≤5-sentence cap; the sanitized JD is archived server-side into
 * every report (#2789); a render body under EVAL_MIN_BODY_CHARS warns.
 */

import { runActiveProvider, resolveProvider, providerAcceptsSeed } from './llm-dispatch.mjs';
import { bundleProjectContext } from './prompts.mjs';
import {
  buildScoringPromptParts,
  buildRenderPromptParts,
  extractScoringJson,
  normalizeScoring,
  computeFinalScore,
  assembleReport,
  fallbackBody,
  missingBlocks,
  serverToday,
  EVAL_BLOCK_LETTERS,
  EVAL_MIN_BODY_CHARS,
  EVAL_SCORING_STABLE_HEADER,
} from './eval-scoring.mjs';
import { scoringCacheKey, readScoringCache, writeScoringCache, scoringModelIdentity } from './scoring-cache.mjs';
import { languageOk } from '../../scripts/remote-qa/lang-check.mjs';
import { effectiveAnthropicModel, modelCannotDisableThinking } from './anthropic.mjs';
import { EVAL_THINKING_VALUES, EVAL_EFFORT_VALUES } from './config-field-domains.mjs';

const SCORING_TIMEOUT_MS = 120_000;
const SCORING_MAX_TOKENS = 2000;
// EVAL_SCORE_MAX_TOKENS gives reasoning models room for the JSON answer.
// Keep the existing budget unless explicitly configured. Both Anthropic
// and OpenAI-compatible clients bound output to 256–32768 tokens.
function scoringMaxTokens() {
  const value = Number(process.env.EVAL_SCORE_MAX_TOKENS);
  return Number.isSafeInteger(value) && value > 0
    ? Math.min(32768, Math.max(256, value))
    : 2000;
}
const RENDER_TIMEOUT_MS = 300_000;
// CAR-239 — the scoring step is a measurement: temperature 0 (was 0.1 in
// v1.268.0; the prod acceptance gate showed the spread that buys).
const SCORING_TEMPERATURE = 0;
const RENDER_TEMPERATURE = 0.3;

// Issue #728 — token caps are operator-tunable (clamped 256..32768). When
// scoring thinking is explicitly on, the 2000-token cap leaves no room for the
// JSON answer behind the thinking budget, so it defaults to 8192 instead.
const SCORING_THINKING_MAX_TOKENS = 8192;
const MAX_TOKENS_FLOOR = 256;
const MAX_TOKENS_CEILING = 32768;
const clampEvalTokens = (n) => Math.min(MAX_TOKENS_CEILING, Math.max(MAX_TOKENS_FLOOR, n));

export function evalScoringMaxTokens(env = process.env, thinking = 'off', model = '') {
  const n = Number.parseInt(env.EVAL_SCORING_MAX_TOKENS, 10);
  if (Number.isFinite(n)) return clampEvalTokens(n);
  // PR #761 compatibility alias: EVAL_SCORE_MAX_TOKENS (same clamp; 0/junk falls through).
  const alias = Number(env.EVAL_SCORE_MAX_TOKENS);
  if (Number.isSafeInteger(alias) && alias > 0) return clampEvalTokens(alias);
  // Issue #728 — models that always think (claude-opus-5-5) cannot turn
  // up-front thinking off, so the 2000-token default would still starve the
  // JSON answer even with a low effort; give them the thinking-sized cap.
  if (thinking === 'on' || (model && modelCannotDisableThinking(model))) return SCORING_THINKING_MAX_TOKENS;
  return SCORING_MAX_TOKENS;
}

export function evalRenderMaxTokens(base, env = process.env) {
  const n = Number.parseInt(env.EVAL_RENDER_MAX_TOKENS, 10);
  if (Number.isFinite(n)) return clampEvalTokens(n);
  const b = Number.parseInt(base, 10);
  return Number.isFinite(b) ? b : 16384;
}

const THINKING_MODES = EVAL_THINKING_VALUES;
const EFFORT_VALUES = EVAL_EFFORT_VALUES;

// Issue #728 — ANTHROPIC_THINKING (auto|on|off; invalid → auto). In the default
// auto mode the scoring step turns up-front thinking off (a default-thinking
// model must not starve the scoring cap) while render keeps provider defaults.
export function evalStepThinking(step, env = process.env) {
  const raw = String(env.ANTHROPIC_THINKING || '').trim().toLowerCase();
  const mode = THINKING_MODES.includes(raw) ? raw : 'auto';
  if (mode === 'on' || mode === 'off') return mode;
  return step === 'scoring' ? 'off' : 'auto';
}

// Issue #728 — ANTHROPIC_EFFORT (low..max; unset/invalid ignored → null).
export function evalEffort(env = process.env) {
  const raw = String(env.ANTHROPIC_EFFORT || '').trim().toLowerCase();
  return EFFORT_VALUES.includes(raw) ? raw : null;
}

const sleep = (ms, signal) => new Promise((resolve) => {
  if (signal?.aborted) resolve();
  else setTimeout(resolve, ms);
});

/**
 * CAR-239 — the fixed sampling seed for the scoring step. EVAL_SCORE_SEED
 * overrides; the default (42) is a constant chosen once, not a per-run
 * random — determinism is the point.
 */
export function evalScoreSeed(env = process.env) {
  const n = Number.parseInt(env.EVAL_SCORE_SEED, 10);
  return Number.isFinite(n) ? n : 42;
}

/**
 * CAR-239 — how many parallel scoring samples to take. Default: 1 when the
 * active provider accepts a seed, 3 when it does not (self-consistency
 * replaces determinism the provider cannot give). EVAL_SCORE_SAMPLES
 * overrides (clamped 1–5).
 */
export function evalScoreSamples(acceptsSeed, env = process.env) {
  const n = Number.parseInt(env.EVAL_SCORE_SAMPLES, 10);
  if (Number.isFinite(n)) return Math.min(5, Math.max(1, n));
  return acceptsSeed ? 1 : 3;
}

/** The one median rule: sorted ascending, element at ⌊n/2⌋ (upper middle for even n). */
function medianOf(values) {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/**
 * CAR-239 — self-consistency: fold N normalized scorings into one. Each
 * block's sub-score is the MEDIAN of the samples; the block summary comes
 * from the first sample whose score equals that median, and the identity
 * fields (company/role/archetype/legitimacy) from the first sample whose
 * final score is the median final — all index-ordered, so the fold is
 * deterministic even when the samples disagree. The final score is then
 * computed ONCE from the median sub-scores, exactly as for a single sample.
 */
export function medianScoring(valid) {
  if (!Array.isArray(valid) || valid.length === 0) {
    throw new Error('medianScoring: no usable scoring samples');
  }
  if (valid.length === 1) return valid[0];
  const blocks = {};
  for (const L of EVAL_BLOCK_LETTERS) {
    const m = medianOf(valid.map((v) => v.blocks[L].score));
    const src = valid[valid.findIndex((v) => v.blocks[L].score === m)];
    blocks[L] = { score: m, summary: src.blocks[L].summary };
  }
  const base = valid[valid.findIndex((v) => v.score === medianOf(valid.map((x) => x.score)))];
  return { ...base, blocks, score: computeFinalScore(blocks) };
}

/** True when the scoring cache is switched off (EVAL_SCORE_CACHE=0/false). */
function cacheDisabled() {
  return process.env.EVAL_SCORE_CACHE === '0' || process.env.EVAL_SCORE_CACHE === 'false';
}

/**
 * @param {string} jd sanitized job description
 * @param {string} lang UI locale ('' → en) — the scoring input is
 *   locale-neutral by construction (the cache-neutrality gate pins it);
 *   `lang` only shapes the render step.
 * @param {object} [opts]
 * @param {string} [opts.url] posting URL for the header
 * @param {string} [opts.saved] saved JD filename for the header
 * @param {string} [opts.salary] server-normalized comp for the yaml block
 * @param {string} [opts.location] posting location for the yaml block
 * @param {string} [opts.today] YYYY-MM-DD anchor (tests)
 * @param {AbortSignal} [opts.signal]
 * @param {(stage: string, detail?: string) => void} [opts.onStage]
 * @returns {Promise<{markdown: string, scoring: object, usage: object|null, warnings: string[], steps: number}>}
 */
export async function runTwoStepEvaluation(jd, lang, opts = {}) {
  const today = opts.today || serverToday();
  const onStage = typeof opts.onStage === 'function' ? opts.onStage : () => {};
  // Issue #728 — operator thinking/effort knobs; the per-step mode differs
  // only in auto (scoring off, render provider default).
  const scoringThinking = evalStepThinking('scoring');
  const renderThinking = evalStepThinking('render');
  const effort = evalEffort();
  // Only the Anthropic provider can receive thinking/effort fields, so only
  // its model may raise the scoring cap (an always-thinking Anthropic model
  // configured while another provider is active must not widen that budget).
  // The cap is chosen from the primary provider; if a later call falls back
  // to another provider it keeps this budget, an upper bound that can only
  // avoid truncation.
  const anthropicModel = resolveProvider()?.mode === 'anthropic' ? effectiveAnthropicModel() : '';
  const warnings = [];
  let usage = null;
  let steps = 0;
  const absorb = (u) => {
    if (!u) return;
    if (!usage) usage = { in: 0, out: 0, ...(u.cached !== undefined ? { cached: 0 } : {}) };
    usage.in += u.input_tokens ?? u.prompt_tokens ?? u.in ?? 0;
    usage.out += u.output_tokens ?? u.completion_tokens ?? u.out ?? 0;
    // Review v1.268.1 — a provider that reports the cache sum AS `cached`
    // (instead of cached_tokens / cache_read_input_tokens) must not be lost.
    if (u.cached !== undefined) usage.cached = (usage.cached || 0) + Number(u.cached);
    else if (u.cached_tokens !== undefined) usage.cached = (usage.cached || 0) + u.cached_tokens;
    else if (u.cache_read_input_tokens !== undefined) usage.cached = (usage.cached || 0) + u.cache_read_input_tokens;
    if (u.cost !== undefined) usage.cost = (usage.cost || 0) + u.cost;
    if (Number.isFinite(u.durationMs)) usage.durationMs = (usage.durationMs || 0) + u.durationMs;
  };

  const ctxWarnings = [];
  const ctx = bundleProjectContext({ modeSlugs: ['_shared', 'oferta'], lang: 'en', warnings: ctxWarnings });
  warnings.push(...ctxWarnings);

  // ── Step 1: scoring (en JSON, temperature 0, seed + median, one retry) ─
  const scoringParts = buildScoringPromptParts(jd);
  const scoringPrefix = ctx + scoringParts.stable;
  const scoringPrompt = scoringPrefix + scoringParts.volatile;

  // CAR-239 — the determinism cache: a repeat of the same scoring input
  // (stable header + JD + CV + profile + model) skips the provider. The
  // input is locale-neutral, so one entry serves all 18 locales. The cache
  // is consulted BEFORE the stage fires, so consumers see exactly one
  // scoring stage — 'scoring (cached)' on a hit, 'scoring' on a miss.
  let scoring = null;
  let lastScoringError = '';
  // CAR-431 — keep the provider result's structured fields ({ error, code,
  // mode }) so the route can put `code`/`provider` on the SSE error frame and
  // the client can localize a rejected key (CAR-376 shape).
  let lastProviderError = null;
  let cacheKey = null;
  if (!cacheDisabled()) {
    try {
      cacheKey = scoringCacheKey({
        stableHeader: EVAL_SCORING_STABLE_HEADER,
        jd,
        model: scoringModelIdentity(resolveProvider()?.mode),
      });
      scoring = readScoringCache(cacheKey);
    } catch { /* the cache is best-effort — scoring works without it */ }
  }
  onStage(scoring ? 'scoring (cached)' : 'scoring');

  if (!scoring) {
    const seed = evalScoreSeed();
    const acceptsSeed = providerAcceptsSeed(resolveProvider()?.mode);
    const samples = evalScoreSamples(acceptsSeed);
    const scoringTokenCap = evalScoringMaxTokens(process.env, scoringThinking, anthropicModel);
    for (let attempt = 0; attempt < 2 && !scoring; attempt += 1) {
      if (attempt > 0) {
        warnings.push('scoring retry: the first answer was not usable JSON');
        await sleep(1000, opts.signal);
      }
      // CAR-239 — self-consistency: N parallel samples through the same
      // shared cascade; every sample's usage is absorbed below.
      const answers = await Promise.all(
        Array.from({ length: samples }, () => runActiveProvider(scoringPrompt, {
          maxTokens: scoringTokenCap,
          timeoutMs: SCORING_TIMEOUT_MS,
          temperature: SCORING_TEMPERATURE,
          seed,
          signal: opts.signal,
          cachePrefix: scoringPrefix,
          thinking: scoringThinking,
          ...(effort ? { effort } : {}),
        })),
      );
      const valid = [];
      for (const r of answers) {
        absorb(r.usage);
        if (r.mode === 'too-large') { lastScoringError ||= `prompt too large (${r.size} > ${r.cap})`; continue; }
        if (r.error) {
          lastScoringError ||= r.error;
          // Only a structured provider failure (runActiveProvider's `code`,
          // e.g. provider_auth) rides the thrown error; an ordinary empty-text
          // error keeps the established { message, step } frame shape.
          if (r.code && !lastProviderError) {
            lastProviderError = { code: r.code, provider: r.mode };
          }
          continue;
        }
        const parsed = extractScoringJson(r.markdown);
        if (!parsed) { lastScoringError ||= 'answer contained no JSON object'; continue; }
        try {
          valid.push(normalizeScoring(parsed));
        } catch (e) {
          lastScoringError ||= e.message;
        }
      }
      steps += samples;
      if (valid.length > 0) {
        scoring = medianScoring(valid);
        if (samples > 1) {
          warnings.push(`scoring self-consistency: median of ${valid.length}/${samples} usable samples (EVAL_SCORE_SAMPLES=${samples}, seed ${acceptsSeed ? 'sent' : 'unsupported'})`);
        }
      }
    }
  }
  if (!scoring) {
    const err = new Error(`scoring step failed after retry: ${lastScoringError || 'no usable answer'}`);
    err.step = 'scoring';
    if (lastProviderError) {
      err.code = lastProviderError.code;
      if (lastProviderError.provider) {
        err.provider = lastProviderError.provider;
        err.mode = lastProviderError.provider;
      }
    }
    throw err;
  }
  if (cacheKey) {
    try { await writeScoringCache(cacheKey, scoring); } catch { /* best-effort */ }
  }

  // ── Step 2: render (locale body, one stricter retry, server fallback) ─
  onStage('rendering');
  const renderParts = buildRenderPromptParts(jd, lang, scoring);
  const renderPrefix = ctx + renderParts.stable;
  const renderPrompt = renderPrefix + renderParts.volatile;
  let body = '';
  let renderTried = 0;
  for (; renderTried < 2; renderTried += 1) {
    const extra = renderTried > 0
      ? '\nYour previous answer was missing some of the seven sections. Output ALL SEVEN `## A)` … `## G)` sections, nothing else.\n'
      : '';
    const renderOpts = {
      // CAR-174 — the render budget is locale-aware (ta/hi/it/pl/ja ran past
      // 16384 and came back cut). Callers pass evalMaxTokens(lang); the
      // default keeps the EN ceiling for direct calls.
      maxTokens: opts.maxTokens || 16384,
      timeoutMs: RENDER_TIMEOUT_MS,
      temperature: RENDER_TEMPERATURE,
      signal: opts.signal,
      cachePrefix: renderPrefix,
      thinking: renderThinking,
      ...(effort ? { effort } : {}),
    };
    // Issue #728 — EVAL_RENDER_MAX_TOKENS pins the render budget when set;
    // unset keeps the locale-aware caller budget above.
    renderOpts.maxTokens = evalRenderMaxTokens(renderOpts.maxTokens);
    const r = await runActiveProvider(renderPrompt + extra, renderOpts);
    absorb(r.usage);
    steps += 1;
    if (r.error) {
      warnings.push(`render attempt ${renderTried + 1} failed: ${r.error}`);
      continue;
    }
    body = r.markdown || '';
    const missing = missingBlocks(body);
    if (missing.length === 0) break;
    if (r.truncated) warnings.push(`render cut off at the token ceiling (missing: ${missing.join(', ')})`);
    body = '';
  }
  let fallbackUsed = false;
  if (missingBlocks(body).length > 0) {
    body = fallbackBody(scoring);
    fallbackUsed = true;
    warnings.push(`render incomplete after retry — server fallback body used (${lang || 'en'})`);
  }

  // ── Assembly: the server owns every machine surface ───────────────────
  onStage('assembling');
  const markdown = assembleReport({
    scoring,
    body,
    today,
    // Review v1.268.1 — the URL rides model-adjacent input; a manual-route
    // caller may pass text with embedded newlines (forging `**X:**` header
    // LINES) or bold-label markers (forging them INLINE). Flatten whitespace,
    // strip bold markers, cap. The auto-pipeline caller is gate-validated;
    // this is the belt for the manual path.
    url: typeof opts.url === 'string'
      ? opts.url.replace(/[\r\n\t]+/g, ' ').replace(/\*\*/g, '').trim().slice(0, 400)
      : opts.url,
    pdf: opts.saved ? '✅' : undefined,
    salary: opts.salary,
    location: opts.location,
    // CAR-245 — the parent's #2789 JD-archival contract: the sanitized JD the
    // two-step already holds is archived server-side (deterministic, bounded,
    // model-independent), so every web-ui report carries the posting verbatim.
    jdArchive: jd,
  });
  // CAR-245 — the depth guard: the rendered A–G body (before the archive)
  // under the floor is a WARNING on the same channel as truncation, never a
  // rejection — a structurally complete but thin report still saves.
  if (body.trim().length < EVAL_MIN_BODY_CHARS) {
    warnings.push('report depth below target — blocks too thin');
  }
  if (lang && lang !== 'en' && !languageOk(body, lang)) {
    warnings.push(`report not in ${lang}`);
  }
  onStage('done', fallbackUsed ? 'fallback-body' : 'ok');
  return { markdown, scoring, usage, warnings, steps, fallbackUsed };
}
