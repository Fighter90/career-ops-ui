/**
 * Breezy HR source — CI-isolated tests (fake fetchImpl, no network).
 *
 * Ports the parent career-ops `tests/providers/breezy.test.mjs` work-model
 * cases (parent #7838): live boards set `is_remote` on a HYBRID position too,
 * and the work model is `location.remote_details.value` — "hybrid", "remote"
 * or "remote-location" — with a free-text `label`. Reading `is_remote` alone
 * called a hybrid position Remote; reading the `label` instead of the `value`
 * would not survive a language switch. The work model lands in `location`
 * unless the place already says it, and `workplaceType` follows it (Hybrid,
 * not Remote).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBreezyResponse,
  assertBreezyUrl,
  BREEZY_HOST_RE,
} from '../server/lib/sources/breezy.mjs';

const hybridDetails = { value: 'hybrid', label: 'Hybrid (Some remote, some in person)' };
const bordeaux = {
  name: 'Bordeaux, FR',
  city: 'Bordeaux',
  state: null,
  country: { name: 'France', id: 'FR' },
  is_remote: true,
};

test('parseBreezyResponse: says Hybrid, not Remote, for a hybrid position (parent #7838)', () => {
  const [hybrid, remoteInPlace, remoteAnywhere, flagOnly, valueOnly, saysHybrid, placeless] = parseBreezyResponse([
    { name: 'Data Engineer', url: 'https://acme.breezy.hr/p/a1-data-engineer', location: { ...bordeaux, remote_details: hybridDetails } },
    { name: 'Games Producer', url: 'https://acme.breezy.hr/p/a2-games-producer',
      location: { ...bordeaux, remote_details: { value: 'remote-location', label: 'Fully remote, within chosen location(s)' } } },
    { name: 'Cloud Engineer', url: 'https://acme.breezy.hr/p/a3-cloud-engineer',
      location: {
        name: 'San Jose, CA', city: 'San Jose', state: { id: 'CA', name: 'California' }, country: { name: 'United States', id: 'US' },
        is_remote: true, remote_details: { value: 'remote', label: 'Fully remote, no location restrictions' },
      } },
    { name: 'Support Agent', url: 'https://acme.breezy.hr/p/a4-support-agent',
      location: { name: 'Lisbon, PT', city: 'Lisbon', country: { name: 'Portugal', id: 'PT' }, is_remote: true } },
    { name: 'Account Manager', url: 'https://acme.breezy.hr/p/a5-account-manager',
      location: { name: 'Calgary, AB', city: 'Calgary', country: { name: 'Canada', id: 'CA' }, is_remote: true, remote_details: { value: 'hybrid' } } },
    { name: 'Field Engineer', url: 'https://acme.breezy.hr/p/a6-field-engineer',
      location: { name: 'Austin, TX (Hybrid)', city: 'Austin', country: { name: 'United States', id: 'US' }, is_remote: true, remote_details: hybridDetails } },
    { name: 'Analyst', url: 'https://acme.breezy.hr/p/a7-analyst', location: { is_remote: true, remote_details: hybridDetails } },
  ], 'Acme');

  assert.equal(hybrid.location, 'Bordeaux, FR, France, Hybrid');
  assert.equal(hybrid.isRemote, false, 'a hybrid position is not Remote');
  assert.equal(hybrid.workplaceType, 'Hybrid');

  // `is_remote` is set on a hybrid position too: the VALUE decides, so a
  // "remote-location" position (remote within chosen places) keeps Remote.
  assert.equal(remoteInPlace.location, 'Bordeaux, FR, France, Remote');
  assert.equal(remoteAnywhere.location, 'San Jose, CA, United States, Remote');
  assert.equal(remoteInPlace.isRemote, true);
  assert.equal(remoteInPlace.workplaceType, 'Remote');

  assert.equal(
    flagOnly.location,
    'Lisbon, PT, Portugal, Remote',
    'keeps Remote for is_remote without remote_details',
  );

  assert.equal(
    valueOnly.location,
    'Calgary, AB, Canada, Hybrid',
    'reads the work model from remote_details.value, not its label',
  );
  assert.equal(valueOnly.workplaceType, 'Hybrid');

  assert.equal(
    saysHybrid.location,
    'Austin, TX (Hybrid), United States',
    'does not append Hybrid to a place that already says it',
  );
  assert.equal(saysHybrid.workplaceType, 'Hybrid');

  assert.equal(
    placeless.location,
    'Hybrid',
    'gives a hybrid position with no place the location "Hybrid"',
  );
  assert.equal(placeless.workplaceType, 'Hybrid');
  assert.equal(placeless.isRemote, false);
});

test('parseBreezyResponse: is_remote without a place still reads Remote (baseline)', () => {
  const jobs = parseBreezyResponse(
    [{ name: 'Remote Dev', url: 'https://acme.breezy.hr/p/r1', location: { is_remote: true } }],
    'Acme',
  );
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].location, 'Remote');
  assert.equal(jobs[0].isRemote, true);
  assert.equal(jobs[0].workplaceType, 'Remote');
});

// Parent #10520: the public board's free-text salary mixes annual pay with
// hourly/monthly rates. Only an explicitly annual amount becomes the display
// salary string the salary filter parses; an unclear one is left off rather
// than guessed, and "$" never becomes a currency.
test('parseBreezyResponse: keeps annual salary text, leaves non-annual and unclear pay off', () => {
  const position = { name: 'Coordinator', url: 'https://acme.breezy.hr/p/1-coordinator' };
  const unclear = [
    '$25 / hour', '$3,500 / month', '$50,000', 'N/A', null,
    'Monthly salary: USD 10,000 (plus annual bonus)',
    'Hourly rate: USD 60 (plus annual bonus)',
  ];
  const [range, fixed, ...unknown] = parseBreezyResponse(
    ['$48,000 – $50,000 / year', '€75,000 per year (plus annual bonus)', ...unclear]
      .map((salary) => ({ ...position, salary })),
    'Acme',
  );
  assert.equal(range.salary, '48000–50000', 'annual range without guessing a currency for bare $');
  assert.equal(fixed.salary, '75000 EUR', 'single annual amount keeps its currency');
  assert.equal(unknown.length, unclear.length);
  unknown.forEach((job, i) => assert.equal(job.salary, '', `unclear salary ${JSON.stringify(unclear[i])}`));
});

test('parseBreezyResponse: a non-array body throws instead of reading as an empty board (already in place)', () => {
  assert.throws(() => parseBreezyResponse({ positions: [] }, 'Acme'), /Breezy/);
  assert.throws(() => parseBreezyResponse(null, 'Acme'), /Breezy/);
});

test('assertBreezyUrl: https + anchored <tenant>.breezy.hr only', () => {
  assert.equal(assertBreezyUrl('https://acme.breezy.hr/json'), 'https://acme.breezy.hr/json');
  assert.throws(() => assertBreezyUrl('https://acme.breezy.hr.evil.com/json'), /untrusted hostname/);
  assert.throws(() => assertBreezyUrl('http://acme.breezy.hr/json'), /HTTPS/);
  assert.ok(BREEZY_HOST_RE.test('acme.breezy.hr'));
  assert.ok(!BREEZY_HOST_RE.test('acme.breezy.hr.evil.com'));
});
