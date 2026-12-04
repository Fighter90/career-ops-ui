/**
 * Shared HTML → plain-text pipeline (html-to-text.mjs). The extracted form of
 * greenhouse's contentToText: every source that embeds an HTML body strips
 * through this one pipeline so a divergent private copy cannot grow the way
 * entity decoders once did.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText, DESCRIPTION_CAP } from '../server/lib/html-to-text.mjs';

test('DESCRIPTION_CAP is 4000 (greenhouse/alibaba precedent)', () => {
  assert.equal(DESCRIPTION_CAP, 4000);
});

test('htmlToText: "" for missing / non-string / empty input (never throws)', () => {
  assert.equal(htmlToText(null), '');
  assert.equal(htmlToText(undefined), '');
  assert.equal(htmlToText(42), '');
  assert.equal(htmlToText(''), '');
});

test('htmlToText: plain text passes through unchanged', () => {
  assert.equal(htmlToText('Already plain text'), 'Already plain text');
});

test('htmlToText: strips tags', () => {
  assert.equal(htmlToText('<p>Hello <b>world</b></p>'), 'Hello world');
});

test('htmlToText: keeps quoted angle brackets inside tag attributes', () => {
  assert.equal(
    htmlToText(`<p>Requires 5&amp;gt;3 years <a title="x > y" data-note='a > b' href="z">apply here</a> today</p>`),
    'Requires 5>3 years apply here today',
  );
});

test('htmlToText: keeps encoded quotes from becoming attribute delimiters', () => {
  assert.equal(
    htmlToText(`<a title="say &quot;hello &#34;there > world&#x22;&quot;" data-note='it&apos;s &#39;still > safe&#x27;&apos;'>apply</a>`),
    'apply',
  );
});

test('htmlToText: preserves empty angle brackets in plain text', () => {
  assert.equal(htmlToText('a <> b'), 'a <> b');
});

test('htmlToText: strips media with quoted angle brackets in attributes', () => {
  assert.equal(
    htmlToText(`<script data-note="x > </script>">evil()</script><style data-note='x > </style>'>bad{}</style><p>Body</p>`),
    'Body',
  );
});

test('htmlToText: drops <script>/<style> WITH their contents', () => {
  assert.equal(htmlToText('<style>.x{color:red}</style><script>evil()</script><p>Body</p>'), 'Body');
});

test('htmlToText: double-decodes entity-escaped markup to readable text', () => {
  // Entity-escaped markup first reveals real tags, and only after those are
  // gone can the text-level entities decode.
  assert.equal(htmlToText('&lt;p&gt;C++ &amp;amp; Rust&amp;rsquo;s runtime&lt;/p&gt;'), 'C++ & Rust’s runtime');
});

test('htmlToText: collapses whitespace + caps at DESCRIPTION_CAP', () => {
  assert.equal(htmlToText('<p>a</p>   <p>b</p>'), 'a b');
  assert.equal(htmlToText('<p>' + 'x'.repeat(5000) + '</p>').length, 4000);
});

test('htmlToText: strips a comment whose body holds an unquoted "<" (parent #7289)', () => {
  // Without a comment pass, HTML_TAG_RE (which excludes `<` in a tag body)
  // cannot match the comment, and its body leaks into the JD text.
  assert.equal(
    htmlToText('<p>Salary is 100k</p><!-- note: salary < 100000 here --><p>Apply now</p>'),
    'Salary is 100k Apply now',
  );
  assert.equal(htmlToText('<!-- <b>x</b> -->Body'), 'Body');
});

// CAR-294 (parent #7837) — greenhouse needs "whole output, bounded input":
// an explicit inputCap decouples the two, without changing the default
// pairing or the cap:Infinity opt-in for the other callers.

test('htmlToText: inputCap bounds the input while cap: Infinity keeps the output whole (CAR-294)', () => {
  const body = '&lt;p&gt;' + 'x'.repeat(5000) + '&lt;/p&gt;';
  // cap: Infinity alone keeps the historical pairing: no input slice, no output cap.
  assert.ok(htmlToText(body, { cap: Infinity }).length >= 5000);
  // greenhouse's guard: the whole body out, but a hostile board is still
  // bounded on the way in.
  assert.ok(htmlToText(body, { cap: Infinity, inputCap: 200 }).length <= 200);
  // The default pairing is unchanged: INPUT_CAP in, DESCRIPTION_CAP out.
  assert.equal(htmlToText(body).length, 4000);
});
