import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enquiry, order, PriceChanged } from '../lib/orders/schema.ts';
import { poolConfig } from '../lib/server/db.ts';
import { testModeFor } from '../lib/server/mode.ts';
import { catalog } from '../lib/shop/schema.ts';
import { fresh, priceOf } from '../lib/shop/price.ts';

const c = catalog(JSON.parse(readFileSync(new URL('../lib/shop/seed.json', import.meta.url), 'utf8')));
const person = { name: 'Test Person', phone: '+91 55555 55555', address: '1 Test Street, 110001', message: '' };
const all = c.items.map((p) => ({ ...fresh(p), id: p.id, qty: 2 }));
const cost = (lines) => lines.reduce((n, l) => n + priceOf(c.items.find((p) => p.id === l.id), l) * l.qty, 0);

test('test mode can never run against a database on another computer', () => {
  const live = 'postgresql://u:p@db.example.com:6543/postgres';
  for (const NODE_ENV of ['production', 'development']) assert.equal(testModeFor({ NODE_ENV, MARK_TEST_MODE: 'on', DATABASE_URL: live }), false);
  assert.equal(testModeFor({ NODE_ENV: 'production' }), false);
  assert.equal(testModeFor({ NODE_ENV: 'production', MARK_TEST_MODE: 'on' }), true);
  assert.equal(testModeFor({ NODE_ENV: 'development' }), true);
});

test('the database certificate is always checked, whatever the address asks for', () => {
  const p = poolConfig('postgresql://u:p@db.example.com/x?sslmode=no-verify&application_name=a');
  assert.deepEqual(p.ssl, { rejectUnauthorized: true });
  assert.ok(!p.connectionString.includes('sslmode') && p.connectionString.includes('application_name'));
});

test('every product we ship can be ordered at the price the cart shows', () => {
  for (const l of all) {
    const o = order({ ...person, lines: [l], total: cost([l]) }, c);
    assert.equal(o.total, cost([l]));
    assert.ok(o.lines[0].what, l.id);
  }
});

test('the price comes from the catalog, never from the browser', () => {
  const l = [all[0]];
  assert.throws(() => order({ ...person, lines: l, total: 1 }, c), PriceChanged);
  assert.equal(order({ ...person, lines: [{ ...l[0], each: 1, price: 1 }], total: cost(l) }, c).total, cost(l));
});

test('impossible orders are refused', () => {
  const l = all[0];
  const bad = (change, extra = {}) => assert.throws(() => order({ ...person, lines: [{ ...l, ...change }], total: cost([l]), ...extra }, c), (e) => Boolean(e.field), JSON.stringify([change, extra]));
  for (const x of [{ qty: 0 }, { qty: -5 }, { qty: 100 }, { qty: 1.5 }, { qty: '2' }, { way: 99 }, { way: -1 }, { size: 40 }, { id: 'nope' }, { id: '__proto__' }]) bad(x);
  for (const x of [{ name: '' }, { phone: 'call me' }, { phone: '123' }, { address: '' }, { email: 'a@b' }, { email: 'a@b.co\nBcc: x@y.co, z' }, { lines: [] }, { lines: Array(51).fill(l) }, { lines: 'x' }]) bad({}, x);
  const hidden = structuredClone(c);
  hidden.items.find((p) => p.id === l.id).live = false;
  assert.throws(() => order({ ...person, lines: [l], total: cost([l]) }, hidden), /not for sale/);
});

test('enquiries need a name, a real email and a known service', () => {
  const good = { name: ' Test\u202e Person ', email: 'user@example.com', service: 'AI Agents', timeline: 'This month', message: 'Line 1\r\nLine 2' };
  assert.deepEqual(enquiry(good), { kind: 'enquiry', name: 'Test Person', email: 'user@example.com', phone: '', service: 'AI Agents', timeline: 'This month', message: 'Line 1\nLine 2' });
  for (const x of [{ name: ' ' }, { email: '' }, { email: 'nope' }, { service: 'Other' }, { timeline: 5 }, { message: 'x'.repeat(4001) }]) assert.throws(() => enquiry({ ...good, ...x }));
});
