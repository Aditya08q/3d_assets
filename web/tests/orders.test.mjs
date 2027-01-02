import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enquiry, order, PriceChanged } from '../lib/orders/schema.ts';
import { poolConfig } from '../lib/server/db.ts';
import { testModeFor } from '../lib/server/mode.ts';
import { catalog } from '../lib/shop/schema.ts';
import { findOffer, sums } from '../lib/shop/total.ts';
import { tillFor } from '../lib/orders/pay.ts';
import { fresh, priceOf } from '../lib/shop/price.ts';

const c = catalog(JSON.parse(readFileSync(new URL('../lib/shop/seed.json', import.meta.url), 'utf8')));
const person = { name: 'Test Person', phone: '+91 55555 55555', address: '1 Test Street', pin: '110001', message: '' };
const all = c.items.filter((p) => p.live).map((p) => ({ ...fresh(p), id: p.id, qty: 2 }));
const goods = (lines) => lines.reduce((n, l) => n + priceOf(c.items.find((p) => p.id === l.id), l) * l.qty, 0);
const cost = (lines, how) => sums(goods(lines), c.settings, how).total;

test('MARK_TEST_MODE can never run against a database on another computer', () => {
  const live = 'postgresql://u:p@db.example.com:6543/postgres';
  for (const NODE_ENV of ['production', 'development']) assert.equal(testModeFor({ NODE_ENV, MARK_TEST_MODE: 'on', DATABASE_URL: live }), false);
  assert.equal(testModeFor({ NODE_ENV: 'production' }), false);
  assert.equal(testModeFor({ NODE_ENV: 'production', MARK_TEST_MODE: 'on' }), true);
  assert.equal(testModeFor({ NODE_ENV: 'development' }), true);
});

test('a public test site stays in test mode, and live payment keys do nothing there', () => {
  const site = { NODE_ENV: 'production', MARK_TEST_SITE: 'on', DATABASE_URL: 'postgresql://u:p@db.example.com:6543/postgres', SITE_URL: 'https://test.example.com' };
  assert.equal(testModeFor(site), true);
  for (const MARK_TEST_SITE of [undefined, '', 'off', 'true']) assert.equal(testModeFor({ ...site, MARK_TEST_SITE }), false);
  const live = { RAZORPAY_KEY_ID: 'rzp_live_x', RAZORPAY_KEY_SECRET: 'x', RAZORPAY_WEBHOOK_SECRET: 'x', RAZORPAY_LIVE: 'on' };
  assert.equal(tillFor({ ...site, ...live }).till, 'dummy');
});

test('the database certificate is always checked, whatever the address asks for', () => {
  const p = poolConfig('postgresql://u:p@db.example.com/x?sslmode=no-verify&application_name=a');
  assert.deepEqual(p.ssl, { rejectUnauthorized: true });
  assert.ok(!p.connectionString.includes('sslmode') && p.connectionString.includes('application_name'));
});

test('every product we sell can be ordered at the price the cart shows', () => {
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
  for (const x of [{ name: '' }, { phone: 'call me' }, { phone: '123' }, { address: '' }, { pin: '' }, { pin: '012345' }, { pin: '11000' }, { coupon: 'NOPE' }, { email: 'a@b' }, { email: 'a@b.co\nBcc: x@y.co, z' }, { lines: [] }, { lines: Array(51).fill(l) }, { lines: 'x' }]) bad({}, x);
  const hidden = structuredClone(c);
  hidden.items.find((p) => p.id === l.id).live = false;
  assert.throws(() => order({ ...person, lines: [l], total: cost([l]) }, hidden), /not for sale/);
});

test('enquiries need a name, a real email and a known service', () => {
  const good = { name: ' Test\u202e Person ', email: 'user@example.com', service: 'AI Agents', timeline: 'This month', message: 'Line 1\r\nLine 2' };
  assert.deepEqual(enquiry(good), { kind: 'enquiry', name: 'Test Person', email: 'user@example.com', phone: '', service: 'AI Agents', timeline: 'This month', message: 'Line 1\nLine 2', files: [] });
  for (const x of [{ name: ' ' }, { email: '' }, { email: 'nope' }, { service: 'Other' }, { timeline: 5 }, { message: 'x'.repeat(4001) }, { files: ['x'] }]) assert.throws(() => enquiry({ ...good, ...x }));
});

test('delivery, coupons and gift wrap add up, and at least a rupee is left to pay', () => {
  const rules = { delivery: { fee: 79, freeFrom: 999, make: [2, 5], ship: [3, 7] }, gift: { on: true, price: 99 } };
  assert.deepEqual(sums(500, rules), { items: 500, discount: 0, wrap: 0, delivery: 79, total: 579 });
  assert.equal(sums(999, rules).delivery, 0);
  const ten = { code: 'TEN', kind: 'percent', value: 10, min: 600 };
  assert.equal(sums(500, rules, { offer: ten }).discount, 0, 'under its smallest order');
  assert.deepEqual(sums(1005, rules, { offer: ten, wrap: true }), { items: 1005, discount: 100, wrap: 99, delivery: 79, total: 1083 });
  assert.equal(sums(200, { ...rules, delivery: { ...rules.delivery, fee: 0 } }, { offer: { code: 'BIG', kind: 'amount', value: 5000, min: 0 } }).total, 1);
  assert.equal(sums(5000, { ...rules, delivery: { ...rules.delivery, freeFrom: 0 } }).delivery, 79, '0 means never free');
});

test('a coupon works in any case until the end of its last day', () => {
  const l = [{ code: 'DIWALI', kind: 'percent', value: 10, min: 0, until: '2026-11-08', on: true }];
  assert.equal(findOffer(l, ' diwali ', '2026-11-08').code, 'DIWALI');
  assert.equal(findOffer(l, 'DIWALI', '2026-11-09'), null);
  assert.equal(findOffer([{ ...l[0], on: false }], 'DIWALI', '2026-11-08'), null);
});

test('coupons and gift wrap are worked out by the server', () => {
  const shop = structuredClone(c);
  shop.settings.coupons = [{ code: 'TEN', kind: 'percent', value: 10, min: 0, until: '', on: true }];
  const l = [all[0]];
  const how = { offer: { code: 'TEN', kind: 'percent', value: 10, min: 0 }, wrap: true };
  const o = order({ ...person, lines: l, coupon: 'ten', wrap: true, giftNote: 'With love', total: cost(l, how) }, shop);
  assert.deepEqual([o.coupon, o.gifted, o.giftNote, o.total], ['TEN', true, 'With love', cost(l, how)]);
  assert.throws(() => order({ ...person, lines: l, coupon: 'ten', total: cost(l) }, shop), PriceChanged);
});

test('a photo travels only with a product that asks for one', () => {
  const id = '3f1c2b1a-1111-4111-8111-111111111111';
  const lamp = c.items.find((p) => p.askPhoto);
  const line = { ...fresh(lamp), id: lamp.id, qty: 1, photo: 'us.jpg', file: id };
  assert.deepEqual(order({ ...person, lines: [line], total: cost([line]) }, c).files, [id]);
  const other = c.items.find((p) => !p.askPhoto);
  const no = { ...fresh(other), id: other.id, qty: 1, file: id };
  assert.deepEqual(order({ ...person, lines: [no], total: cost([no]) }, c).files, []);
  assert.throws(() => order({ ...person, lines: [{ ...line, file: '../x' }], total: cost([line]) }, c), (e) => e.field === 'Photo');
});

test('real payment needs a live site, live keys and the owner’s switch', () => {
  const test = { NODE_ENV: 'production', MARK_TEST_MODE: 'on' };
  const live = { NODE_ENV: 'production', DATABASE_URL: 'postgresql://u:p@db.example.com/x' };
  const keys = (kind) => ({ RAZORPAY_KEY_ID: `rzp_${kind}_x`, RAZORPAY_KEY_SECRET: 'x' });
  const all = { ...live, ...keys('live'), RAZORPAY_LIVE: 'on', RAZORPAY_WEBHOOK_SECRET: 'x', SITE_URL: 'https://shop.example.com' };
  assert.equal(tillFor(test).till, 'dummy');
  assert.equal(tillFor(live).till, 'none');
  assert.equal(tillFor({ ...test, ...keys('test') }).till, 'razorpay');
  assert.equal(tillFor({ ...test, ...keys('live'), RAZORPAY_LIVE: 'on' }).till, 'dummy', 'live keys never run in test mode');
  assert.equal(tillFor({ ...live, ...keys('test') }).till, 'none', 'test keys never run on a live site');
  assert.equal(tillFor(all).till, 'razorpay');
  for (const k of ['RAZORPAY_LIVE', 'RAZORPAY_WEBHOOK_SECRET', 'SITE_URL', 'RAZORPAY_KEY_SECRET']) {
    const t = tillFor({ ...all, [k]: '' });
    assert.ok(t.till === 'none' && t.why, k);
  }
});
