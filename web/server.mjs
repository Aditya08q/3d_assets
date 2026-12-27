// The production server (npm start). It is Next.js with three additions: public
// pages are kept for up to a minute (lib/server/pageCache.mjs), it can use several
// processor cores (WEB_CONCURRENCY), and it finishes open requests before stopping.
import cluster from 'node:cluster';
import http from 'node:http';
import next from 'next';
import { Busy, keyOf, newNonce, PageCache, stamp } from './lib/server/pageCache.mjs';
import { testModeFor } from './lib/server/mode.ts';

process.env.NODE_ENV = 'production';
const port = Number(process.env.PORT) || 3000;
const hostname = process.env.HOST || '0.0.0.0';
const testMode = testModeFor(process.env);
if (process.env.MARK_TEST_MODE === 'on' && !testMode)
  console.error('MARK_TEST_MODE is ignored: DATABASE_URL is a real database. Remove MARK_TEST_MODE from this server.');
// The built-in test database belongs to one process.
const workers = process.env.DATABASE_URL ? Math.max(1, Number(process.env.WEB_CONCURRENCY) || 1) : 1;

if (cluster.isPrimary && workers > 1) {
  let stopping = false;
  for (let i = 0; i < workers; i++) cluster.fork();
  cluster.on('exit', (_w, code) => {
    if (stopping) return;
    console.error(`a web process stopped (${code}), starting another`);
    setTimeout(() => !stopping && cluster.fork(), 1000);
  });
  for (const s of ['SIGTERM', 'SIGINT'])
    process.on(s, () => {
      stopping = true;
      for (const w of Object.values(cluster.workers)) w.kill(s);
    });
} else await serve();

async function serve() {
  const app = next({ dev: false, dir: import.meta.dirname, hostname, port });
  await app.prepare();
  const handle = app.getRequestHandler();

  // Pages to keep are made by asking Next.js over a private local connection.
  const inner = http.createServer((req, res) => void handle(req, res));
  inner.keepAliveTimeout = 60_000;
  await new Promise((ok) => inner.listen(0, '127.0.0.1', ok));
  const agent = new http.Agent({ keepAlive: true, maxSockets: 8 });
  const render = (path) =>
    new Promise((ok, no) => {
      const req = http.get({ port: inner.address().port, host: '127.0.0.1', path, agent, headers: { accept: 'text/html' }, timeout: 30_000 }, (res) => {
        const parts = [];
        res.on('data', (b) => parts.push(b));
        res.on('error', no);
        res.on('end', () => {
          const { connection: _c, 'keep-alive': _k, 'transfer-encoding': _t, 'content-length': _l, date: _d, etag: _e, ...headers } = res.headers;
          ok({ status: res.statusCode, headers, body: Buffer.concat(parts) });
        });
      });
      req.on('timeout', () => req.destroy(new Error('page took too long')));
      req.on('error', no);
    });
  // The store tells us which catalog is current. Until it has loaded, or while the
  // database is away with nothing in memory, -1 means "do not keep this page".
  const version = async () => (await globalThis.markCatalogId?.().catch(() => -1)) ?? -1;
  const pages = new PageCache({ render, version });

  async function answer(req, res, key) {
    let page;
    try {
      page = await pages.get(key);
    } catch (e) {
      if (!(e instanceof Busy)) console.error('page failed:', e.message);
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '5', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end('The site is very busy. Please reload in a few seconds.');
    }
    const headers = { ...page.headers, vary: 'Accept-Encoding, RSC, Next-Router-State-Tree, Next-Router-Prefetch' };
    let { body } = page;
    if (page.cut) {
      const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
      const made = stamp(page.cut, newNonce(), gzip);
      body = made.body;
      headers['content-security-policy'] = made.csp;
      if (gzip) headers['content-encoding'] = 'gzip';
    }
    res.writeHead(page.status, { ...headers, 'content-length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  const server = http.createServer((req, res) => {
    const key = keyOf(req.method, req.url, req.headers);
    if (key) void answer(req, res, key);
    else void handle(req, res);
  });
  // Longer than any proxy in front keeps a connection, so it never reuses a closed one.
  server.keepAliveTimeout = 75_000;
  server.listen({ port, host: hostname, backlog: 2048 }, () => {
    if (!cluster.isWorker || cluster.worker.id === 1) console.log(`Mark is running on http://localhost:${port}${testMode ? ' in TEST MODE (nothing is sold or charged)' : ''}`);
  });

  const stop = () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 10_000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
