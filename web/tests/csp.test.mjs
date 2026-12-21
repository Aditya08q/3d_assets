// Unit tests for the Content-Security-Policy builder (lib/csp.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCsp } from '../lib/csp.ts';

const directives = (csp) => Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));

test('production CSP: nonce-only scripts, nothing third-party, no eval', () => {
  const d = directives(buildCsp('abc123', false));
  assert.deepEqual(d['script-src'], ["'self'", "'nonce-abc123'", "'strict-dynamic'"]);
  assert.deepEqual(d['default-src'], ["'none'"]);
  assert.deepEqual(d['object-src'], ["'none'"]);
  assert.deepEqual(d['base-uri'], ["'none'"]);
  assert.deepEqual(d['frame-ancestors'], ["'none'"]);
  assert.deepEqual(d['font-src'], ["'self'"]);
  assert.ok('upgrade-insecure-requests' in d);
  for (const [name, values] of Object.entries(d)) {
    for (const v of values) {
      assert.ok(!/^https?:|^\*$|unsafe-eval/.test(v), `${name} allows ${v}`);
    }
  }
  assert.ok(!d['script-src'].includes("'unsafe-inline'"));
});

test('style-src carries no nonce (a nonce would silently disable unsafe-inline for style attributes)', () => {
  const d = directives(buildCsp('abc123', false));
  assert.deepEqual(d['style-src'], ["'self'", "'unsafe-inline'"]);
});

test('dev-only relaxations never leak into production', () => {
  const dev = buildCsp('n', true);
  const prod = buildCsp('n', false);
  assert.match(dev, /'unsafe-eval'/);
  assert.doesNotMatch(prod, /'unsafe-eval'|ws:/);
});
