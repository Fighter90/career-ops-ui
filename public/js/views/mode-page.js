/* global Router, API, UI, I18n, HelpHint */
/**
 * Generic factory for the seven modes that share the same UX shape:
 *   form fields → POST /api/mode/:slug → Markdown output with Copy /
 *   Download / Open-in-tab. Pattern follows /#/deep but driven by config.
 *
 * Each mode declares:
 *   slug      — matches modes/{slug}.md and the URL hash
 *   titleKey  — i18n key for the page title
 *   subtitle  — i18n key for the subtitle
 *   fields    — array of { name, type, i18n: { label, placeholder }, required? }
 *
 * Adding a new mode is one config entry + one i18n block, no per-mode
 * view file required.
 *
 * CAR-119 — the page renders through the shared LlmPageKit template
 * (two-column form|result, progress/ETA/cancel run panel, tracker
 * autofill picker). // CAR-119 i18n: this view adds NO dictionary keys of
 * its own; the kit's `llm2.*` strings ship as I18n.t EN fallbacks inside
 * public/js/lib/llm-page-kit.js (dictionaries intentionally not edited in
 * this ticket — see the PR's i18n list).
 */
(function () {
  // v1.22.0 (M-1) — each field carries a `hint` key that maps to a
  // per-field hint paragraph i18n entry. The hint <p> is associated
  // to the control via aria-describedby so screen readers voice the
  // intent when the user focuses the input. The README walkthroughs
  // still own the long-form prose; these strings are the bite-sized
  // version that fits inline.
  const MODES = [
    {
      slug: 'project',
      titleKey: 'project.title',
      subtitleKey: 'project.subtitle',
      hintKey: 'help.hint.modeProject',
      fields: [
        { name: 'idea',        type: 'textarea', i18n: { label: 'project.ideaLbl', placeholder: 'project.ideaPh', hint: 'project.ideaHint' }, required: true, rows: 6 },
        { name: 'targetRole',  type: 'input',    i18n: { label: 'project.roleLbl', placeholder: 'project.rolePh', hint: 'project.roleHint' } },
      ],
    },
    {
      slug: 'training',
      titleKey: 'training.title',
      subtitleKey: 'training.subtitle',
      hintKey: 'help.hint.modeTraining',
      fields: [
        { name: 'course',  type: 'input',    i18n: { label: 'training.courseLbl', placeholder: 'training.coursePh', hint: 'training.courseHint' }, required: true },
        { name: 'goals',   type: 'textarea', i18n: { label: 'training.goalsLbl', placeholder: 'training.goalsPh', hint: 'training.goalsHint' }, rows: 4 },
      ],
    },
    {
      slug: 'followup',
      titleKey: 'followup.title',
      subtitleKey: 'followup.subtitle',
      hintKey: 'help.hint.modeFollowup',
      fields: [
        { name: 'company', type: 'input',    i18n: { label: 'followup.companyLbl', placeholder: 'followup.companyPh', hint: 'followup.companyHint' }, required: true },
        { name: 'role',    type: 'input',    i18n: { label: 'followup.roleLbl', placeholder: 'followup.rolePh', hint: 'followup.roleHint' }, required: true },
        { name: 'lastContact', type: 'input', i18n: { label: 'followup.lastLbl', placeholder: 'followup.lastPh', hint: 'followup.lastHint' },
          // QA BUG-001 — the hint promises "ISO date (YYYY-MM-DD)" and it
          // drives the cadence math in the prompt; a junk value used to
          // sail through to the LLM (and burn a credit). Optional field,
          // but if filled it must be a real ISO date.
          pattern: '^\\d{4}-\\d{2}-\\d{2}$', patternMsgKey: 'followup.lastErr',
          patternMsgFallback: 'Last contact must be an ISO date: YYYY-MM-DD (e.g. 2026-05-19).' },
        { name: 'notes',   type: 'textarea', i18n: { label: 'followup.notesLbl', placeholder: 'followup.notesPh', hint: 'followup.notesHint' }, rows: 4 },
      ],
    },
    {
      // G-011 (v1.15.0): the canonical /#/batch is now the v1.13.0 TSV SPA
      // (server/lib/routes/batch.mjs + public/js/views/batch.js). The
      // legacy mode-prompt builder stays accessible at /#/batch-prompt for
      // any deep-linked bookmarks; a deprecation banner is rendered on top.
      // Scheduled for removal in v1.17.0.
      //
      // v1.17.0 — `serverSlug` decouples the route slug ('batch-prompt')
      // from the server-side mode file name ('batch'). modes/batch.md
      // exists in the parent; modes/batch-prompt.md does not.
      slug: 'batch-prompt',
      serverSlug: 'batch',
      titleKey: 'batch.title',
      subtitleKey: 'batch.subtitle',
      hintKey: 'help.hint.modeBatch',
      deprecation: 'batch-prompt.deprecated',
      fields: [
        { name: 'urls',    type: 'textarea', i18n: { label: 'batch.urlsLbl', placeholder: 'batch.urlsPh', hint: 'batch.urlsHint' }, required: true, rows: 8 },
        { name: 'workers', type: 'input',    i18n: { label: 'batch.workersLbl', placeholder: 'batch.workersPh', hint: 'batch.workersHint' } },
      ],
    },
    {
      slug: 'contacto',
      titleKey: 'contacto.title',
      subtitleKey: 'contacto.subtitle',
      hintKey: 'help.hint.modeContacto',
      fields: [
        { name: 'recipient', type: 'input',    i18n: { label: 'contacto.recipientLbl', placeholder: 'contacto.recipientPh', hint: 'contacto.recipientHint' }, required: true },
        { name: 'company',   type: 'input',    i18n: { label: 'contacto.companyLbl', placeholder: 'contacto.companyPh', hint: 'contacto.companyHint' }, required: true },
        { name: 'role',      type: 'input',    i18n: { label: 'contacto.roleLbl', placeholder: 'contacto.rolePh', hint: 'contacto.roleHint' } },
        { name: 'context',   type: 'textarea', i18n: { label: 'contacto.contextLbl', placeholder: 'contacto.contextPh', hint: 'contacto.contextHint' }, rows: 5 },
      ],
    },
    {
      // I18N-EXPAND / parent-feature port (v1.70.0) — cover-letter mode
      // (parent modes/cover.md, shipped career-ops v1.10.0 + greeting in
      // v1.11.0). Single-shot generic mode: JD + company/role + optional
      // salutation → tailored letter from cv.md / _profile.md.
      slug: 'cover',
      titleKey: 'cover.title',
      subtitleKey: 'cover.subtitle',
      hintKey: 'help.hint.modeCover',
      fields: [
        { name: 'jd',       type: 'textarea', i18n: { label: 'cover.jdLbl', placeholder: 'cover.jdPh', hint: 'cover.jdHint' }, required: true, rows: 8 },
        { name: 'company',  type: 'input',    i18n: { label: 'cover.companyLbl', placeholder: 'cover.companyPh', hint: 'cover.companyHint' }, required: true },
        { name: 'role',     type: 'input',    i18n: { label: 'cover.roleLbl', placeholder: 'cover.rolePh', hint: 'cover.roleHint' } },
        { name: 'greeting', type: 'input',    i18n: { label: 'cover.greetingLbl', placeholder: 'cover.greetingPh', hint: 'cover.greetingHint' } },
      ],
    },
    {
      slug: 'interview-prep',
      titleKey: 'interviewPrep.title',
      subtitleKey: 'interviewPrep.subtitle',
      hintKey: 'help.hint.modeInterviewPrep',
      fields: [
        { name: 'company', type: 'input',    i18n: { label: 'interviewPrep.companyLbl', placeholder: 'interviewPrep.companyPh', hint: 'interviewPrep.companyHint' }, required: true },
        { name: 'role',    type: 'input',    i18n: { label: 'interviewPrep.roleLbl', placeholder: 'interviewPrep.rolePh', hint: 'interviewPrep.roleHint' }, required: true },
        { name: 'stage',   type: 'input',    i18n: { label: 'interviewPrep.stageLbl', placeholder: 'interviewPrep.stagePh', hint: 'interviewPrep.stageHint' } },
      ],
    },
    {
      slug: 'patterns',
      titleKey: 'patterns.title',
      subtitleKey: 'patterns.subtitle',
      hintKey: 'help.hint.modePatterns',
      fields: [
        { name: 'window', type: 'input',    i18n: { label: 'patterns.windowLbl', placeholder: 'patterns.windowPh', hint: 'patterns.windowHint' } },
        { name: 'focus',  type: 'textarea', i18n: { label: 'patterns.focusLbl', placeholder: 'patterns.focusPh', hint: 'patterns.focusHint' }, rows: 4 },
      ],
    },
  ];

  for (const cfg of MODES) {
    Router.register(cfg.slug, () => buildModeView(cfg));
  }

  function buildModeView(cfg) {
    const c = UI.el;
    const t = (k, f) => I18n.t(k, f);
    const fields = {};
    let liveAvailable = false;
    let liveEngine = '';

    // Probe live-eval availability without blocking initial render. When ANY
    // provider is wired up (v1.157.0 — the server's active provider, any of the
    // seven, not just Anthropic/Gemini), flip "▶ Run" to be the PRIMARY button
    // (executes via API, returns Markdown to the browser) and demote the
    // prompt-only flow to a ghost button. The user's expectation on
    // /#/contacto, /#/interview-prep, /#/project, etc. is "do the thing",
    // not "give me a prompt to paste somewhere else".
    window.ProviderStatus.live().then((ls) => {
      liveAvailable = ls.available;
      liveEngine = ls.engine;
      if (liveAvailable) {
        // Promote runLive → primary, demote manualBtn → ghost.
        runLiveBtn.style.display = '';
        runLiveBtn.classList.remove('btn-ghost');
        runLiveBtn.classList.add('btn-primary');
        // Engine name (Anthropic / Gemini) is intentionally hidden — the
        // user just wants "run it", not to think about which provider
        // is wired up. The current engine still surfaces on /#/health
        // for power users.
        runLiveBtn.textContent = '⚡ ' + t('mode.runLive', 'Run live');
        runLiveBtn.title = liveEngine; // hover tooltip keeps the info accessible
        manualBtn.classList.remove('btn-primary');
        manualBtn.classList.add('btn-ghost');
        manualBtn.textContent = t('mode.runManual', 'Generate prompt');
        // Re-order so Run live appears first in the row.
        if (runLiveBtn.parentNode) runLiveBtn.parentNode.insertBefore(runLiveBtn, manualBtn);
        liveAnnounce.textContent = t('mode.liveReadyAnnounce',
          'Live evaluation is now available — the primary button runs it directly.');
      }
    }).catch(() => {});

    function field(spec) {
      // v1.20.0 — WCAG 1.3.1 / 3.3.2: each control gets a stable id so the
      // label can target it via htmlFor. Per-mode prefix keeps ids unique
      // when more than one mode view is in the DOM (Router only mounts one
      // at a time, but defence-in-depth here is cheap).
      // v1.22.0 (M-1) — if the field spec carries `i18n.hint`, render an
      // inline hint paragraph + wire aria-describedby. The hint key is
      // looked up at render time so locale switches refresh both the
      // label and the hint without a re-render.
      const inputId = `mode-${cfg.slug}-${spec.name}`;
      const hintId = spec.i18n.hint ? `${inputId}-hint` : null;
      // U-3 (v1.58.23) — followup.lastContact's placeholder was the
      // frozen ISO date `2026-04-21`. A static placeholder rots: the
      // user reads it as "this is the field's expected format AND a
      // realistic recent value". As time passes the date drifts into
      // the distant past and the example loses its example-ness.
      // Compute today − 14 days for that specific field so the
      // placeholder remains a plausible "last contact" example.
      let placeholder = t(spec.i18n.placeholder, spec.i18n.placeholder);
      if (cfg.slug === 'followup' && spec.name === 'lastContact') {
        const d = new Date();
        d.setDate(d.getDate() - 14);
        placeholder = d.toISOString().slice(0, 10);
      }
      const opts = {
        id: inputId,
        className: spec.type === 'textarea' ? 'textarea' : 'input',
        placeholder,
      };
      if (hintId) opts['aria-describedby'] = hintId;
      if (spec.type === 'textarea') opts.rows = spec.rows || 4;
      const el = c(spec.type, opts);
      fields[spec.name] = el;
      // CAR-130 (1) — any edit anywhere clears the failed-POST marking.
      el.addEventListener('input', clearFieldError);
      el.addEventListener('change', clearFieldError);
      const children = [
        c('label', { htmlFor: inputId }, t(spec.i18n.label, spec.i18n.label)),
        el,
      ];
      if (hintId) {
        children.push(c('p', {
          id: hintId,
          className: 'field-hint',
          style: { color: 'var(--foggy)', fontSize: '13px', margin: '4px 0 0' },
        }, t(spec.i18n.hint, '')));
      }
      return c('div', { className: 'field' }, children);
    }

    const out = c('div');
    // CAR-119 — the run/progress panel mounts above the result pane (its
    // begin() paints synchronously on click, the ≤300 ms criterion).
    const runHost = c('div');
    // CAR-119 review #2 — the layout handle; begin() flips to the Result
    // tab through it (assigned in the return block below).
    let page = null;
    // CAR-94 (5) — cross-button single-flight + stale token, the same shape
    // as deep.js: "Generate prompt", "Run live" and the prompt card's
    // "Show result" all POST /api/mode/:slug; withSpinner disables only the
    // clicked button, so two concurrent paid calls could race and the last
    // resolution clobbered `out`.
    let inFlight = false;
    let runToken = 0;

    function payload() {
      const body = {};
      for (const spec of cfg.fields) body[spec.name] = (fields[spec.name].value || '').trim();
      return body;
    }

    function validate() {
      for (const spec of cfg.fields) {
        const val = fields[spec.name].value.trim();
        if (spec.required && !val) {
          UI.toast(t('mode.required', 'Please fill the required fields'), 'error');
          fields[spec.name].focus();
          return false;
        }
        // QA BUG-001 — optional-but-must-be-well-formed fields (e.g. the
        // followup ISO date). Only enforced when the user typed something.
        if (spec.pattern && val && !new RegExp(spec.pattern).test(val)) {
          UI.toast(t(spec.patternMsgKey, spec.patternMsgFallback || 'Invalid format'), 'error');
          fields[spec.name].focus();
          return false;
        }
      }
      return true;
    }

    // CAR-130 (1) — a failed POST used to surface only as a toast: the
    // offending control kept no visual state (WCAG 3.3.1). The FIRST form
    // control gets aria-invalid="true" + .is-error and receives focus;
    // both are cleared on the next input/change (field() wires the
    // listeners), so a stale red border never outlives the user's edit.
    let errorField = null;
    function clearFieldError() {
      if (!errorField) return;
      errorField.removeAttribute('aria-invalid');
      errorField.classList.remove('is-error');
      errorField = null;
    }
    function markFormError() {
      const first = cfg.fields
        .map((spec) => fields[spec.name])
        .find((el) => el && /^(input|select|textarea)$/i.test(el.tagName));
      if (!first) return;
      clearFieldError();
      errorField = first;
      first.setAttribute('aria-invalid', 'true');
      first.classList.add('is-error');
      first.focus();
    }

    function showResult(title, markdown, slug) {
      out.innerHTML = '';
      const card = c('div', { className: 'card' });
      const actions = [
        c('button', {
          className: 'btn btn-ghost btn-sm',
          // FULL-M6 (deep.js CAR-20 pattern) — writeText awaited: a rejected
          // write (permission denied, non-secure context) must not toast
          // the success message.
          onClick: async () => {
            try { await navigator.clipboard.writeText(markdown); UI.toast(t('eval.copied', 'Copied'), 'success'); }
            catch { UI.toast(t('auto.copyFail', 'Copy failed — select the text and copy manually.'), 'error'); }
          },
        }, '📋 ' + t('eval.copy', 'Copy')),
        c('button', {
          className: 'btn btn-ghost btn-sm',
          onClick: () => {
            const blob = new Blob([markdown], { type: 'text/markdown' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${slug}-${Date.now()}.md`;
            a.click();
            URL.revokeObjectURL(a.href);
          },
        }, '⬇ ' + t('mode.download', 'Download .md')),
      ];
      // Generate-PDF on interview-prep + cover results: both are markdown,
      // rendered through the shared inline markdown→PDF pipeline.
      if ((slug === 'interview-prep' || slug === 'cover') && window.PdfGenerate) {
        actions.push(c('button', {
          className: 'btn btn-primary btn-sm',
          onClick: (e) => {
            window.PdfGenerate.run({
              kind: 'inline', markdown, title, slug, button: e.currentTarget,
            });
          },
        }, '📄 ' + t('common.generatePdf', 'Generate PDF')));
      }
      const header = c('div', { className: 'flex-between mb-3' }, [
        c('strong', null, title),
        c('div', { className: 'flex gap-3' }, actions),
      ]);
      const body = c('div', { className: 'card md', html: UI.md(markdown || '') });
      card.append(header, body);
      out.appendChild(card);
    }

    function showPrompt(prompt, message, slug) {
      out.innerHTML = '';
      // U-8 (v1.58.28) — the generated prompt was rendered inline as an
      // open <pre> block; for the 7 generic mode pages (Project /
      // Training / Patterns / Followup / Interview prep / …) the block
      // routinely runs 1200+ px and pushed the Copy + Run-live buttons
      // far below the fold. Wrap in <details class="prompt-block">
      // collapsed by default so the next-action buttons stay visible.
      // The summary shows the line count so the user knows the prompt
      // exists and how big it is without expanding.
      const lineCount = (prompt || '').split('\n').length;
      const details = c('details', { className: 'prompt-block' }, [
        c('summary', null, t('prompt.show', 'Show prompt') + ` (${lineCount} ${t('prompt.lines', 'lines')})`),
        c('pre', { className: 'console', style: { maxHeight: '60vh', overflow: 'auto' } }, prompt),
      ]);
      out.appendChild(c('div', { className: 'card' }, [
        c('p', { style: { color: 'var(--foggy)' } }, message || ''),
        details,
        c('div', { className: 'flex gap-3 mt-3' }, [
          c('button', {
            className: 'btn btn-primary',
            // FULL-M6 (deep.js CAR-20 pattern) — writeText awaited with a
            // real failure path.
            onClick: async () => {
              try { await navigator.clipboard.writeText(prompt); UI.toast(t('eval.copied', 'Copied'), 'success'); }
              catch { UI.toast(t('auto.copyFail', 'Copy failed — select the text and copy manually.'), 'error'); }
            },
          }, '📋 ' + t('eval.copy', 'Copy prompt')),
          // Re-submits with run:true so the user can hit it after
          // "Generate prompt" without retyping. Errors out cleanly
          // when no API key is wired up.
          c('button', {
            className: 'btn btn-ghost',
            onClick: async (e) => {
              if (!liveAvailable) {
                UI.toast(t('deep.needKey', 'Set ANTHROPIC_API_KEY or GEMINI_API_KEY in .env first'), 'error');
                return;
              }
              await submit(e.currentTarget, true);
            },
          }, '⚡ ' + t('deep.showResult', 'Show result')),
        ]),
      ]));
    }

    async function submit(btn, run) {
      if (!validate()) return;
      if (inFlight) return; // CAR-94 (5) — one paid POST at a time for this view
      inFlight = true;
      const myToken = ++runToken;
      // v1.17.0 — serverSlug (if set) decouples the route hash from the
      // parent modes/<slug>.md filename. Used for /#/batch-prompt →
      // modes/batch.md.
      const apiSlug = cfg.serverSlug || cfg.slug;
      // CAR-119 — run:true is a real LLM call: it gets the shared progress
      // panel (live elapsed/ETA + Cancel wired to an AbortSignal). The
      // prompt-only POST (run:false) is a cheap local build — the plain
      // loading line stays right for it.
      const runCtrl = run
        ? window.LlmPageKit.createRun({ etaSeconds: 150, onBegin: () => page.show('result') }).mount(runHost)
        : null;
      if (!run) {
        // CAR-113 R4 — shimmer block; the localized label rides aria-label.
        out.replaceChildren(window.Skeleton.block(5, t('mode.generating', 'Generating…')));
      }
      try {
        const r = await UI.withSpinner(btn, () => (runCtrl
          ? window.LlmPageKit.run({
              run: runCtrl,
              request: (signal) => window.LlmPageKit.postJSON('/api/mode/' + apiSlug, { ...payload(), run }, signal),
            })
          : API.post('/api/mode/' + apiSlug, { ...payload(), run }, { lang: true })));
        if (myToken !== runToken) return; // a newer run owns `out`
        if (runCtrl && (runCtrl.cancelled || runCtrl.signal.aborted)) return; // CAR-119 — a cancelled run paints nothing more
        const titleStr = `${t(cfg.titleKey)} — ${new Date().toLocaleString()}`;
        if (r && r.markdown) {
          showResult(titleStr, r.markdown, cfg.slug);
        } else {
          showPrompt(r && r.prompt, r && r.message, cfg.slug);
        }
      } catch (e) {
        // CAR-119 review #4 — the kit's fail panel announces the failure;
        // the CAR-130 field marking (pinned) stays the form-side surface.
        if (myToken !== runToken) return;
        markFormError();
      } finally {
        if (myToken === runToken) inFlight = false;
      }
    }

    const manualBtn = c('button', {
      className: 'btn btn-primary',
      onClick: (e) => submit(e.currentTarget, false),
    }, '▶ ' + t('mode.runManual', 'Generate prompt'));

    const runLiveBtn = c('button', {
      className: 'btn btn-ghost',
      style: { display: 'none' },
      onClick: (e) => submit(e.currentTarget, true),
    }, '⚡ ' + t('mode.runLive', 'Run live'));

    // WS2 #40 — the async health probe relabels/reorders the primary
    // button under the user; a keyboard user who already focused it
    // sees it change silently. Announce the change politely.
    const liveAnnounce = c('div', {
      role: 'status', 'aria-live': 'polite', className: 'visually-hidden',
    });

    // G-011: surface a deprecation banner on /#/batch-prompt so anyone
    // hitting the legacy mode-prompt route from an old bookmark sees
    // the migration target.
    const deprecationBanner = cfg.deprecation
      ? c('div', { className: 'card', style: { borderInlineStart: '3px solid var(--warn)', marginBottom: '16px' } }, [
          c('strong', null, '⚠ '),
          c('span', null, t(cfg.deprecation,
            'This route is deprecated. The canonical Batch evaluate page is now at #/batch (TSV editor + parallel runner). This legacy prompt-builder will be removed in v1.17.0.')),
          c('div', { className: 'mt-2' }, [
            c('a', { href: '#/batch', className: 'btn btn-primary btn-sm' },
              '↗ ' + t('batch-prompt.goCanonical', 'Open #/batch')),
          ]),
        ])
      : null;

    // v1.117.0 — the followup mode page gains a deterministic
    // CADENCE BOARD above the LLM form: GET /api/followup shells out to the
    // parent's followup-cadence.mjs and reports per-application urgency
    // (urgent / overdue / waiting / cold). Fail-soft: without the parent
    // script the board shows an honest "not available" note; the Seed button
    // is the explicit user action that writes data/follow-ups.md pins.
    const cadenceBoard = cfg.slug === 'followup' ? (() => {
      const box = c('div', { className: 'card', style: { marginBottom: 'var(--space-4)' } });
      const seedBtn = c('button', { className: 'btn btn-ghost btn-sm', type: 'button' }, t('fu.seedBackfill', 'Seed follow-up dates'));
      const refreshBtn = c('button', { className: 'btn btn-ghost btn-sm', type: 'button' }, '↻ ' + t('fu.refresh', 'Refresh'));
      // v1.227.0 — a due-only lens over the same relayed data. followup-cadence.mjs
      // already ranks urgency; showing all of it buried the rows that need a nudge
      // today. Off by default so the full board stays the landing view.
      const dueOnlyBox = c('input', { type: 'checkbox', id: 'fu-due-only' });
      const dueOnly = c('label', {
        htmlFor: 'fu-due-only',
        style: { display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' },
      }, [dueOnlyBox, c('span', null, t('fu.dueOnly', 'Due only'))]);
      const head = c('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', margin: '0 0 10px' } }, [
        c('strong', null, t('fu.boardTitle', 'Cadence board')), refreshBtn, seedBtn, dueOnly,
      ]);
      const body = c('div', null, c('p', { style: { color: 'var(--foggy)' } }, t('fu.loading', 'Loading cadence…')));
      box.appendChild(head);
      box.appendChild(body);
      const URG_ICON = { urgent: '🔴', overdue: '🟠', waiting: '🟡', cold: '🔵' };
      async function load() {
        let d = null;
        let aliases = {};
        try {
          const [followupRes, stagesRes] = await Promise.all([
            API.get('/api/followup'),
            API.get('/api/tracker/stages').catch(() => null),
          ]);
          d = followupRes;
          aliases = (stagesRes && stagesRes.aliases) || {};
        } catch { d = null; }
        body.innerHTML = '';
        if (!d || d.available !== true) {
          // CAR-21 (v1.243.0) — reason-aware: not-found stays muted;
          // timeout / script-error surface with the server's detail.
          const reason = (d && d.reason) || '';
          const notFound = !reason || reason === 'script-not-found';
          body.appendChild(c('p', {
            style: { color: notFound ? 'var(--foggy)' : 'var(--danger, #d9534f)', margin: '0' },
          }, notFound
            ? t('fu.unavailable', 'Cadence data is not available — the parent career-ops scripts were not found next to this app.')
            : t('common.error', 'Error') + ': ' + (d.detail || reason)));
          seedBtn.disabled = true;
          return;
        }
        seedBtn.disabled = false;
        const m = d.metadata || {};
        body.appendChild(c('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '0 0 10px' } }, [
          c('span', { className: 'chip' }, `🔴 ${t('fu.urgent', 'urgent')}: ${m.urgent || 0}`),
          c('span', { className: 'chip' }, `🟠 ${t('fu.overdue', 'overdue')}: ${m.overdue || 0}`),
          c('span', { className: 'chip' }, `🟡 ${t('fu.waiting', 'waiting')}: ${m.waiting || 0}`),
          c('span', { className: 'chip' }, `🔵 ${t('fu.cold', 'cold')}: ${m.cold || 0}`),
        ]));
        const all = Array.isArray(d.entries) ? d.entries : [];
        const FV = window.FollowupView;
        // 'Due' is the urgency followup-cadence.mjs computed (urgent/overdue) —
        // never the tracker status, which is applied/responded/interview and so
        // would match nothing.
        const entries = (dueOnlyBox.checked && FV ? FV.selectDueFollowups(all, 100) : all).slice(0, 100);
        if (!entries.length) {
          body.appendChild(c('p', { style: { color: 'var(--foggy)', margin: '0' } },
            t('fu.empty', 'Nothing actionable — no applications need a follow-up right now.')));
          // Nothing is due, but something may be scheduled — name the nearest one
          // rather than leaving the user to re-read the full board for it.
          const next = FV ? FV.pickNextUpcoming(all) : null;
          if (next) {
            body.appendChild(c('p', { style: { color: 'var(--foggy)', margin: '6px 0 0' } },
              t('fu.nextUpcoming', 'Next up: #{num} {company} on {date}.')
                .replace('{num}', String(next.num ?? next.appNum ?? ''))
                .replace('{company}', String(next.company || ''))
                .replace('{date}', String(next.nextFollowupDate || ''))));
          }
          return;
        }
        const headRow = c('tr', null,
          ['#', t('fu.colCompany', 'Company'), t('fu.colRole', 'Role'), t('fu.colStatus', 'Status'), t('fu.colUrgency', 'Urgency'), t('fu.colNext', 'Days to next')]
            .map((h) => c('th', { style: { textAlign: 'start' } }, h)));
        const rows = entries.map((e) => c('tr', null, [
          // followup-cadence.mjs emits `num` (the tracker row number); `appNum`
          // was never in its payload, so this cell rendered blank from v1.117.0
          // until v1.228.0. Both are read so either shape works.
          c('td', null, String(e.num ?? e.appNum ?? '')),
          c('td', null, String(e.company || '')),
          c('td', null, String(e.role || '')),
          c('td', null, (window.TrackerStages && typeof window.TrackerStages.statusLabel === 'function'
            ? window.TrackerStages.statusLabel(e.status, t, aliases)
            : String(e.status || ''))),
          c('td', null, `${URG_ICON[e.urgency] || ''} ${String(e.urgency || '')}`),
          c('td', { style: { fontVariantNumeric: 'tabular-nums' } }, e.daysUntilNext == null ? '—' : String(e.daysUntilNext)),
        ]));
        body.appendChild(c('div', { className: 'table-wrap' }, c('table', { className: 'tbl' }, [c('thead', null, headRow), c('tbody', null, rows)])));
      }
      refreshBtn.addEventListener('click', load);
      dueOnlyBox.addEventListener('change', load);
      seedBtn.addEventListener('click', async () => {
        seedBtn.disabled = true;
        try {
          await API.post('/api/followup/seed', { backfill: true });
          UI.toast(t('fu.seeded', 'Follow-up dates seeded'), 'success');
          await load();
        } catch (e) {
          UI.toast((e && e.message) || String(e), 'error');
        } finally { seedBtn.disabled = false; }
      });
      load();
      return box;
    })() : null;

    // CAR-119 — autofill: modes that carry company/role fields get the
    // tracker combobox; picking an application fills those inputs. Modes
    // without either field (project / training / patterns / batch-prompt)
    // render nothing.
    const pickerTargets = cfg.fields.filter((f) => f.name === 'company' || f.name === 'role');
    const picker = (window.LlmPageKit && pickerTargets.length)
      ? window.LlmPageKit.jobPicker({
          map: { company: 'company', role: 'role' },
          fields,
        })
      : null;

    return c('div', null, [
      liveAnnounce,
      // CAR-51 #1 (v1.247.0) — ONE time/cost pattern: ⏱ ETA + cost hint in a
      // meta line under the view title (was an orphan row inside the card).
      c('header', { className: 'page-header' }, [
        c('div', null, [
          HelpHint.title(t(cfg.titleKey), cfg.hintKey),
          c('p', { className: 'page-subtitle' }, t(cfg.subtitleKey)),
          UI.pageMeta(t,
            c('span', { className: 'advisor-eta' }, '⏱ ' + t('advisor.eta', '~2–4 min')),
            UI.providerCostHint(t)),
        ]),
      ]),
      // CAR-119 — the shared AI-page template: form (sticky) | result,
      // "Input / Result" tabs below 1280 px. begin() flips to the Result
      // tab (review #2) so the run panel never paints into a hidden pane.
      page = window.LlmPageKit.layout({
        form: c('div', null, [deprecationBanner, cadenceBoard, picker, c('div', { className: 'card' }, [
          ...cfg.fields.map(field),
          c('div', { className: 'flex gap-3' }, [manualBtn, runLiveBtn]),
        ])]),
        result: c('div', null, [runHost, out]),
      }).root,
    ]);
  }
})();
