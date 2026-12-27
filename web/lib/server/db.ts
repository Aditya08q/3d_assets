// One way to talk to Postgres. DATABASE_URL picks the server. In test mode without
// one, a small Postgres runs inside this process and keeps its files in
// web/scratch/db, so nothing has to be installed or signed up for.
import path from 'node:path';
import type { Pool, PoolConfig } from 'pg';
import { START, STEPS } from '../../db/schema.ts';
import { isLocal, testMode } from './mode.ts';

type Rows = Record<string, unknown>[];
export type Sql = <T extends object = Record<string, unknown>>(text: string, values?: unknown[]) => Promise<T[]>;
type Db = { sql: Sql; tx: <T>(run: (sql: Sql) => Promise<T>) => Promise<T>; close: () => Promise<void> };
type Runner = { query: (text: string, values?: unknown[]) => Promise<{ rows: unknown }> };

const over = (c: Runner): Sql => async (text, values) => (await c.query(text, values)).rows as Rows as never;

/** Runs the steps in db/schema.ts that this database has not had yet. */
export async function migrate(sql: Sql, script: (text: string) => Promise<unknown>): Promise<number> {
  await script(START);
  const [{ done }] = await sql<{ done: number }>('select coalesce(max(n), 0)::int as done from mark.steps');
  for (let n = done; n < STEPS.length; n++) {
    await script(STEPS[n]);
    await sql('insert into mark.steps (n) values ($1)', [n + 1]);
  }
  return STEPS.length - done;
}

export function poolConfig(raw: string, ca = process.env.DATABASE_CA_CERT): PoolConfig {
  const url = new URL(raw);
  // The certificate is always checked, whatever sslmode the copied address asks for.
  for (const k of ['sslmode', 'sslrootcert', 'uselibpqcompat']) url.searchParams.delete(k);
  return {
    connectionString: url.href,
    ssl: isLocal(raw) ? false : { rejectUnauthorized: true, ...(ca ? { ca: ca.replaceAll('\\n', '\n') } : {}) },
    max: Number(process.env.DATABASE_POOL) || 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30_000,
    query_timeout: 10_000,
  };
}

async function server(url: string): Promise<Db> {
  const { default: pg } = await import('pg');
  const pool: Pool = new pg.Pool(poolConfig(url));
  // A dropped idle connection is replaced on the next query, not a crash.
  pool.on('error', (e) => console.error('database connection lost:', e.message));
  return {
    sql: over(pool),
    async tx(run) {
      const c = await pool.connect();
      let broken = false;
      try {
        await c.query('begin');
        const out = await run(over(c));
        await c.query('commit');
        return out;
      } catch (e) {
        await c.query('rollback').catch(() => (broken = true));
        throw e;
      } finally {
        c.release(broken);
      }
    },
    close: () => pool.end(),
  };
}

async function local(): Promise<Db> {
  const { mkdir } = await import('node:fs/promises');
  const { PGlite } = await import('@electric-sql/pglite');
  const dir = path.resolve(/* turbopackIgnore: true */ process.env.MARK_TEST_DB || path.join(process.cwd(), 'scratch', 'db'));
  await mkdir(dir, { recursive: true });
  const lite = await PGlite.create(dir);
  await lite.transaction((t) => migrate(over(t), (s) => t.exec(s)));
  return { sql: over(lite), tx: (run) => lite.transaction((t) => run(over(t))), close: () => lite.close() };
}

// Next.js can load this file more than once in one process; the pool must exist once.
const held = globalThis as typeof globalThis & { markDb?: Promise<Db> };
export function db(): Promise<Db> {
  if (!held.markDb) {
    const url = process.env.DATABASE_URL;
    if (!url && !testMode()) return Promise.reject(new Error('DATABASE_URL is not set'));
    held.markDb = url ? server(url) : local();
    held.markDb.catch(() => (held.markDb = undefined));
  }
  return held.markDb;
}
export const sql: Sql = async (text, values) => (await db()).sql(text, values);
export const tx = async <T>(run: (sql: Sql) => Promise<T>): Promise<T> => (await db()).tx(run);
