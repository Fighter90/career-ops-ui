/**
 * The everyday-English country aliases (parent #7532) in
 * `server/lib/sources/_country.mjs`. CLDR names several countries their long
 * or local way ("Türkiye", "Czechia", "Côte d’Ivoire", "Hong Kong SAR
 * China", "Macao SAR China"), while boards write "Turkey", "Czech Republic",
 * "Hong Kong"… `isCountryKeyword` feeds location-filter.mjs's
 * `countryOnlyAllow` worldwide-label fallback, so an allow list written in
 * these everyday words must still count as country-only — and the substring
 * matcher must still see them.
 *
 * Pure lookups: no network, no filesystem, no parent project.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { buildLocationFilter } from '../server/lib/location-filter.mjs';

let isCountryKeyword;
let isAssignedCountryCode;

before(async () => {
  ({ isCountryKeyword, isAssignedCountryCode } = await import('../server/lib/sources/_country.mjs'));
});

// The ten pairs parent #7532 added upstream.
const ALIASES = [
  ['turkey', 'TR'],
  ['czech republic', 'CZ'],
  ['ivory coast', 'CI'],
  ['uae', 'AE'],
  ['hong kong', 'HK'],
  ['macau', 'MO'],
  ['macao', 'MO'],
  ['palestine', 'PS'],
  ['myanmar', 'MM'],
  ['burma', 'MM'],
];

test('isCountryKeyword: the everyday-English aliases are countries (parent #7532)', () => {
  for (const [alias] of ALIASES) {
    assert.equal(isCountryKeyword(alias), true, alias);
    assert.equal(isCountryKeyword(alias.toUpperCase()), true, `${alias} is case-folded`);
  }
});

test('isCountryKeyword: the aliases stay exact-name — near-misses are not countries', () => {
  assert.equal(isCountryKeyword('turkeyish'), false, 'exact names only, no substring match');
  assert.equal(isCountryKeyword('macau peninsula'), false);
  assert.equal(isCountryKeyword('hongkong'), false, 'the no-space spelling is not the alias');
  assert.equal(isCountryKeyword('myanmar border town'), false);
});

test('isAssignedCountryCode: assigned ISO alpha-2 codes only, not aggregates (parent #7745)', () => {
  for (const code of ['TR', 'CZ', 'HK', 'US', 'DE', 'XK']) {
    assert.equal(isAssignedCountryCode(code), true, code);
  }
  for (const code of ['EU', 'UN', 'ZZ', 'TURKEY', 'tr', '', null, undefined]) {
    assert.equal(isAssignedCountryCode(code), false, String(code));
  }
});

test('location_filter: an allow list written in alias words still counts as country-only (worldwide fallback)', () => {
  // A country-only allow list accepts the whole-label worldwide fallback, so
  // "Remote (worldwide)" passes a Turkey-only allow list spelled the everyday
  // way. Before the aliases, isCountryKeyword('turkey') was false, so the
  // list was not country-only and the fallback never fired.
  const turkeyOnly = buildLocationFilter({ allow: ['Turkey'] });
  assert.equal(turkeyOnly('Remote (worldwide)'), true);
  assert.equal(turkeyOnly('Istanbul, Turkey'), true);
  assert.equal(turkeyOnly('Berlin, Germany'), false);

  const hongKongOnly = buildLocationFilter({ allow: ['Hong Kong'] });
  assert.equal(hongKongOnly('Remote (worldwide)'), true);
  assert.equal(hongKongOnly('Kowloon, Hong Kong'), true);
  assert.equal(hongKongOnly('Shanghai, China'), false);
});
