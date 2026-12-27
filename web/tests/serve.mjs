// Starts the production server (`npm run build` first) on a free port, with a
// throwaway database. TEST_DATABASE_URL runs the same tests on a real Postgres on
// this computer; its tables are emptied first, so never point it at live data.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
const freePort = () =>
  new Promise((ok) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

export async function serve(env = {}, { test = true } = {}) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const data = mkdtempSync(join(tmpdir(), 'mark-db-'));
  const real = process.env.TEST_DATABASE_URL;
  if (test && real) {
    if (!['localhost', '127.0.0.1'].includes(new URL(real).hostname)) throw new Error('TEST_DATABASE_URL must be on this computer');
    const { default: pg } = await import('pg');
    const c = new pg.Client(real);
    await c.connect();
    await c.query('truncate mark.catalog, mark.media, mark.orders, mark.limits, mark.files, mark.mails, mark.reviews, mark.visits');
    await c.end();
  }
  let log = '';
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, DATABASE_URL: '', NODE_ENV: 'production', HOST: '127.0.0.1', PORT: String(port), ...(test ? { MARK_TEST_MODE: 'on', MARK_TEST_DB: data, DATABASE_URL: real ?? '' } : {}), ...env },
  });
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => (log += d));
  const stop = async () => {
    const gone = new Promise((ok) => child.once('exit', ok));
    child.kill('SIGKILL');
    await gone;
    rmSync(data, { recursive: true, force: true });
  };
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${base}/shop`)).ok) return { base, stop, log: () => log };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  await stop();
  throw new Error(`the server did not come up (did you run \`npm run build\`?)\n${log}`);
}
