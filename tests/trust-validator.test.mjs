/**
 * Trust validator (v1.76.0 — parent career-ops v1.13.0 parity).
 * Annotate-only: scores 0-100, flags, level. Never drops a job.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrustValidator, classifyTrustLevel, validateUrl, matchesDomainList, companyMatchesHostname,
  asciiFoldForHostname,
} from '../server/lib/trust-validator.mjs';

test('classifyTrustLevel thresholds', () => {
  assert.equal(classifyTrustLevel(100), 'high');
  assert.equal(classifyTrustLevel(90), 'high');
  assert.equal(classifyTrustLevel(75), 'medium');
  assert.equal(classifyTrustLevel(60), 'medium');
  assert.equal(classifyTrustLevel(59), 'low');
});

test('validateUrl + matchesDomainList + companyMatchesHostname', () => {
  assert.equal(validateUrl('https://x.com/a').valid, true);
  assert.equal(validateUrl('ftp://x').valid, false);
  assert.equal(validateUrl('not a url').valid, false);
  assert.equal(matchesDomainList('abc.bit.ly', ['bit.ly']), true);
  assert.equal(matchesDomainList('bit.ly', ['bit.ly']), true);
  assert.equal(matchesDomainList('safe.com', ['bit.ly']), false);
  assert.equal(companyMatchesHostname('Acme Corp', 'careers.acme.com'), true);
  assert.equal(companyMatchesHostname('Acme', 'jobs.zzz.io'), false);
});

test('company↔hostname fold: accented / non-decomposing letters match their ASCII domain', () => {
  // The previous `[^a-z0-9 ]` strip DELETED these letters instead of folding them,
  // so an accented company on its own domain was wrongly flagged for a mismatch.
  assert.equal(asciiFoldForHostname('Işık'), 'isik');              // Turkish dotless ı — the reported bug
  assert.equal(companyMatchesHostname('Işık', 'isik.com.tr'), true);
  assert.equal(companyMatchesHostname('Société Générale', 'societegenerale.com'), true);
  assert.equal(companyMatchesHostname('Æther', 'aether.io'), true); // non-decomposing æ → ae
  // A fully non-Latin name folds to '' → not evaluable → no flag (returns true).
  assert.equal(asciiFoldForHostname('株式会社'), '');
  assert.equal(companyMatchesHostname('株式会社', 'anyhost.com'), true);
  // A genuine mismatch still flags.
  assert.equal(companyMatchesHostname('Şirket', 'unrelated-domain.io'), false);
});

test('disabled/absent config → no-op (100/high, no flags)', () => {
  for (const cfg of [undefined, null, { enabled: false }]) {
    const v = buildTrustValidator(cfg)({ url: 'https://bit.ly/x', company: 'Zzz' });
    assert.deepEqual(v, { score: 100, flags: [], level: 'high' });
  }
});

test('enabled: missing url → missing_apply_url, low', () => {
  const v = buildTrustValidator({ enabled: true })({ url: '', company: 'Acme' });
  assert.deepEqual(v.flags, ['missing_apply_url']);
  assert.equal(v.score, 60);
  assert.equal(v.level, 'medium');
});

test('enabled: suspicious shortener domain flagged', () => {
  const v = buildTrustValidator({ enabled: true })({ url: 'https://bit.ly/job', company: 'bit' });
  assert.ok(v.flags.includes('suspicious_domain'));
  assert.ok(v.score <= 75);
});

test('enabled: company↔domain mismatch (non-ATS host) flagged', () => {
  const v = buildTrustValidator({ enabled: true })({ url: 'https://randomsite.xyz/apply', company: 'Acme Corp' });
  assert.ok(v.flags.includes('company_domain_mismatch'));
});

test('enabled: ATS-hosted url skips the mismatch check', () => {
  const v = buildTrustValidator({ enabled: true })({ url: 'https://boards.greenhouse.io/acme/jobs/1', company: 'Totally Different' });
  assert.equal(v.flags.includes('company_domain_mismatch'), false);
  assert.equal(v.level, 'high');
});

test('custom suspicious_domains/ats_allowlist overrides honoured', () => {
  const v = buildTrustValidator({ enabled: true, suspicious_domains: ['evil.test'] })({ url: 'https://evil.test/x', company: 'evil' });
  assert.ok(v.flags.includes('suspicious_domain'));
});

test('recruitmentplatform.com (TalentLink) is in the default ATS allowlist — parent PR #6790 parity', () => {
  // A TalentLink tenant posting (acme.recruitmentplatform.com) must not be
  // penalised for a company↔domain mismatch: the employer's brand and the
  // vendor's tenant host never share a name.
  const v = buildTrustValidator({ enabled: true })({ url: 'https://acme.recruitmentplatform.com/details.html?jobId=1', company: 'Acme Co' });
  assert.equal(v.flags.includes('company_domain_mismatch'), false);
  assert.equal(v.level, 'high');
});

test('the five ATS hosts the parent allowlists are trusted here too, on a host that shares no word with the company', () => {
  // Each company name is deliberately absent from the host, so the
  // company↔domain check WOULD fire without the allowlist entry — the previous
  // recruitmentplatform.com case passed on a name coincidence, which proves
  // nothing about the list.
  for (const [url, company] of [
    ['https://globex.careers.hibob.com/jobs/0b1c2d3e-0000-4000-8000-000000000001', 'Initech Ltd'],
    ['https://globex.hirehive.com/backend-engineer-berlin-Ab12Cd', 'Initech Ltd'],
    ['https://join.com/companies/globex/12345678-backend-engineer', 'Initech Ltd'],
    ['https://recruiting.paylocity.com/recruiting/jobs/Details/123456/Globex/Engineer', 'Initech Ltd'],
    ['https://globex.recruitmentplatform.com/details.html?jobId=1', 'Initech Ltd'],
  ]) {
    const v = buildTrustValidator({ enabled: true })({ url, company });
    assert.equal(v.flags.includes('company_domain_mismatch'), false, url);
    assert.equal(v.score, 100, url);
    assert.equal(v.level, 'high', url);
  }

  // The web-ui-only entries the parent does not carry are kept.
  for (const url of [
    'https://globex.comeet.co/jobs/ABC-123',
    'https://globex.personio.com/job/123456',
    'https://globex.personio.de/job/123456',
    'https://globex.solid.jobs/jobs/123456',
  ]) {
    const v = buildTrustValidator({ enabled: true })({ url, company: 'Initech Ltd' });
    assert.equal(v.flags.includes('company_domain_mismatch'), false, url);
  }

  // A host that is not on the list still gets the mismatch flag, so the gate
  // above is reading the list rather than skipping the check wholesale.
  const unknown = buildTrustValidator({ enabled: true })({ url: 'https://globex.example.test/jobs/1', company: 'Initech Ltd' });
  assert.equal(unknown.flags.includes('company_domain_mismatch'), true);
});

test('kula.ai (Kula) is in the default ATS allowlist — CAR-316, parent #7291', () => {
  // A Kula tenant posting (careers.kula.ai/<slug>/<id>) must not be penalised
  // for a company↔domain mismatch: the employer's brand and the vendor's
  // tenant host never share a name.
  const v = buildTrustValidator({ enabled: true })({ url: 'https://careers.kula.ai/exampleco/4315', company: 'ExampleCo' });
  assert.equal(v.flags.includes('company_domain_mismatch'), false);
  assert.equal(v.level, 'high');
});

test('velorahr.com (VeloraHR) is in the default ATS allowlist — CAR-317, parent #7336', () => {
  // A VeloraHR tenant posting (<tenant>.career.velorahr.com/<slug>/offers/<id>)
  // must not be penalised for a company↔domain mismatch: the employer's brand
  // and the vendor's tenant host never share a name.
  const v = buildTrustValidator({ enabled: true })({
    url: 'https://ibm.career.velorahr.com/ibm-1/offers/1',
    company: 'International Business Machines',
  });
  assert.equal(v.flags.includes('company_domain_mismatch'), false);
  assert.equal(v.score, 100);
  assert.equal(v.level, 'high');
});
