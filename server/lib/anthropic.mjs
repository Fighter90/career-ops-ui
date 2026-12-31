/**
 * Tiny Anthropic API client. Zero dependencies — direct fetch to
 * api.anthropic.com/v1/messages. Used as a Gemini-equivalent execution
 * path for /api/deep and /api/mode/:slug, so users with an
 * ANTHROPIC_API_KEY can run modes live in the browser.
 *
 * Model defaults to claude-sonnet-5-5 (the parent batch-runner's
 * standard-tier model); override via ANTHROPIC_MODEL env var.
 *
 * v1.54.9 — key/model lookups go through effectiveEnv() so a key set
 * in the `.env` after boot is honoured without a server
 * restart, and key DETECTION (hasAnthropicKey) stays consistent with
 * the key the request actually SENDS. This removes the asymmetry that
 * routed evaluations to a stale/invalid Gemini key when Anthropic was
 * the configured provider.
 *
 * CAR-111 — prompt caching is implemented on THIS Anthropic Messages path
 * only: `opts.cachePrefix` marks the byte-stable head of `prompt` (project
 * context + instructions) and ships as the first content block of the single
 * user message with a `cache_control: { type: 'ephemeral' }` breakpoint at
 * its end; the volatile tail (the JD) rides the last block uncached. The
 * OpenAI-compatible providers (the llm-dispatch tail — Hermes, OpenRouter,
 * DeepSeek, …) cache prefixes server-side automatically and are deliberately
 * left unchanged.
 */
import { effectiveEnv, isUsableKey } from './env-config.mjs';
import { PATHS } from './paths.mjs';
import { cleanLlmMarkdown } from './llm-output.mjs';
import { EVAL_EFFORT_VALUES } from './config-field-domains.mjs';

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

// CAR-429 — the Messages API rejects a non-default `temperature` with a 400
// on several models (including the default claude-sonnet-5-5, claude-opus-4-7
// and claude-opus-5-5). Keep an allowlist of models known to accept it; any
// unknown or newer model gets no temperature instead of a failed request.
export const ANTHROPIC_TEMPERATURE_MODELS = Object.freeze([
  'claude-sonnet-4-6',
  'claude-haiku-4-5',
]);

// Issue #728 — extended-thinking capability allowlists (exact id or dated
// `-` suffix, like temperature). Only these models receive a thinking field
// or output_config.effort; unknown/newer models are left untouched.
export const ANTHROPIC_BETWEEN_TOOLS_MODELS = Object.freeze(['claude-sonnet-5-5']);
export const ANTHROPIC_ALWAYS_THINKING_MODELS = Object.freeze(['claude-opus-5-5']);
export const ANTHROPIC_OPT_IN_THINKING_MODELS = Object.freeze(['claude-sonnet-4-6']);
export const ANTHROPIC_EFFORT_MODELS = Object.freeze(['claude-sonnet-5-5', 'claude-opus-5-5']);
export const ANTHROPIC_EFFORTS = EVAL_EFFORT_VALUES;

function modelInAllowlist(model, list) {
  const id = String(model || '').trim();
  return list.some((m) => id === m || id.startsWith(`${m}-`));
}

export function modelAcceptsTemperature(model) {
  return modelInAllowlist(model, ANTHROPIC_TEMPERATURE_MODELS);
}

export function modelAcceptsBetweenTools(model) {
  return modelInAllowlist(model, ANTHROPIC_BETWEEN_TOOLS_MODELS);
}

export function modelCannotDisableThinking(model) {
  return modelInAllowlist(model, ANTHROPIC_ALWAYS_THINKING_MODELS);
}

export function modelNeedsExplicitThinking(model) {
  return modelInAllowlist(model, ANTHROPIC_OPT_IN_THINKING_MODELS);
}

export function modelSupportsEffort(model) {
  return modelInAllowlist(model, ANTHROPIC_EFFORT_MODELS);
}

/** Effective value of an LLM env key: live process.env, else parent .env. */
const envKey = (k) => effectiveEnv(k, PATHS.envFile);

/** Effective Anthropic model for a request (opts → ANTHROPIC_MODEL → default). */
export function effectiveAnthropicModel(opts = {}) {
  return opts.model || envKey('ANTHROPIC_MODEL') || 'claude-sonnet-5-5';
}

/**
 * Issue #728 — request fields for up-front thinking. The Messages API counts
 * thinking tokens against max_tokens, so a model that thinks by default
 * (claude-sonnet-5-5) can spend the whole scoring budget before answering.
 * Only models known to accept a field get it:
 *   - off  → sonnet-5-5: thinking.type "between_tools" ("disabled" is a 400;
 *            effort must be ≤ high); opus-5-5: cannot disable thinking, so
 *            lower effort (default low); sonnet-4-6 does not think anyway.
 *   - on   → sonnet-4-6: explicit enabled block with a budget < maxTokens;
 *            always-thinking models need no field; unknown models untouched.
 *   - auto → no thinking field; an explicit effort still rides output_config
 *            for effort-capable models.
 */
export function anthropicThinkingBody(model, { thinking, effort, maxTokens } = {}) {
  const modeRaw = String(thinking ?? '').trim().toLowerCase();
  const mode = modeRaw === 'on' || modeRaw === 'off' ? modeRaw : 'auto';
  const effortRaw = String(effort ?? '').trim().toLowerCase();
  let chosenEffort = ANTHROPIC_EFFORTS.includes(effortRaw) ? effortRaw : null;
  const fields = {};

  if (mode === 'off') {
    if (modelAcceptsBetweenTools(model)) {
      fields.thinking = { type: 'between_tools' };
      // The API rejects effort above high while thinking is off.
      if (chosenEffort === 'xhigh' || chosenEffort === 'max') chosenEffort = 'high';
    } else if (modelCannotDisableThinking(model)) {
      chosenEffort = chosenEffort || 'low';
    }
  } else if (mode === 'on' && modelNeedsExplicitThinking(model)) {
    const cap = Number.isFinite(maxTokens) ? Math.floor(maxTokens) : 8192;
    if (cap > 1024) {
      const budget = Math.max(1024, Math.min(4096, cap - 1024));
      fields.thinking = { type: 'enabled', budget_tokens: budget };
    }
  }

  if (chosenEffort && modelSupportsEffort(model)) {
    fields.output_config = { effort: chosenEffort };
  }
  return fields;
}

/**
 * @returns {{ markdown: string, usage: object|null, error: string|null }}
 */
export async function runAnthropic(prompt, opts = {}) {
  const apiKey = opts.apiKey || envKey('ANTHROPIC_API_KEY');
  if (!apiKey) {
    return { markdown: '', usage: null, error: 'ANTHROPIC_API_KEY not set' };
  }
  const model = effectiveAnthropicModel(opts);
  // The clamp is a sanity ceiling, not an API limit; 32768 so the token-dense
  // locales' evaluate budget (evalMaxTokens, CAR-174) survives the forwarding.
  const maxTokens = Math.min(Math.max(opts.maxTokens || 8192, 256), 32768);
  const timeoutMs = opts.timeoutMs || 180_000;
  const fetchImpl = opts.fetchImpl || fetch;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  // CAR-92 — a caller-supplied signal (the SSE route's req-close controller)
  // is linked into the runner's own controller, so a client disconnect kills
  // the upstream request instead of burning tokens to nobody. Removed in the
  // `finally` so the caller's signal never holds this runner's listener.
  const extSignal = opts.signal || null;
  const onExtAbort = extSignal ? () => ctrl.abort() : null;
  if (extSignal && onExtAbort) {
    if (extSignal.aborted) ctrl.abort();
    else extSignal.addEventListener('abort', onExtAbort);
  }
  try {
    // CAR-111 — with a valid cachePrefix the single user message becomes two
    // content blocks: the byte-stable prefix with an ephemeral breakpoint at
    // its end (Anthropic reuses it across calls — cache reads bill at a
    // fraction of input price), and the volatile tail uncached after it.
    // Anything else (no prefix, empty, or not actually a prefix of `prompt`)
    // fails open to the plain single-string request — never an error.
    let content = prompt;
    const cachePrefix = opts.cachePrefix;
    if (typeof cachePrefix === 'string' && cachePrefix && prompt.startsWith(cachePrefix)) {
      const tail = prompt.slice(cachePrefix.length);
      content = tail
        ? [
            { type: 'text', text: cachePrefix, cache_control: { type: 'ephemeral' } },
            { type: 'text', text: tail },
          ]
        : [{ type: 'text', text: prompt, cache_control: { type: 'ephemeral' } }];
    }
    const thinkingFields = anthropicThinkingBody(model, { thinking: opts.thinking, effort: opts.effort, maxTokens });
    const res = await fetchImpl(ANTHROPIC_URL, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        // CAR-229 — scoring-step temperature pinning; CAR-429 — models that
        // reject the field must not receive it. An explicitly enabled
        // thinking budget (#728) requires the default temperature too.
        ...(opts.temperature !== undefined && modelAcceptsTemperature(model) && thinkingFields.thinking?.type !== 'enabled' ? { temperature: opts.temperature } : {}),
        // Issue #728 — thinking/effort controls (model allowlists inside).
        ...thinkingFields,
        messages: [{ role: 'user', content }],
      }),
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }
    if (!res.ok) {
      const detail = json?.error?.message || json?.error?.type || `HTTP ${res.status}`;
      return { markdown: '', usage: null, error: `Anthropic API: ${detail}`, status: res.status };
    }
    // Concatenate all `text` blocks. Anthropic returns content[] of typed
    // blocks (text, tool_use, etc.); we only render the text ones.
    const markdown = cleanLlmMarkdown((json.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n'));
    // `max_tokens` means the answer was cut off; callers that validate a
    // format (evaluate) report it instead of a vague shape warning.
    const truncated = json.stop_reason === 'max_tokens';
    if (!markdown) {
      // A 200 with no text (refusal, tool_use only, cut off before any text)
      // is a failure: callers would otherwise save an empty report.
      const reason = json.stop_reason ? ` (${json.stop_reason})` : '';
      return { markdown: '', usage: json.usage || null, error: `Anthropic returned no text${reason}`, truncated };
    }
    return { markdown, usage: json.usage || null, error: null, truncated };
  } catch (e) {
    return { markdown: '', usage: null, error: e.name === 'AbortError' ? 'timeout' : e.message };
  } finally {
    clearTimeout(timer);
    if (extSignal && onExtAbort) extSignal.removeEventListener('abort', onExtAbort);
  }
}

/**
 * "Is the Anthropic key set?" — effective view: live process.env OR
 * the `.env` file. v1.54.9: previously process.env-only, which
 * went stale when the key was added after boot and mis-routed
 * evaluations to Gemini.
 */
export function hasAnthropicKey() {
  return isUsableKey(envKey('ANTHROPIC_API_KEY'));
}

/**
 * "Is the Gemini key set?" — same effective view as hasAnthropicKey
 * so the two never drift (REVIEW-B2). The Gemini exec path is a
 * Node subprocess that already reads the `.env`, so detecting
 * the key the same way keeps routing decisions consistent with what
 * actually runs.
 */
export function hasGeminiKey() {
  return isUsableKey(envKey('GEMINI_API_KEY'));
}
