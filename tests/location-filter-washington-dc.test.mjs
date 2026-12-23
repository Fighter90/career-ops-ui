/**
 * Parent #7293/#7296 — Washington, DC in `location_filter`.
 *
 * The city part of Washington, DC is the name of a US state, so two things
 * used to go wrong in the substring idiom:
 *   - `block: ["DC"]` missed "Washington, D.C.": "DC" compiled as an ISO code
 *     (or, lowercase, as a plain substring that never appears in "D.C.").
 *   - `allow: ["Washington"]`, written for the state, admitted every DC
 *     posting through the city name.
 *
 * Ported in web-ui's substring idiom (the parent's URL-hint half has no
 * counterpart here — web-ui passes no hint — and the parent's US-state
 * expansion (USPS table) stays a documented no-port, so the parent's
 * "a US always_allow still admits DC" case is not portable).
 *
 * Pure module test — no CAREER_OPS_ROOT, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLocationFilter } from '../server/lib/location-filter.mjs';

const DC_SPELLINGS = [
  'Washington, District of Columbia',
  'Washington, DC',
  'Washington, D.C.',
  'Washington DC',
  'Washington D.C. Metro Area',
  'Washington,DC',
  'Washington (DC)',
  'Washington - DC',
  'Washington \u2013 D.C.',
];

test('allow "Washington" (the state) no longer admits Washington, DC', () => {
  const filter = buildLocationFilter({ allow: ['Washington', 'Seattle'] });
  for (const loc of DC_SPELLINGS) assert.equal(filter(loc), false, loc);
});

test('allow "Washington" still admits places in Washington State', () => {
  const filter = buildLocationFilter({ allow: ['Washington'] });
  assert.equal(filter('Seattle, Washington'), true);
  assert.equal(filter('Spokane, Washington'), true);
  assert.equal(filter('Seattle, Washington, United States'), true);
  assert.equal(filter('Washington'), true, 'a bare state name');
});

test('a multi-place posting passes on its Washington State part', () => {
  const filter = buildLocationFilter({ allow: ['Washington'] });
  assert.equal(filter('Seattle, Washington; Washington, District of Columbia'), true);
  assert.equal(filter('Washington, DC · Olympia, Washington'), true);
  assert.equal(filter('Seattle, Washington; Washington (DC)'), true);
});

test('"WA" is not read as the state, so "Seattle, WA" needs its own entry', () => {
  const filter = buildLocationFilter({ allow: ['Washington'] });
  assert.equal(filter('Seattle, WA'), false, 'unchanged from before the fix');
  assert.equal(filter('Seattle, WA; Washington, DC'), false, 'no longer admitted through the DC city name');
  const withWa = buildLocationFilter({ allow: ['Washington', 'WA'] });
  assert.equal(withWa('Seattle, WA; Washington, DC'), true);
});

test('always_allow "Washington" does not rescue a blocked DC posting', () => {
  const filter = buildLocationFilter({ always_allow: ['Washington'], block: ['District of Columbia', 'DC'] });
  for (const loc of DC_SPELLINGS) assert.equal(filter(loc), false, loc);
  assert.equal(filter('Seattle, Washington'), true);
});

test('block "Washington" still blocks both, so no block gets weaker', () => {
  const filter = buildLocationFilter({ block: ['Washington'] });
  assert.equal(filter('Washington, DC'), false);
  assert.equal(filter('Seattle, Washington'), false);
});

test('an allow entry naming the city keeps matching it', () => {
  const cases = [
    ['Washington, DC', 'Washington, DC'],
    ['Washington DC', 'Washington DC'],
    ['District of Columbia', 'Washington, District of Columbia'],
    ['DC', 'Washington, DC'],
    ['D.C.', 'Washington, D.C.'],
  ];
  for (const [entry, loc] of cases) {
    const filter = buildLocationFilter({ allow: [entry] });
    assert.equal(filter(loc), true, `allow ${entry} vs ${loc}`);
  }
});

test('"DC" and "D.C." match either spelling, in any case', () => {
  for (const entry of ['DC', 'D.C.', 'dc', 'd.c.', 'D.C']) {
    const filter = buildLocationFilter({ block: [entry] });
    assert.equal(filter('Washington, DC'), false, `block ${entry} vs DC`);
    assert.equal(filter('Washington, D.C.'), false, `block ${entry} vs D.C.`);
    assert.equal(filter('Remote (DC area)'), false, `block ${entry} vs (DC area)`);
    assert.equal(filter('Seattle, WA'), true, `block ${entry} vs Seattle`);
    assert.equal(filter('Madison, Wisconsin'), true, `block ${entry} vs a word containing dc letters`);
  }
  const hard = buildLocationFilter({ always_allow: ['United States'], block_hard: ['DC'] });
  assert.equal(hard('Washington, D.C.'), false, 'block_hard DC vs D.C.');
});
