// npm run load-test -- [visitors] [seconds]: a crowd on a copy of the site that is
// running on THIS computer in test mode. Each visitor opens the home page with
// everything it loads, looks around the shop, searches, and one in ten orders.
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { sums } from '../lib/shop/total.ts';

const visitors = Number(process.argv[2]) || 1000;
const seconds = Number(process.argv[3]) || 40;
const port = Number(process.env.PORT) || 3000;
const RAMP_MS = 5000;
const times = {};
const codes = {};

// Always this computer: a load test must never reach a live site.
function ask(agent, who, kind, path, body, headers = {}) {
  return new Promise((ok) => {
    const t = performance.now();
    const done = (code, text = '') => {
      (times[kind] ??= []).push(performance.now() - t);
      const k = `${kind} ${code}`;
      codes[k] = (codes[k] ?? 0) + 1;
      ok({ code, text });
    };
    const data = body && JSON.stringify(body);
    const req = http.request(
      { agent, host: '127.0.0.1', port, path, method: body ? 'POST' : 'GET', timeout: 30_000, headers: { 'accept-encoding': headers.plain ? 'identity' : 'gzip', 'x-forwarded-for': who, ...(body ? { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', 'content-length': Buffer.byteLength(data) } : {}) } },
      (res) => {
        const parts = [];
        res.on('data', (b) => headers.plain && parts.push(b));
        res.on('end', () => done(res.statusCode, Buffer.concat(parts).toString()));
        res.on('error', () => done('broken'));
      },
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (e) => done(e.message === 'timeout' ? 'timeout' : e.code || 'error'));
    req.end(data);
  });
}

const probe = new http.Agent({ keepAlive: true });
const { text: home, code } = await ask(probe, '10.9.9.9', 'warm-up', '/', null, { plain: true });
if (code !== 200 || !home.includes('Test mode')) {
  console.error(`Start the site first with \`npm run preview\` (nothing in test mode answered on port ${port}).`);
  process.exit(1);
}
const files = [...new Set([...home.matchAll(/<(?:script|link|img)\b(?![^>]*loading="lazy")[^>]*?(?:src|href)="(\/[^"]+\.(?:js|css|woff2|webp|png|jpg)[^"]*)"/g)].map((m) => m[1]))];
const { items } = JSON.parse((await ask(probe, '10.9.9.9', 'warm-up', '/api/shop/products', null, { plain: true })).text);
const { rules } = JSON.parse((await ask(probe, '10.9.9.9', 'warm-up', '/api/shop/products?ids=', null, { plain: true })).text);
const plain = items.filter((p) => !p.fields && !p.askPhoto && !p.sizes);

const end = Date.now() + RAMP_MS + seconds * 1000;
async function visitor(n) {
  const who = `10.${n >> 16}.${(n >> 8) & 255}.${n & 255}`;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 6 });
  const think = () => sleep(1000 + Math.random() * 3000);
  await sleep(Math.random() * RAMP_MS);
  await ask(agent, who, 'home page', '/');
  await Promise.all(files.map((f) => ask(agent, who, 'site file', f)));
  let ordered = false;
  while (Date.now() < end) {
    const p = items[Math.floor(Math.random() * items.length)];
    await think();
    await ask(agent, who, 'shop page', '/shop');
    await think();
    await ask(agent, who, 'product page', `/shop/${p.id}`);
    await ask(agent, who, 'visit count', '/api/visit', { path: `/shop/${p.id}` });
    await ask(agent, who, 'photo', p.photo);
    await think();
    await ask(agent, who, 'search', `/api/shop/products?q=${encodeURIComponent(p.name.split(' ')[0])}`);
    if (!ordered && n % 10 === 0) {
      ordered = true;
      const b = plain[n % plain.length];
      await ask(agent, who, 'order', '/api/orders', { kind: 'order', attempt: randomUUID(), name: `Load Test ${n}`, phone: '5555555555', address: 'Load test', pin: '110001', lines: [{ id: b.id, way: 0, size: 0, qty: 1, text: [], pose: 0 }], total: sums(b.price, rules).total });
    }
  }
  agent.destroy();
}
const t0 = Date.now();
await Promise.all(Array.from({ length: visitors }, (_, n) => visitor(n)));
const took = (Date.now() - t0) / 1000;
delete times['warm-up'];
const at = (l, q) => `${Math.round(l[Math.min(l.length - 1, Math.floor(l.length * q))])} ms`;
let total = 0;
console.table(
  Object.fromEntries(
    Object.entries(times).map(([k, l]) => {
      l.sort((a, b) => a - b);
      total += l.length;
      return [k, { requests: l.length, half: at(l, 0.5), '95 of 100': at(l, 0.95), '99 of 100': at(l, 0.99), slowest: at(l, 1) }];
    }),
  ),
);
const bad = Object.entries(codes).filter(([k]) => !/ 20[014]$/.test(k));
console.log(`${visitors} visitors, ${total} requests in ${took.toFixed(0)} s (${Math.round(total / took)} a second). Failed: ${bad.length ? JSON.stringify(Object.fromEntries(bad)) : 'none'}`);
process.exit(bad.length ? 1 : 0);
