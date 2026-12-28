// Uploads, order pages, tracking, coupons, reviews, visitor numbers and Razorpay
// (played by a small stand-in), on the production server in test mode.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { hashPassword } from '../lib/shop/server/password.ts';
import { sums } from '../lib/shop/total.ts';
import { serve } from './serve.mjs';

const password = randomBytes(12).toString('hex');
const secret = randomBytes(12).toString('hex');
let base;
let stop;
let log;
let cookie = '';
let visitor = 1;
const call = (method, path, body, headers = {}) =>
  fetch(base + path, {
    method,
    redirect: 'manual',
    headers: { 'Sec-Fetch-Site': 'same-origin', 'X-Forwarded-For': `10.1.0.${visitor}`, 'Content-Type': 'application/json', ...headers },
    body: body && (Buffer.isBuffer(body) ? body : JSON.stringify(body)),
  });
const own = (method, path, body) => call(method, path, body, { Cookie: cookie });
const page = async (path) => (await call('GET', path)).text();
const png = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), randomBytes(200)]);
const upload = (kind, data, name) => call('POST', `/api/files?kind=${kind}`, data, { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(name) });
async function place(change = {}, how = {}) {
  const { items, rules } = await (await call('GET', '/api/shop/products?ids=ribbed')).json();
  const o = { kind: 'order', attempt: randomUUID(), name: 'Asha Test', phone: '+91 55555 55555', email: 'user@example.com', address: '1 Test Street', pin: '110 001', lines: [{ id: 'ribbed', way: 0, size: 1, qty: 1, text: [] }] };
  return call('POST', '/api/orders', { ...o, total: sums(items[0].price, rules, how).total, ...change });
}
const placed = async (...a) => {
  const r = await place(...a);
  assert.equal(r.status, 201, await r.clone().text());
  return r.json();
};
const idOf = async (ref) => (await (await own('GET', `/admin/orders?q=${ref}`)).text()).match(/\\"id\\":\\"([0-9a-f-]{36})\\",\\"ref\\"/)[1];

// Razorpay's stand-in: remembers links and answers like the documented API.
const links = new Map();
let down = false;
const pay = createServer(async (req, res) => {
  const parts = [];
  for await (const b of req) parts.push(b);
  const say = (code, o) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(o));
  if (down) return say(500, {});
  if (req.headers.authorization !== `Basic ${Buffer.from('rzp_test_x:s').toString('base64')}`) return say(401, {});
  if (req.method === 'POST' && req.url === '/v1/payment_links/') {
    const o = JSON.parse(Buffer.concat(parts));
    if ([...links.values()].some((l) => l.reference_id === o.reference_id)) return say(400, { error: { description: 'reference used' } });
    const l = { ...o, id: `plink_${links.size}x`, status: 'created', amount_paid: 0, short_url: `https://pay.invalid/${links.size}` };
    links.set(l.id, l);
    return say(200, l);
  }
  const [, id, act] = req.url.match(/^\/v1\/payment_links\/(\w+)(\/cancel)?$/);
  const l = links.get(id);
  if (act) l.status = 'cancelled';
  return say(200, l);
});

before(async () => {
  ({ base, stop, log } = await serve({ ADMIN_PASSWORD_HASH: await hashPassword(password), ADMIN_SESSION_SECRET: randomBytes(32).toString('hex') }));
  cookie = (await call('POST', '/api/admin/session', { password })).headers.get('set-cookie').split(';')[0];
});
after(async () => {
  pay.close();
  await stop?.();
});

test('a photo arrives with its order, and only the owner can open it', async () => {
  const r = await upload('photo', png, '../family <b>.png');
  assert.equal(r.status, 201);
  const f = await r.json();
  const { items, rules } = await (await call('GET', '/api/shop/products?ids=photo')).json();
  const line = { id: 'photo', way: 0, size: 0, qty: 1, text: (items[0].fields ?? []).map((x) => x.sample), photo: 'family', file: f.id };
  const o = await placed({ lines: [line], total: sums(items[0].price, rules).total });
  const html = await (await own('GET', `/admin/orders?q=${o.ref}`)).text();
  assert.ok(html.includes(`/api/admin/files/${f.id}`));
  assert.equal((await call('GET', `/api/admin/files/${f.id}`)).status, 401);
  const got = await own('GET', `/api/admin/files/${f.id}`);
  assert.equal(got.status, 200);
  assert.deepEqual(Buffer.from(await got.arrayBuffer()), png);
  assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
  // The same file cannot be claimed by someone else's order.
  assert.equal((await place({ lines: [line], total: sums(items[0].price, rules).total })).status, 400);
});

test('a 3D file arrives with a brief; other files are refused', async () => {
  visitor++;
  const stl = Buffer.from('solid x\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid x\n');
  const f = await (await upload('model', stl, 'part.stl')).json();
  const e = { kind: 'enquiry', attempt: randomUUID(), name: 'Test Person', email: 'user@example.com', service: '3D Printing', timeline: 'This month', message: 'Print this', files: [f.id] };
  const { ref } = await (await call('POST', '/api/orders', e)).json();
  assert.ok((await (await own('GET', `/admin/orders?q=${ref}`)).text()).includes('part.stl'));
  for (const [kind, data] of [['photo', stl], ['photo', Buffer.from('<svg onload=alert(1)>')], ['model', png], ['model', Buffer.from('<html>')]]) assert.equal((await upload(kind, data, 'x')).status, 400);
  assert.equal((await upload('other', png, 'x')).status, 400);
  assert.equal((await upload('photo', Buffer.alloc(9 * 1024 * 1024), 'x')).status, 413);
  assert.equal((await call('POST', '/api/files?kind=photo', png, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
});

test('one visitor cannot use up the space for files', async () => {
  const stl = Buffer.alloc(84 + 50 * 400_000);
  stl.writeUInt32LE(400_000, 80);
  const from = (address) => call('POST', '/api/files?kind=model', stl, { 'X-Forwarded-For': address });
  // One IPv6 line can use a new address each time; it is still one visitor.
  for (const x of ['2001:db8:1:2::1', '2001:DB8:1:2:ffff::9', '2001:0db8:0001:0002:0:0:0:3']) assert.equal((await from(x)).status, 201, x);
  const r = await from('2001:db8:1:2::4');
  assert.equal(r.status, 429);
  assert.match((await r.json()).error, /without this one/);
  assert.equal((await from('2001:db8:1:3::1')).status, 201, 'the next visitor still can');
});

test('a customer follows their order, and the page holds no personal details', async () => {
  visitor++;
  const { ref, track, pay: at } = await placed();
  assert.match(at, /^\/pay\//);
  let html = await page(track);
  assert.ok(html.includes(ref) && html.includes('One step left') && html.includes('noindex'));
  for (const x of ['Asha', '55555', 'Test Street', 'user@example', '110001']) assert.ok(!html.includes(x), x);
  assert.equal((await call('POST', '/api/pay/test', { id: at.split('/').at(-1), ok: true })).status, 200);
  const id = at.split('/').at(-1);
  assert.equal((await own('PATCH', `/api/admin/orders/${id}`, { status: 'sent', courier: 'Test Post', tracking: 'TP123', tracking_url: 'data:text/html,x' })).status, 400);
  assert.equal((await own('PATCH', `/api/admin/orders/${id}`, { status: 'sent', courier: 'Test Post', tracking: 'TP123', tracking_url: 'https://track.example.com/TP123' })).status, 200);
  html = await page(track);
  assert.ok(html.includes('On its way') && html.includes('TP123') && html.includes('https://track.example.com/TP123'));
  assert.equal((await call('GET', `/order/${randomUUID()}`)).status, 404);
  assert.equal((await call('GET', '/order/x')).status, 404);
  // The emails wait in the panel, and nothing about the customer is in the log.
  html = await (await own('GET', `/admin/orders?q=${ref}`)).text();
  for (const x of ['We have your order', 'Payment received for', 'is on its way']) assert.ok(html.includes(x), x);
  assert.doesNotMatch(log(), /Asha|55555|Test Street|user@example/);
});

test('an order is found by its reference and phone together', async () => {
  visitor++;
  const { ref, track } = await placed();
  const ask = async (ref, phone) => (await call('POST', '/api/track', { ref, phone })).json();
  assert.equal((await ask(` ${ref.toLowerCase()} `, '055555-55555')).to, track);
  assert.ok((await ask(ref, '5555555556')).error);
  assert.ok((await ask(ref, '5')).error);
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await call('POST', '/api/track', { ref: 'MK-NOPE', phone: '5555555555' })).status);
  assert.equal(codes.at(-1), 429);
});

test('the owner changes delivery, coupons and gift pages, and the shop follows', async () => {
  visitor++;
  const business = { name: 'Test Prints <i>', address: '1 Test Road', email: 'user@example.com', phone: '+91 55555 55555', whatsapp: '55555 55555', officer: 'Test Person' };
  const settings = { business, delivery: { fee: 50, freeFrom: 0, make: [1, 2], ship: [2, 4] }, gift: { on: true, price: 30 }, coupons: [{ code: 'ten', kind: 'percent', value: 10, min: 0, until: '', on: true }] };
  assert.ok((await page('/terms')).includes('Draft'));
  assert.equal((await call('PUT', '/api/admin/settings', settings)).status, 401);
  assert.equal((await own('PUT', '/api/admin/settings', { ...settings, delivery: { ...settings.delivery, fee: -1 } })).status, 400);
  assert.equal((await own('PUT', '/api/admin/settings', settings)).status, 200);
  const terms = await page('/terms');
  assert.ok(terms.includes('Test Prints &lt;i&gt;') && !terms.includes('Draft:'));
  assert.ok((await page('/shipping')).includes('₹50'));
  const shop = await page('/shop/ribbed');
  assert.ok(shop.includes('https://wa.me/915555555555?text=') && shop.includes('Delivery ₹50'));
  assert.ok(!shop.includes('TEN'), 'coupon codes are never sent to the browser');
  assert.ok((await page('/')).includes('+91 55555 55555'));

  const { offer } = await (await call('POST', '/api/coupon', { code: ' Ten ' })).json();
  assert.equal(offer.code, 'TEN');
  assert.equal((await call('POST', '/api/coupon', { code: 'NOPE' })).status, 404);
  const { track } = await placed({ coupon: 'TEN', wrap: true, giftNote: 'With love' }, { offer, wrap: true });
  const html = await page(track);
  assert.ok(html.includes('Coupon TEN') && html.includes('Gift wrap'));

  const gifts = [{ name: 'Holi', line: 'Colour', live: true, items: ['ribbed'] }, { name: 'Off season', line: '', live: false, items: [] }];
  assert.equal((await own('PUT', '/api/admin/occasions', { occasions: gifts })).status, 200);
  assert.ok((await page('/gifts/holi')).includes('/shop/ribbed'));
  for (const x of ['off-season', 'diwali']) assert.equal((await call('GET', `/gifts/${x}`)).status, 404);
  assert.equal((await own('PUT', '/api/admin/categories', { cats: [], settings: {} })).status, 400);
});

test('only a customer with a delivered order can review, and the owner approves', async () => {
  visitor++;
  const { track, pay: at } = await placed();
  const token = track.split('/').at(-1);
  const id = at.split('/').at(-1);
  const write = (change = {}) => call('POST', '/api/reviews', { token, product: 'ribbed', stars: 4, name: 'Asha', body: 'Lovely <script>', ...change });
  assert.equal((await write()).status, 409, 'not delivered yet');
  await own('PATCH', `/api/admin/orders/${id}`, { status: 'done' });
  assert.equal((await write({ product: 'moon' })).status, 409, 'not in this order');
  assert.equal((await write({ stars: 6 })).status, 400);
  assert.equal((await write()).status, 201);
  assert.equal((await write()).status, 409, 'once per product');
  assert.ok(!(await page('/shop/ribbed')).includes('Lovely'));
  const review = (await (await own('GET', '/admin/reviews')).text()).match(/\\"id\\":\\"([0-9a-f-]{36})\\"/)[1];
  assert.equal((await call('PATCH', `/api/admin/reviews/${review}`, { state: 'shown' })).status, 401);
  assert.equal((await own('PATCH', `/api/admin/reviews/${review}`, { state: 'shown' })).status, 200);
  // Moving between shop pages asks for fresh data; whole pages are kept for a minute.
  const html = await (await fetch(`${base}/shop/ribbed`, { headers: { RSC: '1' } })).text();
  assert.ok(html.includes('Lovely') && html.includes('Test reviews'));
});

test('visits are counted by page and source, with nothing about the visitor', async () => {
  visitor++;
  const see = (o, headers = {}) => call('POST', '/api/visit', o, { 'User-Agent': 'Mozilla/5.0', ...headers });
  assert.equal((await see({ path: '/shop/ribbed', first: true, from: 'www.instagram.com' })).status, 204);
  await see({ path: `/order/${randomUUID()}` });
  await see({ path: '/made/up' });
  await see({ step: 'cart' });
  await see({ path: '/shop', first: true, from: '<b>x' });
  await see({ path: '/refunds' }, { 'User-Agent': 'Googlebot/2.1' });
  assert.equal((await see({ path: '/' }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  const html = await (await own('GET', '/admin/visitors?days=7')).text();
  assert.ok(html.includes('instagram.com') && html.includes('Order pages') && html.includes('Typed the address'));
  for (const x of ['/made/up', '&lt;b&gt;x', '/refunds</td>']) assert.ok(!html.includes(x), x);
});

test('a test site asks search engines to stay away', async () => {
  assert.match(await page('/robots.txt'), /Disallow: \/\s*$/);
  assert.ok((await page('/shop/ribbed')).includes('noindex'));
  assert.ok(!(await page('/shop/ribbed')).includes('ld+json'));
});

test('Razorpay: an order is paid only when Razorpay says so', async () => {
  await stop();
  visitor++;
  await new Promise((ok) => pay.listen(0, '127.0.0.1', ok));
  ({ base, stop, log } = await serve({
    ADMIN_PASSWORD_HASH: await hashPassword(password),
    ADMIN_SESSION_SECRET: randomBytes(32).toString('hex'),
    RAZORPAY_KEY_ID: 'rzp_test_x',
    RAZORPAY_KEY_SECRET: 's',
    RAZORPAY_WEBHOOK_SECRET: secret,
    RAZORPAY_API: `http://127.0.0.1:${pay.address().port}`,
  }));
  cookie = (await call('POST', '/api/admin/session', { password })).headers.get('set-cookie').split(';')[0];
  const hook = (id, key = secret) => {
    const raw = Buffer.from(JSON.stringify({ event: 'payment_link.paid', payload: { payment_link: { entity: { id } } } }));
    return call('POST', '/api/pay/razorpay', raw, { 'Sec-Fetch-Site': 'cross-site', 'X-Razorpay-Signature': createHmac('sha256', key).update(raw).digest('hex') });
  };
  const a = await placed();
  const link = [...links.values()].at(-1);
  assert.equal(a.pay, link.short_url);
  assert.equal(link.reference_id, a.ref);
  assert.equal(link.callback_url, `${base}${a.track}`);
  for (const x of ['Asha', '55555', 'user@example']) assert.ok(!JSON.stringify(link).includes(x), 'no personal details go to Razorpay from us');
  const token = a.track.split('/').at(-1);
  assert.equal((await (await call('POST', '/api/pay', { token })).json()).url, link.short_url, 'the same link again');
  assert.equal((await call('POST', '/api/pay/test', { id: await idOf(a.ref), ok: true })).status, 404, 'no pretending');

  assert.equal((await hook(link.id, 'wrong')).status, 400);
  assert.equal((await hook(link.id)).status, 200);
  assert.ok((await page(`${a.track}?razorpay_payment_link_status=paid`)).includes('One step left'), 'a claim in the address or a hook proves nothing');
  Object.assign(link, { status: 'paid', amount_paid: 100, amount: 100 });
  await hook(link.id);
  assert.ok((await page(a.track)).includes('One step left'), 'a different amount is not this order');
  link.amount = link.amount_paid = Number((await page(a.track)).match(/Pay ₹([\d,]+)/)[1].replace(',', '')) * 100;
  await new Promise((r) => setTimeout(r, 2100));
  assert.ok((await page(a.track)).includes('no money moved'), 'paid once Razorpay says so');
  assert.equal((await call('POST', '/api/pay', { token })).status, 409);

  // Razorpay away: the order is still saved, and can be paid from its page.
  down = true;
  const b = await placed();
  assert.equal(b.pay, undefined);
  assert.equal((await call('POST', '/api/pay', { token: b.track.split('/').at(-1) })).status, 502);
  down = false;
  const again = await Promise.all([1, 2].map(() => call('POST', '/api/pay', { token: b.track.split('/').at(-1) })));
  assert.deepEqual(again.map((r) => r.status).sort(), [200, 409], 'two presses make one link');
  const second = [...links.values()].at(-1);
  assert.equal((await own('PATCH', `/api/admin/orders/${await idOf(b.ref)}`, { status: 'cancelled' })).status, 200);
  assert.equal(second.status, 'cancelled');
});

test('a live site lists its pages for search engines and hides the private ones', async () => {
  await stop();
  ({ base, stop, log } = await serve({ SITE_URL: 'https://shop.example.com/' }, { test: false }));
  const robots = await page('/robots.txt');
  assert.ok(robots.includes('Disallow: /order/') && robots.includes('https://shop.example.com/sitemap.xml') && !/Disallow: \/\s*$/m.test(robots));
  const map = await page('/sitemap.xml');
  for (const x of ['/shop/ribbed<', '/gifts/diwali<', '/refunds<']) assert.ok(map.includes(`https://shop.example.com${x}`), x);
  const html = await page('/shop/ribbed');
  assert.match(html, /<link rel="canonical" href="https:\/\/shop\.example\.com\/shop\/ribbed"/);
  assert.ok(html.includes('og:image') && !html.includes('noindex'));
  assert.ok(!html.includes('ld+json'), 'sample prices are never given to Google');
  assert.ok(!html.includes('waiting for your number'), 'no placeholder buttons on a live site');
  assert.equal((await place()).status, 503);
});
