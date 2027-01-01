// CAR-286 / parent career-ops #7367 — align `isPrivateOrLoopbackHost` with the
// parent's `isBlockedAddress` (providers/_ip-guard.mjs) on the transition
// prefixes and reserved ranges the rewrite covered.
//
// The parent compares the EXPANDED address groups (expandV6 +
// normalizeDottedTail), so a transition prefix is judged by the IPv4 it
// carries — or refused outright in the rest of 64:ff9b::/16.
// The comparison on the parent's 61-input vector set left web-ui allowing
// spellings the parent refuses, nine of which can actually reach this
// classifier (a dns.lookup answer or `new URL().hostname`): NAT64 local-use
// 64:ff9b:1::/48 with an embedded private IPv4, the IPv4-translated
// ::ffff:0:0:0/96 form, a 6to4 whose embedded gateway is 0.0.0.0, and the
// multicast / IETF-assignment ranges.
//
// Nothing here WEAKENS a verdict: every address web-ui blocked before stays
// blocked — with ONE re-pin. CAR-351 (#7367 follow-up) judges the NAT64
// well-known 64:ff9b::/96 by its embedded IPv4, as the parent does, so a
// public embedded IPv4 (64:ff9b::1.2.3.4) moved from NEWLY_BLOCKED to
// STAY_PUBLIC: on an IPv6-only network with DNS64 every IPv4-only board
// resolves there. Every private-embedded address stays refused, and the rest
// of 64:ff9b::/16 is still refused whole.
// One deliberate contract difference is kept and documented below:
// web-ui's classifier takes a HOSTNAME (isValidJobUrl hands it
// `new URL().hostname`), so a non-IP string is "not private" — unlike the
// parent, whose function takes an already-resolved literal and fails closed.
//
// CI-isolated: pure classification, no network, no fs.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

let security;

before(async () => {
  security = await import('../server/lib/security.mjs');
});

// ── already agreed before this fix — must NOT weaken ──────────────────────

const ALWAYS_BLOCKED = [
  // loopback / private / reserved IPv4
  '127.0.0.1', '127.1.2.3', '0.0.0.0',
  '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1',
  '169.254.169.254',      // cloud instance metadata — the usual SSRF target
  '100.64.0.1',           // CGNAT
  '198.18.0.1', '198.19.255.254', // benchmark
  '240.0.0.1', '255.255.255.255', // reserved + broadcast
  // IPv6 loopback / unspecified / ULA / link-local
  '::1', '::', '::0:0', '::0.0.0.0', '0:0:0:0:0:0:0:0', '0:0:0:0:0:0:0.0.0.0',
  'fc00::1', 'fd12::3', 'fe80::1', 'fe80::1%eth0', 'fe90::1', 'febf::1',
  // IPv4-mapped / IPv4-compatible loopback and metadata, every spelling
  '::ffff:127.0.0.1', '::ffff:169.254.169.254',
  '::ffff:7f00:1', '::ffff:a9fe:a9fe',
  '::7f00:1', '::127.0.0.1',
  '0:0:0:0:0:ffff:7f00:1', '0:0:0:0:0:ffff:127.0.0.1', '0:0:0:0:0:ffff:a9fe:a9fe',
  '0:0:0:0:0:0:7f00:1', '0:0:0:0:0:0:127.0.0.1',
  // NAT64 well-known prefix with a private embedded IPv4
  '64:ff9b::7f00:1', '64:ff9b::127.0.0.1', '64:ff9b::c0a8:101',
  '64:ff9b:0:0:0:0:7f00:1', '64:ff9b::a9fe:a9fe',
  // 6to4 with a private embedded IPv4
  '2002:7f00:1::', '2002:7f00::', '2002:c0a8:101::', '2002:ac10:fe01::',
  '2002:a9fe:a9fe::',
  // dotted-tail spellings of the same
  '2002:7f00:1::1.2.3.4', '2002:a9fe:a9fe::10.0.0.1', '64:ff9b::10.0.0.1',
  // malformed quads stay fail-closed (pre-existing web-ui stance; the parent's
  // `unparseable input is blocked` vector)
  '999.999.999.999', '999.1.1.1',
];

// ── the parent's vectors web-ui got WRONG before #7367 (red first) ────────

const NEWLY_BLOCKED = [
  // NAT64 local-use 64:ff9b:1::/48 embedding a private / loopback IPv4
  '64:ff9b:1::a9fe:a9fe', // → 169.254.169.254 (cloud metadata)
  '64:ff9b:1::7f00:1',    // → 127.0.0.1
  '64:ff9b:1::102:304',   // → 1.2.3.4, the hex spelling of the dotted tail
  '64:ff9b:1::1.2.3.4',   // the dotted-tail spelling itself
  // ...the rest of 64:ff9b::/16 outside the well-known /96 is still refused
  // whole, whatever IPv4 sits in its last 32 bits (CAR-351)
  '64:ff9b:0:0:1::808:808', // → would be 8.8.8.8, but the /96 does not reach it
  // IPv4-translated (::ffff:0:a.b.c.d, RFC 2765) — one group further left
  // than the IPv4-mapped form
  '::ffff:0:7f00:1',      // → 127.0.0.1
  '::ffff:0:169.254.169.254',
  '::ffff:0:a9fe:a9fe',
  // 6to4 whose embedded gateway IPv4 is 0.0.0.0 — the compressed form needed
  // a hextet right after `2002:` to be seen at all
  '2002::7f00:1',
  // IPv4 multicast
  '224.0.0.1', '239.1.1.1',
  // IETF protocol assignments
  '192.0.0.1',
  // IPv6 multicast
  'ff02::1', 'ff0e::1',
  // loopback with a zone id
  '::1%eth0',
  // non-canonical IPv4 spellings: 0177.0.0.1 is octal for 127.0.0.1 in some
  // parsers — a spelling this classifier read as public while the connector
  // read it as loopback is the whole bypass (parent's v4ToInt is canonical-only)
  '0177.0.0.1', '01.2.3.4',
];

// ── public must stay public ───────────────────────────────────────────────

const STAY_PUBLIC = [
  '8.8.8.8', '1.1.1.1', '13.107.42.14',
  '172.15.255.255', '172.32.0.1',   // either side of 172.16.0.0/12
  '100.63.255.255',                 // just below 100.64.0.0/10
  '192.169.0.1',                    // just above 192.168.0.0/16
  '192.0.2.1',                      // TEST-NET-1 — documentation space, not IETF/24
  '223.255.255.254',                // just below 224.0.0.0/4 multicast
  '2606:4700::1111', '2001:4860:4860::8888', '2001:db8::1',
  // a 6to4 tunnel to an ordinary public host keeps working: the prefix is
  // judged by the IPv4 it carries, not refused wholesale
  '2002:808:808::',     // → 8.8.8.8
  '2002:101:101::',     // → 1.1.1.1
  '2002:808:808::8.8.8.8',
  '2002:c000:201::',    // → TEST-NET-1
  // a NAT64 well-known-prefix address is judged by the IPv4 it carries, like a
  // 6to4 tunnel: on an IPv6-only network with DNS64 this is what every
  // IPv4-only board resolves to (CAR-351, #7367 follow-up — re-pinned)
  '64:ff9b::1.2.3.4',   // dotted tail
  '64:ff9b::808:808',   // → 8.8.8.8
  '64:ff9b::8.8.8.8',   // the same, dotted tail
  '0064:ff9b:0:0:0:0:808:808', // the same, written out
  '::ffff:8.8.8.8',     // IPv4-mapped public
  '::ffff:808:808',
];

// ── the documented contract difference (NOT ported from the parent) ──────

const HOSTNAME_CONTRACT = [
  // The parent's isBlockedAddress takes a RESOLVED literal and fails closed on
  // anything it cannot parse; web-ui's classifier takes a HOSTNAME
  // (isValidJobUrl passes `new URL().hostname`), so a non-IP string is simply
  // not a private address. These spellings never reach this function raw:
  // `new URL()` normalises 0177.0.0.1 / 2130706433 / 127.1 to 127.0.0.1 and
  // dns.lookup never emits them.
  'example.com', 'jobs.example.com', 'not-an-ip', '', '127.1', '2130706433',
];

test('the classification web-ui already agreed on does not weaken', () => {
  for (const address of ALWAYS_BLOCKED) {
    assert.equal(security.isPrivateOrLoopbackHost(address), true, address);
  }
});

test('the transition-prefix and multicast spellings the parent blocks are refused (#7367)', () => {
  for (const address of NEWLY_BLOCKED) {
    assert.equal(security.isPrivateOrLoopbackHost(address), true, address);
  }
});

test('ordinary public addresses, and a 6to4 tunnel to a public host, stay reachable', () => {
  for (const address of STAY_PUBLIC) {
    assert.equal(security.isPrivateOrLoopbackHost(address), false, address);
  }
});

test('a non-IP string is still a hostname, not a private address (web-ui contract)', () => {
  for (const host of HOSTNAME_CONTRACT) {
    assert.equal(security.isPrivateOrLoopbackHost(host), false, JSON.stringify(host));
  }
  // ...but localhost keeps its special verdict
  assert.equal(security.isPrivateOrLoopbackHost('localhost'), true);
});

test('isValidJobUrl refuses the newly-closed spellings in URL form', () => {
  for (const url of [
    'http://[64:ff9b:1::a9fe:a9fe]/jobs/1',
    'http://[64:ff9b:1::7f00:1]/',
    'http://[::ffff:0:7f00:1]/jobs/1',
    'http://[2002::7f00:1]/jobs/1',
    'http://[ff02::1]/jobs/1',
    'http://224.0.0.1/jobs/1',
    'http://239.1.1.1/jobs/1',
    'http://192.0.0.1/jobs/1',
  ]) {
    assert.equal(security.isValidJobUrl(url), false, url);
  }
  // ...and a public URL with the same shape keeps passing
  assert.equal(security.isValidJobUrl('http://[2606:4700::1111]/jobs/1'), true);
  assert.equal(security.isValidJobUrl('http://[2002:808:808::]/jobs'), true);
  assert.equal(security.isValidJobUrl('http://[64:ff9b::8.8.8.8]/jobs'), true);
});
