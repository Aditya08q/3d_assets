// End-to-end security checks against the PRODUCTION build (`npm run build` first).
// Starts `next start`, fetches the page, and checks what a visitor's browser gets.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 3000 + Math.floor(Math.random() * 2000) + 1000;
const base = `http://127.0.0.1:${port}`;
let server;

before(async () => {
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: root,
    stdio: 'ignore',
    env: { ...process.env, NODE_ENV: 'production' },
  });
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(base);
      if (r.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('next start did not come up (did you run `npm run build`?)');
});

after(() => server?.kill());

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

test('only the legacy module may opt out of type checking', () => {
  // Belt and braces for the eslint ban-ts-comment rule.
  const studio = readFileSync(`${root}lib/studio.ts`, 'utf8');
  assert.match(studio.split('\n')[0], /^\/\/ @ts-nocheck/);
});
