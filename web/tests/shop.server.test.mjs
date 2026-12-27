// The shop and its admin panel on the PRODUCTION build (`npm run build` first),
// with a throwaway password and data folder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../lib/shop/server/password.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 5000 + Math.floor(Math.random() * 2000);
const base = `http://127.0.0.1:${port}`;
const password = randomBytes(12).toString('hex');
const data = mkdtempSync(join(tmpdir(), 'mark-shop-'));
let server;
let cookie = '';

const same = { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' };
const send = (method, path, body, headers = {}) =>
  fetch(base + path, { method, redirect: 'manual', headers: { ...same, Cookie: cookie, ...headers }, body: body instanceof Uint8Array ? body : body && JSON.stringify(body) });
const ids = async (q = '') => (await (await fetch(`${base}/api/shop/products?${q}`)).json()).items.map((p) => p.id);
const draft = async (change = {}) => {
  const { items } = await (await fetch(`${base}/api/shop/products?ids=ribbed`)).json();
  return { ...items[0], about: 'Text', care: '', mat: 'PLA', view: [0, 10], live: true, featured: true, ...change };
};

before(async () => {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: root,
    stdio: 'ignore',
    env: { ...process.env, NODE_ENV: 'production', SHOP_DATA_DIR: data, ADMIN_PASSWORD_HASH: await hashPassword(password), ADMIN_SESSION_SECRET: randomBytes(32).toString('hex') },
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${base}/shop`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('next start did not come up (did you run `npm run build`?)');
});
after(() => {
  server?.kill();
  rmSync(data, { recursive: true, force: true });
});

test('shop pages carry the nonce CSP and load nothing from another origin', async () => {
  for (const path of ['/shop', '/shop/ruffle', '/admin/login']) {
    const r = await fetch(base + path);
    const html = await r.text();
    assert.equal(r.status, 200, path);
    const nonce = /'nonce-([^']+)'/.exec(r.headers.get('content-security-policy') ?? '')?.[1];
    assert.ok(nonce, path);
    for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) assert.ok(tag.includes(`nonce="${nonce}"`), `${path}: ${tag.slice(0, 80)}`);
    const loads = [...html.matchAll(/<(?:script|link|img|source|iframe)\b[^>]*>/gi)].map((m) => m[0]);
    assert.deepEqual(loads.filter((tag) => /(?:src|href|srcset)="(?:https?:|\/\/)/i.test(tag)), [], path);
  }
});

test('the 3D Printing section shows featured products and links to the shop', async () => {
  const html = await (await fetch(base)).text();
  assert.ok(html.includes('id="printshop"'));
  assert.ok(html.includes('href="/shop/ruffle"'));
});

test('a link to a product that does not exist answers 404', async () => {
  assert.equal((await fetch(`${base}/shop/nope`)).status, 404);
  for (const f of ['x.json', '..%2Fcatalog.json', '%2e%2e%2fcatalog.json']) assert.equal((await fetch(`${base}/media/${f}`)).status, 404, f);
});

test('admin pages and every admin endpoint are closed to anyone signed out', async () => {
  for (const p of ['/admin', '/admin/categories', '/admin/products/new', '/admin/products/ruffle']) {
    const r = await fetch(base + p, { redirect: 'manual' });
    assert.ok(r.status === 307 && r.headers.get('location')?.endsWith('/admin/login'), `${p} ${r.status}`);
    assert.ok(!(await r.text()).includes('Order and more'), p);
  }
  for (const [m, p] of [
    ['POST', 'products'],
    ['PATCH', 'products'],
    ['PUT', 'products/ruffle'],
    ['PUT', 'categories'],
    ['POST', 'media?kind=photo'],
    ['POST', 'undo'],
  ])
    assert.equal((await send(m, `/api/admin/${p}`, {})).status, 401, p);
  assert.equal((await send('POST', '/api/admin/undo', {}, { Cookie: '__Host-mark-admin=zzzzzzzz.AAAAAAAAAAAAAAAA.' + 'A'.repeat(43) })).status, 401);
});

test('signing in: wrong password refused, right one sets a locked-down cookie', async () => {
  assert.equal((await send('POST', '/api/admin/session', { password: 'not the password' })).status, 401);
  const r = await send('POST', '/api/admin/session', { password });
  assert.equal(r.status, 200);
  const set = r.headers.get('set-cookie') ?? '';
  for (const flag of [/^__Host-/, /HttpOnly/i, /Secure/i, /SameSite=strict/i, /Path=\//i]) assert.match(set, flag);
  cookie = set.split(';')[0];
  assert.equal((await send('GET', '/admin')).status, 200);
});

test('requests from another site are refused even with the cookie', async () => {
  const change = { ids: ['ruffle'], action: 'delete' };
  assert.equal((await send('PATCH', '/api/admin/products', change, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  const { 'Sec-Fetch-Site': _drop, ...older } = same;
  const r = await fetch(`${base}/api/admin/products`, { method: 'PATCH', headers: { ...older, Cookie: cookie, Origin: 'https://evil.example' }, body: JSON.stringify(change) });
  assert.equal(r.status, 403);
  assert.ok((await ids('ids=ruffle')).length);
});

test('add, edit, hide, reprice, reorder, delete and undo reach the shop', async () => {
  const made = await send('POST', '/api/admin/products', { product: await draft({ name: 'Test <b>pot</b>', price: 321 }) });
  assert.equal(made.status, 201);
  const { id } = await made.json();
  assert.equal(id, 'test-b-pot-b');
  assert.equal((await ids())[0], id, 'new products come first');
  const html = await (await fetch(`${base}/shop/${id}`)).text();
  assert.ok(html.includes('Test &lt;b&gt;pot'), 'text is escaped');
  assert.ok((await (await fetch(base)).text()).includes(`href="/shop/${id}"`), 'featured on the main site');

  assert.equal((await send('PUT', `/api/admin/products/${id}`, { product: await draft({ name: 'X' }), seen: 'an older version' })).status, 409);
  const patch = (action, value) => send('PATCH', '/api/admin/products', { ids: [id], action, value });
  assert.equal((await patch('percent', 10)).status, 200);
  assert.equal((await (await fetch(`${base}/api/shop/products?ids=${id}`)).json()).items[0].price, 353);
  assert.equal((await patch('move', 2)).status, 200);
  assert.equal((await ids())[2], id);
  assert.equal((await patch('hide')).status, 200);
  assert.equal((await fetch(`${base}/shop/${id}`)).status, 404);
  assert.deepEqual(await ids(`ids=${id}`), []);
  assert.equal((await patch('show')).status, 200);
  assert.equal((await patch('delete')).status, 200);
  assert.deepEqual(await ids(`ids=${id}`), []);
  assert.equal((await send('POST', '/api/admin/undo')).status, 200);
  assert.deepEqual(await ids(`ids=${id}`), [id]);
});

test('bad input changes nothing', async () => {
  const before = await ids();
  assert.equal((await send('POST', '/api/admin/products', { product: await draft({ name: '' }) })).status, 400);
  assert.equal((await send('PATCH', '/api/admin/products', { ids: ['ruffle'], action: 'toString' })).status, 400);
  assert.equal((await send('PATCH', '/api/admin/products', { ids: ['ruffle'], action: 'price', value: -5 })).status, 400);
  assert.equal((await send('PUT', '/api/admin/categories', { cats: [{ id: 'lamps', name: 'Lamps' }], settings: { notice: '' } })).status, 400);
  assert.equal((await send('POST', '/api/admin/products', { product: { about: 'x'.repeat(300_000) } })).status, 413);
  assert.deepEqual(await ids(), before);
});

test('uploads: real pictures only, served with a fixed type', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const r = await send('POST', '/api/admin/media?kind=photo', png, { 'Content-Type': 'image/png' });
  assert.equal(r.status, 201);
  const { url } = await r.json();
  const got = await fetch(base + url);
  assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
  const html = Buffer.from('<!doctype html><script>alert(1)</script>');
  assert.equal((await send('POST', '/api/admin/media?kind=photo', html, { 'Content-Type': 'image/png' })).status, 400);
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
  assert.equal((await send('POST', '/api/admin/media?kind=photo', svg, { 'Content-Type': 'image/svg+xml' })).status, 400);
  assert.equal((await send('POST', '/api/admin/media?kind=model', { parts: [{ c: 0, v: 'AAAA', i: 'AAAA' }] })).status, 400);
});

test('signing out clears the cookie, and repeated wrong passwords are locked out', async () => {
  const out = await send('DELETE', '/api/admin/session');
  assert.match(out.headers.get('set-cookie') ?? '', /Max-Age=0/i);
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await send('POST', '/api/admin/session', { password: `guess number ${i}` })).status);
  assert.equal(codes.at(-1), 429, codes.join());
});
