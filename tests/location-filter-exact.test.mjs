// Port of parent tests/location-filter-exact.test.mjs (#9168), adapted to
// web-ui's location-only buildLocationFilter:
//   - no URL hint argument (web-ui never passes the Workday path hint),
//   - no parent home-country check (a generic Remote token is still a plain
//     substring match here),
//   - no US-state always_allow expansion.
// `exact:` itself, metro exclusion and the block tier are ported 1:1.
// `exact:` location keywords match the whole location string. A plain keyword
// cannot accept a bare "United States" without also accepting every
// "City, ST, United States" on-site posting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLocationFilter } from '../server/lib/location-filter.mjs';

const config = {
  always_allow: ['Raleigh', 'New York, NY'],
  allow: ['Remote', 'exact:United States', 'EXACT: USA'],
  block: ['London'],
};

test('exact: admits a location that is only the keyword', () => {
  const accepts = buildLocationFilter(config);
  for (const location of ['United States', 'united states', '  United  States. ', 'USA', 'usa,']) {
    assert.equal(accepts(location), true, JSON.stringify(location));
  }
});

test('exact: does not admit a location that merely contains the keyword', () => {
  const accepts = buildLocationFilter(config);
  for (const location of ['San Francisco, CA, United States', 'Chicago, IL, USA', 'United States - Austin', 'Austin, TX']) {
    assert.equal(accepts(location), false, JSON.stringify(location));
  }
});

test('plain keywords and other tiers are unchanged next to exact:', () => {
  const accepts = buildLocationFilter(config);
  assert.equal(accepts('Remote - US'), true);
  assert.equal(accepts('Raleigh, NC'), true);
  assert.equal(accepts('London'), false);
});

test('exact: in block rejects only the whole location', () => {
  const accepts = buildLocationFilter({ block: ['exact:Remote'] });
  assert.equal(accepts('Remote'), false);
  assert.equal(accepts('Remote - US'), true);
});

test('exact: matches only the posting location, never an empty one under strict', () => {
  // The parent asserts the URL hint is never compared; web-ui's filter has no
  // URL-hint argument at all, so the equivalent guard is the empty-location
  // contract under strict mode.
  const accepts = buildLocationFilter({ allow: ['exact:united states'], strict: true });
  assert.equal(accepts(''), false);
  assert.equal(accepts('United States'), true);
});

test('a bare exact: matches nothing', () => {
  const accepts = buildLocationFilter({ allow: ['exact:'] });
  assert.equal(accepts('Paris'), false);
  assert.equal(accepts('Remote'), false);
});

test('an exact: country in always_allow admits only the bare country', () => {
  const accepts = buildLocationFilter({ always_allow: ['exact:United States'], allow: ['Remote'] });
  assert.equal(accepts('United States'), true);
  assert.equal(accepts('San Francisco, CA'), false);
});

test('exact: does not widen through metro expansion', () => {
  const accepts = buildLocationFilter({ allow: ['exact:Austin, TX'] });
  assert.equal(accepts('Austin, TX'), true);
  assert.equal(accepts('Round Rock, TX'), false);
  // A plain keyword keeps its metro expansion.
  const plain = buildLocationFilter({ allow: ['Austin, TX'] });
  assert.equal(plain('Round Rock, TX'), true);
});
