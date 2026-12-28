// Orders, enquiries, the dummy payment and the owner's Orders page, on the
// production server in test mode.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { migrate } from '../lib/server/db.ts';
import { hashPassword } from '../lib/shop/server/password.ts';
import { sums } from '../lib/shop/total.ts';
import { serve } from './serve.mjs';

const password = randomBytes(12).toString('hex');
let base;
let stop;
let log;
let cookie = '';
let visitor = 1;
const same = { 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' };
const send = (method, path, body, headers = {}) =>
  fetch(base + path, { method, redirect: 'manual', headers: { ...same, Origin: base, Cookie: cookie, 'X-Forwarded-For': `10.0.0.${visitor}`, ...headers }, body: body && JSON.stringify(body) });
const person = { name: 'Asha <b>Test</b>', phone: '+91 55555 55555', address: '1 Test Street', pin: '110001', message: 'Ring twice' };
const enquiry = (change = {}) => ({ kind: 'enquiry', attempt: randomUUID(), name: 'Test Person', email: 'user@example.com', service: 'AI Agents', timeline: 'This month', message: 'Hello', ...change });
const cart = async (change = {}) => {
  const { items, rules } = await (await fetch(`${base}/api/shop/products?ids=ribbed`)).json();
  return { kind: 'order', attempt: randomUUID(), ...person, lines: [{ id: 'ribbed', way: 0, size: 1, qty: 2, text: [] }], total: sums(items[0].price * 2, rules).total, ...change };
};
const orders = async (q = '') => (await send('GET', `/admin/orders${q}`)).text();

before(async () => {
  ({ base, stop, log } = await serve({ ADMIN_PASSWORD_HASH: await hashPassword(password), ADMIN_SESSION_SECRET: randomBytes(32).toString('hex') }));
});
after(() => stop?.());

test('an order is saved once, however often it is sent', async () => {
  const o = await cart();
  const all = await Promise.all(Array.from({ length: 5 }, () => send('POST', '/api/orders', o)));
  assert.deepEqual(all.map((r) => r.status), [201, 201, 201, 201, 201]);
  const refs = new Set((await Promise.all(all.map((r) => r.json()))).map((r) => r.ref));
  assert.equal(refs.size, 1);
});

test('the server refuses a made-up total, other sites, and junk', async () => {
  visitor++;
  assert.equal((await send('POST', '/api/orders', await cart({ total: 2 }))).status, 409);
  assert.equal((await send('POST', '/api/orders', await cart({ attempt: 'x' }))).status, 400);
  assert.equal((await send('POST', '/api/orders', await cart(), { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await send('POST', '/api/orders', enquiry({ message: 'x'.repeat(70_000) }))).status, 413);
});

test('test mode is announced, and the dummy payment finishes a test order only once', async () => {
  visitor++;
  for (const p of ['/', '/shop']) assert.ok((await (await fetch(base + p)).text()).includes('Test mode: nothing is sold or charged'), p);
  const { ref, pay } = await (await send('POST', '/api/orders', await cart())).json();
  const page = await (await send('GET', pay)).text();
  assert.ok(page.includes(ref) && page.includes('charges nobody'));
  assert.ok(!page.includes('Asha') && !page.includes('55555'), 'no personal details on the payment page');
  const id = pay.split('/').at(-1);
  const finish = (ok) => send('POST', '/api/pay/test', { id, ok });
  assert.equal((await finish(false)).status, 200);
  assert.equal((await finish(true)).status, 200);
  assert.equal((await finish(false)).status, 409);
});

test('programs that fill in the hidden field are not saved, and floods are slowed', async () => {
  visitor++;
  const { ref } = await (await send('POST', '/api/orders', enquiry({ website: 'http://spam.example', name: 'Spam Bot' }))).json();
  assert.match(ref, /^MK-/);
  const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await send('POST', '/api/orders', enquiry({ name: 'Flood' }))).status);
  assert.deepEqual([codes[9], codes[10], codes[11]], [201, 429, 429]);
  visitor++;
  assert.equal((await send('POST', '/api/orders', enquiry())).status, 201, 'other visitors are not affected');
});

test('the owner sees orders, changes their status and deletes them', async () => {
  assert.equal((await send('GET', '/admin/orders')).status, 307);
  const r = await send('POST', '/api/admin/session', { password });
  cookie = r.headers.get('set-cookie').split(';')[0];
  let html = await orders();
  assert.ok(html.includes('Asha &lt;b&gt;Test'), 'shown, as text');
  assert.ok(html.includes('TEST') && html.includes('no money received'));
  assert.ok(!html.includes('Spam Bot'));
  assert.ok(!(await orders('?q=%25')).includes('Asha'), '% is not a wildcard');
  assert.ok((await orders('?q=asha')).includes('Asha'));

  visitor++;
  const { ref, pay } = await (await send('POST', '/api/orders', await cart({ name: 'Second Buyer' }))).json();
  const path = `/api/admin/orders/${pay.split('/').at(-1)}`;
  assert.equal((await send('PATCH', path, { status: 'doing', note: 'Call at 5' })).status, 200);
  html = await orders('?status=doing');
  assert.ok(html.includes(ref) && html.includes('Call at 5') && !html.includes('Asha'));
  assert.equal((await send('PATCH', path, { status: 'paid' })).status, 400);
  assert.equal((await send('DELETE', path)).status, 200);
  assert.equal((await send('DELETE', path)).status, 404);
  assert.ok(!(await orders()).includes(ref));
});

test('alerts name the order and never the customer', () => {
  assert.match(log(), /Test email, not sent[\s\S]*Order MK-/);
  assert.doesNotMatch(log(), /Asha|55555|Test Street|user@example/);
});

test('old enquiries are deleted when the server starts, with no order or email needed', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mark-old-'));
  const lite = await PGlite.create(dir);
  await migrate(async (text, values) => (await lite.query(text, values)).rows, (text) => lite.exec(text));
  const add = (ref, kind, age) =>
    lite.query(`insert into mark.orders (ref, attempt, kind, test, payment, name, email, service, total, created_at) values ($1, $2, $3, true, $4, 'Test Person', 'user@example.com', 'AI Agents', $5, now() - $6::interval)`, [ref, randomUUID(), kind, kind === 'order' ? 'test_waiting' : 'none', kind === 'order' ? 100 : 0, age]);
  await add('MK-OLDASKS', 'enquiry', '13 months');
  await add('MK-NEWASKS', 'enquiry', '11 months');
  await add('MK-OLDBUYS', 'order', '13 months');
  await lite.close();
  const s = await serve({ DATABASE_URL: '', MARK_TEST_DB: dir, ADMIN_PASSWORD_HASH: await hashPassword(password), ADMIN_SESSION_SECRET: randomBytes(32).toString('hex') });
  try {
    const signIn = await fetch(`${s.base}/api/admin/session`, { method: 'POST', headers: same, body: JSON.stringify({ password }) });
    const Cookie = signIn.headers.get('set-cookie').split(';')[0];
    const see = async (ref) => (await (await fetch(`${s.base}/admin/orders?q=MK-`, { headers: { Cookie } })).text()).includes(ref);
    for (let i = 0; i < 40 && (await see('MK-OLDASKS')); i++) await new Promise((r) => setTimeout(r, 250));
    assert.equal(await see('MK-OLDASKS'), false);
    assert.equal(await see('MK-NEWASKS'), true, 'newer enquiries stay');
    assert.equal(await see('MK-OLDBUYS'), true, 'orders stay until the owner deletes them');
  } finally {
    await s.stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
