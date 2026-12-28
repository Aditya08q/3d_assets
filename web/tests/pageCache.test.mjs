import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { Busy, cut, keyOf, newNonce, PageCache, stamp } from '../lib/server/pageCache.mjs';

const old = newNonce();
const csp = `script-src 'nonce-${old}'`;
const html = `<script nonce="${old}">a</script>${'गणेश ₹99 '.repeat(20_000)}<script nonce="${old}"></script>`;
const pageOf = (key) => ({ status: 200, headers: { 'content-security-policy': csp }, body: Buffer.from(html + key) });

test('a stamped page is the same page with a new nonce, gzipped or not', () => {
  const page = cut(Buffer.from(html), csp);
  for (let i = 0; i < 20; i++) {
    const nonce = newNonce();
    const want = html.replaceAll(old, nonce);
    assert.equal(stamp(page, nonce, false).body.toString(), want);
    const z = stamp(page, nonce, true);
    assert.equal(gunzipSync(z.body).toString(), want);
    assert.ok(z.csp.includes(nonce) && !z.csp.includes(old));
  }
});

test('only public pages are kept, whatever ad tags follow the address', () => {
  assert.equal(keyOf('GET', '/?utm_source=x', {}), '/');
  assert.equal(keyOf('GET', '/shop?q=lamp&utm_source=x&cat=lamps', {}), '/shop?cat=lamps&q=lamp');
  assert.equal(keyOf('GET', '/shop/ruffle?a=1', {}), '/shop/ruffle');
  for (const u of ['/admin', '/admin/orders', '/api/health', '/pay/x', '/shop/a/b', '//evil', '/media/x', '/order/x', '/gifts/a/b', '/shippin']) assert.equal(keyOf('GET', u, {}), null, u);
  for (const u of ['/shipping', '/refunds', '/terms', '/contact', '/track', '/gifts/diwali']) assert.equal(keyOf('GET', u, {}), u);
  assert.equal(keyOf('POST', '/', {}), null);
  assert.equal(keyOf('GET', '/shop', { rsc: '1' }), null);
});

test('a crowd shares one render, a new catalog version makes a new one, and memory is capped', async () => {
  let n = 0;
  let v = 1;
  const c = new PageCache({ version: async () => v, render: async (k) => (n++, await new Promise((r) => setTimeout(r, 10)), pageOf(k)), maxBytes: html.length * 6 });
  await Promise.all(Array.from({ length: 1000 }, () => c.get('/')));
  assert.equal(n, 1);
  v = 2;
  await c.get('/');
  assert.equal(n, 2);
  for (let i = 0; i < 10; i++) await c.get(`/shop/${i}`);
  await c.get('/');
  assert.equal(n, 13, 'the page used longest ago made room');
});

test('errors are not kept, and too many different pages at once are refused', async () => {
  let n = 0;
  const c = new PageCache({ version: async () => 1, render: async (k) => (n++, await new Promise((r) => setTimeout(r, 10)), { ...pageOf(k), status: 404 }), maxRenders: 5 });
  await c.get('/shop/x');
  await c.get('/shop/x');
  assert.equal(n, 2);
  const all = await Promise.allSettled(Array.from({ length: 9 }, (_, i) => c.get(`/shop/${i}`)));
  assert.equal(all.filter((r) => r.reason instanceof Busy).length, 4);
});
