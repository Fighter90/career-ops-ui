/**
 * Liveness HARD pattern + Computrabajo Apply control + trust allowlist —
 * parent-sync wave CAR-282 (career-ops #7097, #7382, #7841).
 *
 * #7097 — a trailing "?" makes "Applications closed?" a question, not a closure
 * notice: Phenom career sites (Truist) print it on every search page, so the
 * question form is boilerplate chrome and a live search page must not read
 * expired (a false `expired` is written to scan history as skipped_expired and
 * filters the real job out of every later scan).
 *
 * #7382 — Computrabajo labels Apply "Postularme". Without a pattern for it
 * every live posting read no_apply_control and was dropped from scans
 * (parent measured 16 of 83 on 2026-11-18). The label counts at the START of
 * the control only, so a help link "¿Cómo postularme?" is not an Apply button.
 *
 * #7841 — `*.myworkdaysite.com` is a Workday tenant host (the web-ui workday
 * source already emits such URLs), so it belongs in the default ATS allowlist
 * and must not read as a company↔domain mismatch.
 *
 * CI-isolated: pure functions only, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveness } from '../server/lib/liveness-core.mjs';
import { buildTrustValidator } from '../server/lib/trust-validator.mjs';

// A body long enough to clear MIN_CONTENT_CHARS (300) so the content-length
// heuristic cannot confound the pattern being isolated.
const PAD = 'Requisitos del puesto: administrar y mantener la infraestructura de servidores físicos y virtuales, redes, storage y servicios en la nube. ';

const URL = 'https://careers.truist.com/us/en/search-results?keywords=R0120897';
const classify = (bodyText, applyControls = []) => classifyLiveness({
  status: 200,
  requestedUrl: URL,
  finalUrl: URL,
  bodyText,
  applyControls,
});

test('#7097 — the question form is not an expired verdict', () => {
  const v = classify("Search results\nApplications closed? Don't see what you're looking for? Sign up for our talent community.\n" + PAD.repeat(4));
  assert.notEqual(v.result, 'expired');
});

test('#7097 — statements that applications are closed still read as expired', () => {
  for (const msg of ['Applications closed', 'Applications are closed.', 'This application is closed for this role.']) {
    const v = classify(`${msg}\n${PAD.repeat(4)}`);
    assert.equal(v.result, 'expired', msg);
    assert.equal(v.code, 'expired_body', msg);
  }
});

test('#7382 — "Postularme" marks a live Computrabajo posting active', () => {
  const computrabajoUrl = 'https://ar.computrabajo.com/ofertas-de-trabajo/oferta-de-trabajo-de-administrador-de-infraestructura-y-seguridad-it-en-rosario-003A801106BD682E61373E686DCF3405';
  for (const label of ['Postularme', 'Postularme ahora']) {
    const v = classifyLiveness({
      status: 200,
      requestedUrl: computrabajoUrl,
      finalUrl: computrabajoUrl,
      bodyText: PAD.repeat(4),
      applyControls: ['Guardar', label],
    });
    assert.equal(v.result, 'active', label);
    assert.equal(v.code, 'apply_control_visible', label);
  }
});

test('#7382 — the "¿Cómo postularme?" help link is not an Apply control', () => {
  const computrabajoUrl = 'https://ar.computrabajo.com/ofertas-de-trabajo/oferta-de-trabajo-de-administrador-de-infraestructura-y-seguridad-it-en-rosario-003A801106BD682E61373E686DCF3405';
  const v = classifyLiveness({
    status: 200,
    requestedUrl: computrabajoUrl,
    finalUrl: computrabajoUrl,
    bodyText: PAD.repeat(4),
    applyControls: ['Guardar', '¿Cómo postularme?'],
  });
  assert.equal(v.result, 'uncertain');
  assert.equal(v.code, 'no_apply_control');
});

test('#7841 — myworkdaysite.com is in the default ATS allowlist, no company↔domain mismatch', () => {
  const v = buildTrustValidator({ enabled: true })({
    url: 'https://wd5.myworkdaysite.com/recruiting/acme/External/job/Remote/Engineer_R-1',
    company: 'Acme Co',
  });
  assert.equal(v.flags.includes('company_domain_mismatch'), false);
  assert.equal(v.level, 'high');
});
