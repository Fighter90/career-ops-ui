/**
 * CAR-376 — remember when the active LLM provider rejected our API key.
 *
 * A configured key passing the local shape check (`isUsableKey`) proves the
 * user pasted something; it does not prove the provider accepts it. When a
 * real call answers 401 or an auth-shaped error (OpenRouter's "User not
 * found", OpenAI's "Incorrect API key", …), the header badge and chat errors
 * need to say so instead of claiming a healthy "Live eval" state.
 *
 * State is deliberately in-memory and per provider: a restart (or a key save
 * via /api/config) clears it, a successful call through the same provider
 * clears it, and only auth-class failures set it. Diagnostics carry a
 * redacted, bounded provider message (never a key fragment) so the UI can
 * keep it behind a Details disclosure.
 */

/** Error code sent on 502 responses for a rejected provider key. */
export const PROVIDER_AUTH_CODE = 'provider_auth';

/** Message patterns that mean "we sent credentials and they were rejected". */
const AUTH_ERROR_RE = /(?:user not found|invalid[\s_-]*(?:api[\s_-]*)?key|incorrect api key|api[\s_-]*key[\s_-]*(?:is[\s_-]*)?(?:invalid|expired|revoked)|api_key_invalid|invalid_api_key|api key not valid|invalid x-api-key|unauthorized|authentication[\s_-]+(?:error|fail(?:s|ed|ure)?|required)|invalid\s+authentication|no auth credentials|not authorized|invalid bearer|token\s+(?:is\s+)?(?:invalid|expired)|missing api key)/i;

const failures = new Map();

function statusCode(status) {
  if (status === null || status === undefined || status === '') return null;
  const n = Number(status);
  return Number.isInteger(n) && n >= 100 && n <= 599 ? n : null;
}

/**
 * Strip credential-shaped tokens from a provider error before it is stored
 * or served. `/api/status/providers` is a status endpoint; a provider reply
 * such as OpenAI's "Incorrect API key provided: sk-…" must not relay the
 * fragment to every page load.
 */
export function sanitizeProviderMessage(message) {
  return String(message || '')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1***')
    .replace(/\b(sk|rk|pk)-(?:proj-|live-|test-)?[A-Za-z0-9._*-]+/g, '$1-***')
    .replace(/\b(gsk|xai|hf|tgp|fw)([-_])[A-Za-z0-9_-]{12,}\b/g, '$1$2***')
    .replace(/\bAIza[0-9A-Za-z_-]{8,}\b/g, 'AIza***')
    .replace(/\b((?:api[\s_-]*key|token|secret)(?:\s+provided)?\s*[:=]\s*)(?!(?:expired|invalid|missing|revoked|required)(?:[_\s]|$))[A-Za-z0-9._~+/-]{6,}/gi, '$1***')
    // Bare 32+ char keys (Mistral-style) — no hyphens/underscores so model
    // and deployment ids survive, while mixed letter+digit secrets are masked.
    .replace(/\b(?=[A-Za-z0-9]{32,}\b)(?=[A-Za-z0-9]*[0-9])(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]+\b/g, '***')
    .slice(0, 300);
}

/**
 * Classify a provider failure. Returns `'auth'` only when the provider
 * rejected our credentials: HTTP 401, or an auth-shaped error message.
 * HTTP 403 is not blanket-classified — providers also use it for moderation
 * refusals ("Input was flagged") — but a 403 whose message names an auth
 * failure is still caught by the message pattern. Timeouts, rate limits, 5xx
 * outages and quota errors are not key problems.
 */
export function classifyProviderFailure({ status, error } = {}) {
  const code = statusCode(status);
  if (code === 401) return 'auth';
  if (AUTH_ERROR_RE.test(String(error || ''))) return 'auth';
  return null;
}

/**
 * Record a provider call failure. Auth failures become the active provider
 * problem; anything else leaves existing state untouched (a 5xx after a key
 * rejection does not make the rejected key healthy).
 * @returns {{provider:string, kind:'auth', status:number|null, message:string, at:string}|null}
 */
export function recordProviderFailure(provider, { error, status } = {}) {
  if (!provider) return null;
  const kind = classifyProviderFailure({ status, error });
  if (!kind) return null;
  const entry = {
    provider: String(provider),
    kind,
    status: statusCode(status),
    message: sanitizeProviderMessage(error),
    at: new Date().toISOString(),
  };
  failures.set(entry.provider, entry);
  return { ...entry };
}

/** A successful call proves the key works again — clear the provider's problem. */
export function recordProviderSuccess(provider) {
  if (provider) failures.delete(String(provider));
}

/** The recorded problem for a provider, or null. Returns a copy (no mutation). */
export function getProviderProblem(provider) {
  if (!provider) return null;
  const entry = failures.get(String(provider));
  return entry ? { ...entry } : null;
}

/** Forget every recorded provider problem (config key save, tests). */
export function clearProviderProblems() {
  failures.clear();
}

/**
 * Extra fields for a 502 provider-error JSON response so the client can
 * localize the failure and refresh the header without parsing free text.
 */
export function providerErrorFields(result) {
  const out = {};
  if (result && result.mode) out.provider = result.mode;
  if (result && result.mode && result.code) out.code = result.code;
  return out;
}
