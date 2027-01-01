/**
 * Issue #728 — up-front thinking can exhaust the 2000-token scoring cap on
 * Claude Sonnet 5.5 (the default model). claude-sonnet-5-5 thinks by default
 * and its thinking tokens count against max_tokens; the scoring step is capped
 * at 2000, so up-front thinking could consume the whole budget before any
 * answer text. The fix:
 *   - anthropic.mjs: model capability-aware thinking/output_config body
 *     builder + wiring into the Messages request;
 *   - llm-dispatch.mjs: forward thinking/effort to Anthropic ONLY;
 *   - eval-two-step.mjs: operator knobs for caps and thinking/effort, with a
 *     per-step default (scoring off, render auto).
 *
 * CI-isolated: mkdtemp CAREER_OPS_ROOT with cv.md; injected fetch / local
 * 127.0.0.1 stub; no network, no real keys.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { scoringFixture, renderBodyFixture, isScoringCall } from './helpers/eval-two-step-stub.mjs';

let anthropicThinkingBody, runAnthropic, modelAcceptsBetweenTools, modelSupportsEffort,
  modelCannotDisableThinking, modelNeedsExplicitThinking, effectiveAnthropicModel;
let runActiveProvider;
let runTwoStepEvaluation, evalScoringMaxTokens, evalRenderMaxTokens, evalStepThinking, evalEffort;
let ROOT;

const ENV_KEYS = [
  'CAREER_OPS_ROOT', 'LLM_PROVIDER', 'ANTHROPIC_API_KEY', 'ANTHROPIC_MODEL',
  'ANTHROPIC_THINKING', 'ANTHROPIC_EFFORT', 'EVAL_SCORING_MAX_TOKENS', 'EVAL_RENDER_MAX_TOKENS',
  'EVAL_SCORE_CACHE', 'EVAL_SCORE_SAMPLES', 'EVAL_SCORE_SEED',
  'HERMES_API_KEY', 'HERMES_BASE_URL',
];
let savedEnv = {};

before(async () => {
  ROOT = mkdtempSync(resolve(tmpdir(), 'issue728-thinking-'));
  for (const d of ['config', 'data', 'modes', 'reports']) mkdirSync(resolve(ROOT, d), { recursive: true });
  writeFileSync(resolve(ROOT, 'cv.md'), '# CV\n');
  writeFileSync(resolve(ROOT, 'config', 'profile.yml'), 'candidate:\n  full_name: Test\n');
  writeFileSync(resolve(ROOT, 'portals.yml'), 'tracked_companies: []\n');
  writeFileSync(resolve(ROOT, 'data', 'applications.md'), '');
  writeFileSync(resolve(ROOT, 'data', 'pipeline.md'), '# pipeline\n');
  for (const m of ['_shared', 'oferta']) writeFileSync(resolve(ROOT, 'modes', `${m}.md`), `# ${m}\n`);
  for (const k of ENV_KEYS) {
    savedEnv[k] = process.env[k];
    delete process.env[k];
  }
  process.env.CAREER_OPS_ROOT = ROOT;
  ({
    anthropicThinkingBody, runAnthropic, modelAcceptsBetweenTools, modelSupportsEffort,
    modelCannotDisableThinking, modelNeedsExplicitThinking, effectiveAnthropicModel,
  } = await import('../server/lib/anthropic.mjs'));
  ({ runActiveProvider } = await import('../server/lib/llm-dispatch.mjs'));
  ({
    runTwoStepEvaluation, evalScoringMaxTokens, evalRenderMaxTokens, evalStepThinking, evalEffort,
  } = await import('../server/lib/eval-two-step.mjs'));
});

after(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  try { rmSync(ROOT, { recursive: true, force: true }); } catch {}
});

function jsonResponse(body) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

const okAnthropic = (text = 'ok') => jsonResponse({ content: [{ type: 'text', text }], stop_reason: 'end_turn' });

// ── anthropicThinkingBody — pure model capability matrix ────────────────────

test('issue-728: sonnet-5-5 off sends between_tools (not the rejected disabled type)', () => {
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'off' }),
    { thinking: { type: 'between_tools' } },
  );
  // "disabled" is rejected with a 400 by the API — it must never be emitted.
  assert.notEqual(anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'off' }).thinking?.type, 'disabled');
});

test('issue-728: sonnet-5-5 off clamps explicit effort xhigh/max to high (effort must be <= high)', () => {
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'off', effort: 'max' }),
    { thinking: { type: 'between_tools' }, output_config: { effort: 'high' } },
  );
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'off', effort: 'xhigh' }),
    { thinking: { type: 'between_tools' }, output_config: { effort: 'high' } },
  );
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'off', effort: 'low' }),
    { thinking: { type: 'between_tools' }, output_config: { effort: 'low' } },
  );
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'off', effort: 'HIGH' }),
    { thinking: { type: 'between_tools' }, output_config: { effort: 'high' } },
    'effort is normalized case-insensitively',
  );
});

test('issue-728: opus-5-5 off cannot disable thinking — defaults effort low, never sends thinking', () => {
  const out = anthropicThinkingBody('claude-opus-5-5', { thinking: 'off' });
  assert.deepEqual(out, { output_config: { effort: 'low' } });
  assert.equal('thinking' in out, false);
  assert.deepEqual(
    anthropicThinkingBody('claude-opus-5-5', { thinking: 'off', effort: 'high' }),
    { output_config: { effort: 'high' } },
    'explicit effort is respected',
  );
});

test('issue-728: sonnet-4-6 off sends nothing; on sends enabled with 1024 <= budget < maxTokens', () => {
  assert.deepEqual(anthropicThinkingBody('claude-sonnet-4-6', { thinking: 'off' }), {});
  assert.deepEqual(anthropicThinkingBody('claude-sonnet-4-6', { thinking: 'auto' }), {});
  assert.deepEqual(anthropicThinkingBody('claude-sonnet-4-6', {}), {});

  const on = anthropicThinkingBody('claude-sonnet-4-6', { thinking: 'on', maxTokens: 8192 });
  assert.equal(on.thinking.type, 'enabled');
  const budget = on.thinking.budget_tokens;
  assert.ok(Number.isInteger(budget) && budget >= 1024 && budget < 8192, `budget ${budget}`);
  assert.equal(on.output_config, undefined, 'sonnet-4-6 has no output_config.effort support');

  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-4-6', { thinking: 'on', maxTokens: 1024 }),
    {},
    'a cap at/below 1024 cannot fit a thinking budget',
  );
  const tight = anthropicThinkingBody('claude-sonnet-4-6', { thinking: 'on', maxTokens: 1500 });
  assert.equal(tight.thinking.budget_tokens, 1024);
  assert.ok(tight.thinking.budget_tokens < 1500);
});

test('issue-728: sonnet-5-5 on emits no thinking field (thinks by default); explicit effort passes through', () => {
  assert.deepEqual(anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'on' }), {});
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'on', effort: 'max' }),
    { output_config: { effort: 'max' } },
    'the off-mode clamp does not apply while thinking is on',
  );
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'auto', effort: 'medium' }),
    { output_config: { effort: 'medium' } },
  );
  assert.deepEqual(anthropicThinkingBody('claude-sonnet-5-5', {}), {});
  assert.equal('thinking' in anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'on' }), false);
});

test('issue-728: unknown/future models are untouched; effort only goes to effort-capable models', () => {
  assert.deepEqual(anthropicThinkingBody('claude-future-model', { thinking: 'off', effort: 'high' }), {});
  assert.deepEqual(anthropicThinkingBody('claude-future-model', { thinking: 'on', maxTokens: 8192 }), {});
  assert.deepEqual(anthropicThinkingBody('claude-future-model', { thinking: 'auto', effort: 'low' }), {});
  assert.deepEqual(anthropicThinkingBody('claude-opus-4-7', { thinking: 'off', effort: 'low' }), {});
  assert.deepEqual(anthropicThinkingBody('', { thinking: 'off', effort: 'low' }), {});
  assert.deepEqual(anthropicThinkingBody(undefined, { thinking: 'on', maxTokens: 8192 }), {});
  // effort is ignored for a model that does not support output_config.
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-4-6', { thinking: 'on', effort: 'high', maxTokens: 8192 }),
    { thinking: { type: 'enabled', budget_tokens: 4096 } },
  );
  // invalid effort values are ignored.
  assert.deepEqual(anthropicThinkingBody('claude-sonnet-5-5', { thinking: 'auto', effort: 'banana' }), {});
  assert.deepEqual(
    anthropicThinkingBody('claude-opus-5-5', { thinking: 'off', effort: 'banana' }),
    { output_config: { effort: 'low' } },
  );
});

test('issue-728: dated model ids follow the same capability rules', () => {
  assert.deepEqual(
    anthropicThinkingBody('claude-sonnet-5-5-20260201', { thinking: 'off' }),
    { thinking: { type: 'between_tools' } },
  );
  assert.deepEqual(
    anthropicThinkingBody('claude-opus-5-5-20260201', { thinking: 'off' }),
    { output_config: { effort: 'low' } },
  );
  const on = anthropicThinkingBody('claude-sonnet-4-6-20260101', { thinking: 'on', maxTokens: 8192 });
  assert.equal(on.thinking?.type, 'enabled');
  assert.equal(modelAcceptsBetweenTools('claude-sonnet-5-5-20260201'), true);
  assert.equal(modelAcceptsBetweenTools('claude-opus-5-5'), false);
  assert.equal(modelCannotDisableThinking('claude-opus-5-5-20260201'), true);
  assert.equal(modelNeedsExplicitThinking('claude-sonnet-4-6-20260101'), true);
  assert.equal(modelSupportsEffort('claude-sonnet-5-5-20260201'), true);
  assert.equal(modelSupportsEffort('claude-sonnet-4-6'), false);
  assert.equal(effectiveAnthropicModel({ model: 'claude-opus-5-5' }), 'claude-opus-5-5');
  assert.equal(effectiveAnthropicModel({}), 'claude-sonnet-5-5');
});

// ── runAnthropic — request body wiring ──────────────────────────────────────

test('issue-728: runAnthropic spreads thinking/output_config fields into the request body', async () => {
  const sent = [];
  const fakeFetch = async (_url, opts) => {
    sent.push(JSON.parse(opts.body));
    return okAnthropic();
  };

  const r1 = await runAnthropic('hi', { apiKey: 'sk', model: 'claude-sonnet-5-5', thinking: 'off', fetchImpl: fakeFetch });
  assert.equal(r1.error, null);
  assert.deepEqual(sent[0].thinking, { type: 'between_tools' });
  assert.equal('output_config' in sent[0], false);

  const r2 = await runAnthropic('hi', { apiKey: 'sk', model: 'claude-opus-5-5', thinking: 'off', fetchImpl: fakeFetch });
  assert.equal(r2.error, null);
  assert.deepEqual(sent[1].output_config, { effort: 'low' });
  assert.equal('thinking' in sent[1], false);

  const r3 = await runAnthropic('hi', { apiKey: 'sk', model: 'claude-sonnet-4-6', thinking: 'on', maxTokens: 8192, fetchImpl: fakeFetch });
  assert.equal(r3.error, null);
  assert.equal(sent[2].thinking.type, 'enabled');
  assert.ok(sent[2].thinking.budget_tokens >= 1024 && sent[2].thinking.budget_tokens < 8192);

  const r4 = await runAnthropic('hi', { apiKey: 'sk', model: 'claude-sonnet-5-5', thinking: 'off', effort: 'max', fetchImpl: fakeFetch });
  assert.equal(r4.error, null);
  assert.deepEqual(sent[3].output_config, { effort: 'high' });

  // No opts → no thinking / output_config fields at all on the default model.
  const r5 = await runAnthropic('hi', { apiKey: 'sk', fetchImpl: fakeFetch });
  assert.equal(r5.error, null);
  assert.equal(sent[4].model, 'claude-sonnet-5-5');
  assert.equal('thinking' in sent[4], false);
  assert.equal('output_config' in sent[4], false);
});

test('issue-728: explicitly enabled thinking drops a pinned temperature (Messages API requires default temperature)', async () => {
  let body;
  const fakeFetch = async (_url, opts) => {
    body = JSON.parse(opts.body);
    return okAnthropic();
  };
  const r = await runAnthropic('hi', { apiKey: 'sk', model: 'claude-sonnet-4-6', thinking: 'on', temperature: 0, maxTokens: 8192, fetchImpl: fakeFetch });
  assert.equal(r.error, null);
  assert.equal(body.thinking?.type, 'enabled');
  assert.equal('temperature' in body, false, 'temperature must be omitted with enabled thinking');
});

// ── llm-dispatch — Anthropic-only forwarding ────────────────────────────────

test('issue-728: llm-dispatch forwards thinking/effort ONLY through the Anthropic branch (source-static)', () => {
  const src = readFileSync(resolve('server/lib/llm-dispatch.mjs'), 'utf8');
  const block = src.match(/if \(chosen\.mode === 'anthropic'\) \{[\s\S]*?\n  \}/);
  assert.ok(block, 'an anthropic-only forwarding block exists');
  assert.match(block[0], /runOpts\.thinking = thinking/);
  assert.match(block[0], /runOpts\.effort = effort/);
  assert.equal((src.match(/runOpts\.thinking\s*=/g) || []).length, 1, 'thinking is assigned in exactly one (guarded) place');
  assert.equal((src.match(/runOpts\.effort\s*=/g) || []).length, 1, 'effort is assigned in exactly one (guarded) place');
});

test('issue-728: runActiveProvider forwards thinking/effort to Anthropic on the wire', async () => {
  const realFetch = globalThis.fetch;
  const sent = [];
  process.env.LLM_PROVIDER = 'claude';
  process.env.ANTHROPIC_API_KEY = 'sk-ant-api03-test-key-0123456789abcdef';
  delete process.env.ANTHROPIC_MODEL;
  globalThis.fetch = async (_url, opts) => {
    sent.push(JSON.parse(opts.body));
    return okAnthropic();
  };
  try {
    const r = await runActiveProvider('hello', { thinking: 'off', effort: 'high', maxTokens: 512 });
    assert.equal(r.error, undefined);
    assert.equal(r.mode, 'anthropic');
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0].thinking, { type: 'between_tools' });
    assert.deepEqual(sent[0].output_config, { effort: 'high' });
    assert.equal(sent[0].max_tokens, 512);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.LLM_PROVIDER;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_MODEL;
  }
});

test('issue-728: a non-Anthropic provider never receives thinking/effort in its request body', async () => {
  let received = null;
  const stub = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      received = JSON.parse(body);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({
        choices: [{ message: { content: 'ok' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 1, completion_tokens: 1 },
      }));
    });
  });
  await new Promise((r) => stub.listen(0, '127.0.0.1', r));
  const prev = {
    LLM_PROVIDER: process.env.LLM_PROVIDER,
    HERMES_API_KEY: process.env.HERMES_API_KEY,
    HERMES_BASE_URL: process.env.HERMES_BASE_URL,
  };
  process.env.LLM_PROVIDER = 'hermes';
  process.env.HERMES_API_KEY = 'stub-key-123456';
  process.env.HERMES_BASE_URL = `http://127.0.0.1:${stub.address().port}/v1`;
  try {
    const r = await runActiveProvider('hello', { thinking: 'off', effort: 'high' });
    assert.equal(r.error, undefined);
    assert.equal(r.mode, 'hermes');
    assert.ok(received, 'the stub provider received the request');
    assert.equal('thinking' in received, false);
    assert.equal('output_config' in received, false);
    assert.equal('effort' in received, false);
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    stub.closeAllConnections?.();
    await new Promise((r) => stub.close(r));
  }
});

// ── eval-two-step — pure knobs ──────────────────────────────────────────────

test('issue-728: evalScoringMaxTokens default 2000, env override + clamp, explicit on defaults 8192', () => {
  assert.equal(evalScoringMaxTokens({}), 2000);
  assert.equal(evalScoringMaxTokens({}, 'off'), 2000);
  assert.equal(evalScoringMaxTokens({}, 'auto'), 2000);
  assert.equal(evalScoringMaxTokens({}, 'on'), 8192, 'explicit thinking on needs headroom above 2000');
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: '4096' }), 4096);
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: '4096' }, 'on'), 4096, 'explicit cap wins over the on-default');
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: '10' }), 256, 'clamped low');
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: '999999' }), 32768, 'clamped high');
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: 'junk' }), 2000);
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: 'junk' }, 'on'), 8192);
  assert.equal(evalScoringMaxTokens({}, 'off', 'claude-sonnet-5-5'), 2000);
  assert.equal(evalScoringMaxTokens({}, 'off', 'claude-sonnet-4-6'), 2000, 'opt-in thinking model stays at 2000 when off');
  assert.equal(evalScoringMaxTokens({}, 'off', 'claude-opus-5-5'), 8192, 'always-thinking model needs headroom even when thinking off');
  assert.equal(evalScoringMaxTokens({ EVAL_SCORING_MAX_TOKENS: '4096' }, 'off', 'claude-opus-5-5'), 4096, 'explicit cap wins over the model default');
});

test('issue-728: evalRenderMaxTokens env override + clamp; unset keeps the caller budget', () => {
  assert.equal(evalRenderMaxTokens(16384, {}), 16384);
  assert.equal(evalRenderMaxTokens(32768, {}), 32768, 'locale-aware caller budget survives');
  assert.equal(evalRenderMaxTokens(16384, { EVAL_RENDER_MAX_TOKENS: '8192' }), 8192);
  assert.equal(evalRenderMaxTokens(32768, { EVAL_RENDER_MAX_TOKENS: '8192' }), 8192, 'override wins');
  assert.equal(evalRenderMaxTokens(16384, { EVAL_RENDER_MAX_TOKENS: '1' }), 256, 'clamped low');
  assert.equal(evalRenderMaxTokens(16384, { EVAL_RENDER_MAX_TOKENS: '999999' }), 32768, 'clamped high');
  assert.equal(evalRenderMaxTokens(16384, { EVAL_RENDER_MAX_TOKENS: 'junk' }), 16384);
});

test('issue-728: thinking/effort env knobs — per-step defaults and validation', () => {
  assert.equal(evalStepThinking('scoring', {}), 'off');
  assert.equal(evalStepThinking('render', {}), 'auto');
  assert.equal(evalStepThinking('scoring', { ANTHROPIC_THINKING: 'auto' }), 'off');
  assert.equal(evalStepThinking('render', { ANTHROPIC_THINKING: 'auto' }), 'auto');
  assert.equal(evalStepThinking('scoring', { ANTHROPIC_THINKING: 'off' }), 'off');
  assert.equal(evalStepThinking('render', { ANTHROPIC_THINKING: 'off' }), 'off');
  assert.equal(evalStepThinking('scoring', { ANTHROPIC_THINKING: 'on' }), 'on');
  assert.equal(evalStepThinking('render', { ANTHROPIC_THINKING: 'on' }), 'on');
  assert.equal(evalStepThinking('scoring', { ANTHROPIC_THINKING: 'ON' }), 'on', 'case-insensitive');
  assert.equal(evalStepThinking('scoring', { ANTHROPIC_THINKING: 'junk' }), 'off', 'invalid → auto default');
  assert.equal(evalStepThinking('render', { ANTHROPIC_THINKING: 'junk' }), 'auto', 'invalid → auto default');
  assert.equal(evalEffort({}), null);
  for (const e of ['low', 'medium', 'high', 'xhigh', 'max']) {
    assert.equal(evalEffort({ ANTHROPIC_EFFORT: e }), e);
  }
  assert.equal(evalEffort({ ANTHROPIC_EFFORT: 'HIGH' }), 'high', 'case-insensitive');
  assert.equal(evalEffort({ ANTHROPIC_EFFORT: 'junk' }), null, 'invalid ignored');
});

// ── end-to-end two-step over Anthropic with a fake fetch (no network) ───────

const JD = 'Senior Platform Engineer at Acme. Kubernetes, Go, on-call. '.repeat(3);
const LONG_LINE = 'The candidate meets the requirement with direct platform evidence: owned the service end to end, ran on-call for it, and migrated the stack to the posted tooling. '.repeat(3);

function anthropicTwoStepFetch(captured) {
  const scoringJson = JSON.stringify(scoringFixture({ company: 'Acme', role: 'Engineer', score: 4.0 }));
  const body = renderBodyFixture({ line: LONG_LINE });
  return async (_url, opts) => {
    const req = JSON.parse(opts.body);
    const prompt = (req.messages || []).flatMap((m) => (
      typeof m.content === 'string' ? [m.content] : (m.content || []).map((b) => b.text || '')
    )).join('\n');
    const scoring = isScoringCall(prompt);
    captured.push({ req, scoring });
    return okAnthropic(scoring ? scoringJson : body);
  };
}

async function withAnthropicEnv(overrides, fn) {
  const keys = ENV_KEYS.filter((k) => k !== 'CAREER_OPS_ROOT');
  const prev = {};
  for (const k of keys) prev[k] = process.env[k];
  const realFetch = globalThis.fetch;
  const next = {
    LLM_PROVIDER: 'claude',
    ANTHROPIC_API_KEY: 'sk-ant-api03-test-key-0123456789abcdef',
    EVAL_SCORE_CACHE: '0',
    EVAL_SCORE_SAMPLES: '1',
    ...overrides,
  };
  for (const k of keys) {
    if (next[k] === undefined) delete process.env[k];
    else process.env[k] = next[k];
  }
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
    for (const k of keys) {
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    }
  }
}

test('issue-728: default two-step on sonnet-5-5 — scoring off (between_tools, 2000), render auto (no fields)', async () => {
  await withAnthropicEnv({}, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    const r = await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.equal(scoring.length, 1, 'one scoring sample (EVAL_SCORE_SAMPLES=1)');
    assert.equal(render.length, 1);
    assert.equal(scoring[0].req.model, 'claude-sonnet-5-5');
    assert.deepEqual(scoring[0].req.thinking, { type: 'between_tools' });
    assert.equal('output_config' in scoring[0].req, false);
    assert.equal(scoring[0].req.max_tokens, 2000);
    assert.equal('thinking' in render[0].req, false);
    assert.equal('output_config' in render[0].req, false);
    assert.equal(render[0].req.max_tokens, 16384);
    assert.equal(r.scoring.company, 'Acme');
  });
});

test('issue-728: ANTHROPIC_THINKING=off sends between_tools on both steps (sonnet-5-5)', async () => {
  await withAnthropicEnv({ ANTHROPIC_THINKING: 'off' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.deepEqual(scoring[0].req.thinking, { type: 'between_tools' });
    assert.equal(scoring[0].req.max_tokens, 2000);
    assert.deepEqual(render[0].req.thinking, { type: 'between_tools' });
    assert.equal(render[0].req.max_tokens, 16384);
  });
});

test('issue-728: ANTHROPIC_THINKING=on raises the default scoring cap to 8192 and enables sonnet-4-6 thinking', async () => {
  await withAnthropicEnv({ ANTHROPIC_THINKING: 'on' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.equal(scoring[0].req.max_tokens, 8192, 'explicit on + no cap env → 8192 default');
    // sonnet-5-5 thinks by default: no thinking block needed when on.
    assert.equal('thinking' in scoring[0].req, false);
    assert.equal('thinking' in render[0].req, false);
  });

  await withAnthropicEnv({ ANTHROPIC_THINKING: 'on', ANTHROPIC_MODEL: 'claude-sonnet-4-6' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.equal(scoring[0].req.model, 'claude-sonnet-4-6');
    assert.equal(scoring[0].req.thinking.type, 'enabled');
    assert.ok(scoring[0].req.thinking.budget_tokens >= 1024 && scoring[0].req.thinking.budget_tokens < 8192);
    assert.equal(render[0].req.thinking.type, 'enabled');
    assert.ok(render[0].req.thinking.budget_tokens >= 1024 && render[0].req.thinking.budget_tokens < 16384);
  });
});

test('issue-728: ANTHROPIC_EFFORT=max — scoring clamps to high under between_tools; render keeps max under auto', async () => {
  await withAnthropicEnv({ ANTHROPIC_EFFORT: 'max' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.deepEqual(scoring[0].req.thinking, { type: 'between_tools' });
    assert.deepEqual(scoring[0].req.output_config, { effort: 'high' });
    assert.equal('thinking' in render[0].req, false);
    assert.deepEqual(render[0].req.output_config, { effort: 'max' });
  });
});

test('issue-728: EVAL_SCORING_MAX_TOKENS and EVAL_RENDER_MAX_TOKENS override the step budgets', async () => {
  await withAnthropicEnv({ EVAL_SCORING_MAX_TOKENS: '4096', EVAL_RENDER_MAX_TOKENS: '2048' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05', maxTokens: 32768 });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.equal(scoring[0].req.max_tokens, 4096);
    assert.deepEqual(scoring[0].req.thinking, { type: 'between_tools' });
    assert.equal(render[0].req.max_tokens, 2048, 'env override wins over the caller/locale budget');
  });
});

test('issue-728: opus-5-5 default — scoring effort low, always-thinking cap 8192; render untouched', async () => {
  await withAnthropicEnv({ ANTHROPIC_MODEL: 'claude-opus-5-5' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.equal(scoring[0].req.model, 'claude-opus-5-5');
    assert.equal('thinking' in scoring[0].req, false);
    assert.deepEqual(scoring[0].req.output_config, { effort: 'low' });
    assert.equal(scoring[0].req.max_tokens, 8192, 'always-thinking model gets the thinking-sized cap');
    assert.equal('thinking' in render[0].req, false);
    assert.equal('output_config' in render[0].req, false);
  });
});

test('issue-728: opus-5-5 with ANTHROPIC_EFFORT=high respects the explicit effort on both steps', async () => {
  await withAnthropicEnv({ ANTHROPIC_MODEL: 'claude-opus-5-5', ANTHROPIC_EFFORT: 'high' }, async () => {
    const captured = [];
    globalThis.fetch = anthropicTwoStepFetch(captured);
    await runTwoStepEvaluation(JD, 'en', { today: '2026-11-05' });
    const scoring = captured.filter((c) => c.scoring);
    const render = captured.filter((c) => !c.scoring);
    assert.deepEqual(scoring[0].req.output_config, { effort: 'high' });
    assert.equal('thinking' in scoring[0].req, false);
    assert.deepEqual(render[0].req.output_config, { effort: 'high' });
    assert.equal('thinking' in render[0].req, false);
  });
});
