// End-to-end security checks against the PRODUCTION build (`npm run build` first).
// Starts the production server with no database, fetches the page, and checks what a visitor's browser gets.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, serve } from './serve.mjs';

let base;
let stop;
before(async () => ({ base, stop } = await serve({}, { test: false })));
after(() => stop?.());

const get = async (path = '/') => {
  const res = await fetch(base + path);
  return { res, html: await res.text() };
};

test('every response carries the security headers', async () => {
  const { res } = await get();
  const h = res.headers;
  assert.match(h.get('strict-transport-security') ?? '', /max-age=31536000/);
  assert.equal(h.get('x-content-type-options'), 'nosniff');
  assert.equal(h.get('x-frame-options'), 'DENY');
  assert.equal(h.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.match(h.get('permissions-policy') ?? '', /camera=\(\)/);
  assert.equal(h.get('x-powered-by'), null);
});

test('CSP nonce is fresh per request and stamped on every script', async () => {
  const a = await get();
  const b = await get();
  const nonceOf = (r) => (r.res.headers.get('content-security-policy') ?? '').match(/'nonce-([^']+)'/)?.[1];
  const na = nonceOf(a);
  assert.ok(na, 'CSP header with nonce missing');
  assert.notEqual(na, nonceOf(b), 'nonce must change per request');
  const scripts = [...a.html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(scripts.length > 0);
  for (const tag of scripts) {
    assert.ok(tag.includes(`nonce="${na}"`), `script without the request nonce: ${tag.slice(0, 90)}`);
  }
});

test('the page loads nothing from another origin', async () => {
  const { html } = await get();
  const external = [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)]
    .map((m) => m[1])
    .filter((u) => u.startsWith('//') || /^https?:/i.test(u));
  assert.deepEqual(external, []);
});

test('the whole site is rendered by React from components (all sections present)', async () => {
  const { html } = await get();
  for (const id of ['top', 'about', 'story', 'bento', 'services', 'ai', 'drones', 'billboards', 'print', 'quote', 'process', 'contact']) {
    assert.ok(html.includes(`id="${id}"`), `section #${id} missing`);
  }
});

test('no source file opts out of type checking or writes HTML strings', () => {
  // Belt and braces for the eslint rules: the legacy script is fully ported.
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(dir, e.name));
      else if (/\.tsx?$/.test(e.name)) files.push(join(dir, e.name));
    }
  };
  for (const d of ['app', 'components', 'lib']) walk(join(root, d));
  assert.ok(files.length > 20, 'expected the app sources');
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /@ts-(nocheck|ignore)/, `${f} opts out of type checking`);
    assert.doesNotMatch(src, /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\(|dangerouslySetInnerHTML/, `${f} writes HTML strings`);
  }
});

test('without a database the site shows, takes no orders, and is not in test mode', async () => {
  const { html } = await get();
  assert.ok(!html.includes('Test mode'));
  const same = { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' };
  assert.equal((await fetch(`${base}/api/orders`, { method: 'POST', headers: same, body: '{}' })).status, 503);
  assert.equal((await fetch(`${base}/api/pay/test`, { method: 'POST', headers: same, body: '{}' })).status, 404);
  assert.equal((await fetch(`${base}/pay/00000000-0000-4000-8000-000000000000`)).status, 404);
  assert.deepEqual(await (await fetch(`${base}/api/health`)).json(), { ok: true, database: 'none' });
});
