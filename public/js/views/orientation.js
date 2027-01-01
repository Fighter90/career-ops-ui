/* global Router, API, UI, I18n, ReportExport, HelpHint */
/**
 * #/orientation — Career orientation profile (v1.96.0, Epic 27).
 *
 * Generates an AI career-orientation profile from the user's own CV + profile
 * (+ two-pager + memory) via POST /api/orientation/generate: best-fit career
 * vectors, a career-type leaning, recommended roles, professional strengths,
 * working-style tendencies, and development moves. It is an AI reflection of how
 * the CV reads — NOT a psychometric test — and it never fabricates measured
 * scores. Export the profile to Markdown / PDF / clipboard.
 *
 * CAR-119 — the page renders through the shared LlmPageKit template:
 * two-column form|result and a progress/ETA/Cancel run panel over the
 * generate POST (AbortSignal-wired). No form fields → no tracker autofill;
 * nothing is saved → no history drawer (the profile is export-only by design).
 * // CAR-119 i18n: no new dictionary keys — the kit's `llm2.*` strings ship
 * as I18n.t EN fallbacks inside public/js/lib/llm-page-kit.js.
 */
Router.register('orientation', async () => {
  const c = UI.el;
  const t = (k, f) => I18n.t(k, f);

  // CAR-54 #1 (v1.247.0) — designed empty state (tracker pattern: title +
  // hint + CTA) instead of a blank page under the CTA. The Generate button
  // lives inside the box until a result replaces it.
  const genBtn = c('button', { className: 'btn btn-primary', type: 'button' }, t('orient.generate', 'Generate profile'));
  const out = c('div');
  // CAR-119 — run/progress host for the generate POST.
  const runHost = c('div');
  // CAR-94 (7) — the button used to live INSIDE the content every attempt
  // replaced (emptyState.replaceChildren): the catch path left the spinner
  // forever and the retry button was gone with it, and success left no way
  // to regenerate. The box is now [status, genBtnRow] — only `status` is
  // replaced per attempt; the (re)load affordance stays visible under it on
  // every path.
  const status = c('div');
  const genBtnRow = c('div', { style: { marginTop: '12px' } }, [genBtn]);
  const emptyState = c('div', { className: 'empty', style: { margin: '16px 0 0' } }, [status, genBtnRow]);
  const showStatus = (...children) => status.replaceChildren(...children);
  showStatus(
    c('strong', null, t('orient.emptyTitle', 'No orientation profile yet')),
    c('p', { style: { margin: '8px 0 0' } },
      t('orient.emptyHint', 'Generate one to see which career vectors, roles, and strengths your own CV and profile point to.')),
  );

  // CAR-51 #1 (v1.247.0) — the ⏱ ETA rides the shared meta line under the
  // view title, same as #/evaluate, #/deep and the mode pages.
  const root = c('div');
  root.appendChild(HelpHint.title(t('orient.title', 'Career orientation'), 'help.hint.orientation'));
  root.appendChild(c('p', { className: 'page-subtitle' },
    t('orient.subtitle', 'Which directions fit you — inferred from your own CV and profile: best-fit career vectors, recommended roles, strengths, and how your CV reads. A reflection, not a psychometric test.')));
  root.appendChild(UI.pageMeta(t,
    c('span', { className: 'eta-hint', title: t('common.etaTitle', 'Typical generation time') },
      '⏱ ' + t('common.eta', '~{n}s').replace('{n}', '30'))));
  // CAR-119 — the shared AI-page template: form (sticky) | result,
  // "Input / Result" tabs below 1280 px.
  const page = window.LlmPageKit.layout({
    form: emptyState,
    result: c('div', null, [runHost, out]),
  });
  root.appendChild(page.root);
  root.appendChild(c('p', { style: { color: 'var(--foggy)', fontSize: '12px', margin: '12px 0 0' } },
    t('orient.note', 'This reads your CV, profile, two-pager, and memory note — it never invents facts and never reports measured test scores. Nothing is saved; export it if you want to keep it.')));

  let currentMd = '';
  genBtn.addEventListener('click', async () => {
    genBtn.disabled = true;
    // CAR-119 — the shared run panel (live elapsed/ETA + Cancel) rides the
    // result column while the profile generates.
    const runCtrl = window.LlmPageKit.createRun({ etaSeconds: 30, onBegin: () => page.show('result') }).mount(runHost);
    showStatus(c('div', { className: 'loading' }, t('orient.running', 'Generating your profile…')));
    out.innerHTML = ''; // a re-run replaces the previous profile instead of appending below it
    try {
      const res = await window.LlmPageKit.run({
        run: runCtrl,
        // CAR-119 review #4 — the empty-state box (pinned CAR-94.7 surface)
        // announces the failure; the kit stays silent.
        failPaint: false,
        request: (signal) => window.LlmPageKit.postJSON('/api/orientation/generate', { run: true }, signal),
      });
      if (runCtrl.cancelled || runCtrl.signal.aborted) { showStatus(); return; }
      showStatus(); // CAR-94 (7) — the box shrinks to the reload button
      if (res && res.markdown) {
        currentMd = res.markdown;
        out.appendChild(c('div', { className: 'card md', html: UI.md(res.markdown), style: { padding: '16px' } }));
        out.appendChild(ReportExport.actionsBar(() => currentMd, () => t('orient.title', 'Career orientation'), t));
      } else if (res && res.prompt) {
        const dump = c('textarea', { className: 'input', rows: '18', readonly: 'readonly', style: { width: '100%', fontFamily: 'monospace', fontSize: '12px' } }, res.prompt);
        A11yDump.label(dump, t('a11y.readonlyOutput', 'Generated result — read only'));
        out.appendChild(c('p', { style: { color: 'var(--foggy)', margin: '0 0 8px' } },
          (res.message) || t('export.manual', 'No API key set — copy this prompt into any LLM, then paste the result back.')));
        out.appendChild(dump);
      }
    } catch (err) {
      // CAR-94 (7) — the error replaces the spinner INSIDE the box, with the
      // re-enabled button right below it: retry stays available.
      // CAR-431 — a rejected provider key is explained in the user's language
      // with next steps; the raw provider text stays behind a Details toggle.
      const explain = (window.ProviderStatus && typeof window.ProviderStatus.explainError === 'function')
        ? window.ProviderStatus.explainError(err, t) : null;
      if (explain) {
        showStatus(c('div', null, [
          c('div', { style: { fontWeight: '600', marginBottom: '4px' } }, explain.message),
          c('div', { style: { marginBottom: '8px' } }, explain.hint),
          c('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' } }, [
            c('a', { href: '#/config?tab=api-keys' }, t('provider.authCta', 'Open Settings →')),
            c('a', { href: '#/health' }, t('provider.healthCta', 'Open Health')),
          ]),
          explain.detail ? c('details', null, [
            c('summary', { style: { cursor: 'pointer', fontSize: '12px', color: 'var(--foggy)' } }, t('toast.details', 'Details')),
            c('code', { style: { display: 'block', marginTop: '4px', fontSize: '12px', overflowWrap: 'anywhere' } }, explain.detail),
          ]) : null,
        ]));
      } else {
        showStatus(c('p', { style: { color: 'var(--danger, #d9534f)', margin: '0' } },
          (err && err.message) || t('orient.failed', 'Could not generate the profile')));
      }
    } finally { genBtn.disabled = false; }
  });

  return root;
});
