# QA regression prompt — v1.271.94

Swarm release (CAR-351). Story: The NAT64 well-known prefix was not judged by its embedded IPv4 address, letting private or loopback targets hidden in that form slip past the guard. The swarm updated security.mjs and their IP guard vector and private-range tests. Users now get consistent blocking of private NAT64 addresses, matching the parent.

- Gates at ship time: see the CHANGELOG entry for 1.271.94 and the release workflow run.
- Spot check: Judge NAT64 well-known prefix by embedded IPv4 behaves as described; no regressions on the touched surfaces.
