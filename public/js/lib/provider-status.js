/* global window */
/**
 * provider-status.js — single source of truth for "can we run LLM evals live in
 * the browser, and which engine would run?".
 *
 * It reads `GET /api/status/providers`, whose `activeProvider` honors **all**
 * configured providers (Anthropic, Gemini, OpenAI, Qwen, OpenRouter, GitHub
 * Models, Hermes) plus the `LLM_PROVIDER` force-pick — the same effective-env
 * view the server's dispatch cascade uses. This replaced the old per-view
 * `/api/health` probe that only looked at `ANTHROPIC_API_KEY` / `GEMINI_API_KEY`
 * and wrongly forced manual mode for anyone whose only key was, say, OpenRouter.
 *
 * CAR-376 — a configured key can still be rejected by the provider. The server
 * remembers that rejection (`providerProblem` on the same payload) and this
 * module turns a failed AI request into a localized problem + guidance pair
 * while keeping the raw provider detail available for diagnostics.
 *
 * Loaded via <script src> AFTER api.js and BEFORE the views that use it.
 */
(function () {
  const LABELS = {
    anthropic: 'Anthropic', gemini: 'Gemini', openai: 'OpenAI', qwen: 'Qwen',
    openrouter: 'OpenRouter', github: 'GitHub Models', hermes: 'Hermes',
    // v1.216.0 — extended OpenAI-compatible roster.
    deepseek: 'DeepSeek', zai: 'GLM (Z.ai)', kimi: 'Kimi (Moonshot)', minimax: 'MiniMax',
    mistral: 'Mistral', grok: 'Grok (xAI)', together: 'Together', fireworks: 'Fireworks', ollama: 'Ollama',
    // v1.217.0 — Ark pair.
    ark: 'BytePlus Ark', arkcn: 'Volcengine Ark',
  };

  // Same auth-rejection shapes the server classifies (server/lib/provider-health.mjs),
  // repeated client-side so errors that reached us without structured fields
  // (older payloads, SSE frames, tests) still localize to the friendly copy.
  const AUTH_DETAIL_RE = /(?:user not found|invalid[\s_-]*(?:api[\s_-]*)?key|incorrect api key|api[\s_-]*key[\s_-]*(?:is[\s_-]*)?(?:invalid|expired|revoked)|api_key_invalid|invalid_api_key|api key not valid|invalid x-api-key|unauthorized|authentication[\s_-]+(?:error|fail(?:s|ed|ure)?|required)|invalid\s+authentication|no auth credentials|not authorized|invalid bearer|token\s+(?:is\s+)?(?:invalid|expired)|missing api key)/i;

  function label(id) { return LABELS[id] || id || ''; }

  /** Pull a display provider name out of a raw message ("OpenRouter API: …"). */
  function providerFromMessage(detail) {
    const m = /^([A-Za-z][A-Za-z0-9 .()_-]{1,40}?)\s+API:/.exec(String(detail || ''));
    return m ? m[1].trim() : '';
  }

  /**
   * CAR-376 — explain a failed AI request for a user-facing bubble.
   *
   * Returns `{ kind, provider, message, hint, detail }` when the failure is a
   * rejected provider key (localized copy + guidance, raw detail kept apart),
   * or null for everything else. `t` is the view's I18n.t (dict-backed); the
   * fallback uses window.I18n.t when available.
   */
  function explainError(err, t) {
    const tr = typeof t === 'function'
      ? t
      : (k, f) => (window.I18n && window.I18n.t ? window.I18n.t(k, f) : f);
    const data = (err && typeof err === 'object' && err.data && typeof err.data === 'object') ? err.data : {};
    const detail = String(data.error || (err && err.message) || err || '');
    const code = (err && err.code) || data.code || '';
    // `err.status` is OUR server's response status (e.g. 403 from the
    // request guard); only the structured code, a provider-supplied status
    // field, or the provider's own message may classify this as an auth error.
    const providerStatus = data.status;
    const isAuth = code === 'provider_auth' || providerStatus === 401 || AUTH_DETAIL_RE.test(detail);
    if (!isAuth) return null;
    const providerId = data.provider || (err && err.provider) || '';
    const providerLabel = providerId ? label(providerId) : providerFromMessage(detail);
    const message = providerLabel
      ? tr('provider.authRejected', '{provider} rejected the API key.').replace('{provider}', () => providerLabel)
      : tr('provider.authRejectedGeneric', 'The LLM provider rejected the API key.');
    return {
      kind: 'provider_auth',
      provider: providerId || null,
      message,
      hint: tr('provider.authHint', 'Check the key in Settings → API keys or on the Health page.'),
      detail,
    };
  }

  window.ProviderStatus = {
    LABELS,
    /** Display label for a provider id ('openrouter' → 'OpenRouter'). */
    label,
    explainError,
    /**
     * Resolve live-eval availability + the engine that would run.
     * @returns {Promise<{available:boolean, engine:string, activeProvider:(string|null), keysConfigured:string[], problem:object|null}>}
     */
    async live() {
      try {
        const st = await window.API.get('/api/status/providers');
        const p = st && st.activeProvider;
        return {
          available: !!p,
          engine: p ? (LABELS[p] || p) : '',
          activeProvider: p || null,
          keysConfigured: (st && Array.isArray(st.keysConfigured)) ? st.keysConfigured : [],
          problem: (st && st.providerProblem) || null,
        };
      } catch {
        return { available: false, engine: '', activeProvider: null, keysConfigured: [], problem: null };
      }
    },
  };
})();
