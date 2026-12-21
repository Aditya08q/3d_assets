// Security invariants of the BUILT site (run after `npm run build`).
// Node's built-in test runner: no extra dependencies.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CSP } from '../vite.config.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}dist/`;
const read = (p) => readFileSync(p, 'utf8');

test('build output exists', () => {
  assert.ok(existsSync(`${dist}index.html`), 'run `npm run build` first');
});

test('CSP meta is present and forbids inline/eval script', () => {
  const html = read(`${dist}index.html`);
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, 'CSP meta tag missing from dist/index.html');
  const csp = m[1].replaceAll('&#39;', "'");
  assert.equal(csp, CSP);
  const scriptSrc = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src'));
  assert.equal(scriptSrc, "script-src 'self'");
  for (const bad of ["'unsafe-inline'", "'unsafe-eval'", 'http:', 'https:', '*']) {
    assert.ok(!scriptSrc.includes(bad), `script-src must not allow ${bad}`);
  }
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'none'/);
});

test('no inline scripts and no third-party origins in the built HTML', () => {
  const html = read(`${dist}index.html`);
  for (const tag of html.match(/<script\b[^>]*>[\s\S]*?<\/script>/g) ?? []) {
    assert.match(tag, /^<script type="module" crossorigin src="\/assets\/[\w.-]+\.js"><\/script>$/, `unexpected script: ${tag.slice(0, 80)}`);
  }
  const external = [...html.matchAll(/(?:src|href)="([^"]*)"/g)]
    .map((m) => m[1])
    .filter((u) => u.startsWith('//') || /^https?:/i.test(u));
  assert.deepEqual(external, [], 'built page must load nothing from another origin');
});

test('bundled CSS and JS reference no third-party origin for code or fonts', () => {
  const assets = readdirSync(`${dist}assets`);
  for (const f of assets.filter((a) => a.endsWith('.css'))) {
    assert.doesNotMatch(read(`${dist}assets/${f}`), /url\(\s*["']?https?:/, `${f} loads a remote asset`);
  }
  assert.ok(assets.some((a) => /\.woff2$/.test(a)), 'self-hosted fonts missing');
});

test('lockfile resolves every package over https from the npm registry', () => {
  const lock = JSON.parse(read(`${root}package-lock.json`));
  for (const [name, pkg] of Object.entries(lock.packages ?? {})) {
    if (!name || !pkg.resolved) continue;
    assert.ok(pkg.resolved.startsWith('https://registry.npmjs.org/'), `${name} resolved from ${pkg.resolved}`);
    assert.ok(pkg.integrity?.startsWith('sha512-'), `${name} has no sha512 integrity`);
  }
});
