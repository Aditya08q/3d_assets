// npm run db:setup: creates or updates the tables in the database that
// DATABASE_URL points at. Safe to run again: it only adds what is missing.
import pg from 'pg';
import { migrate, poolConfig } from '../lib/server/db.ts';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Add it to web/.env.local or to this command’s environment.');
  process.exit(1);
}
const { query_timeout: _none, ...config } = poolConfig(url);
const client = new pg.Client(config);
try {
  await client.connect();
  await client.query('begin');
  // Two deploys at once wait for each other.
  await client.query('select pg_advisory_xact_lock(7200)');
  const added = await migrate(async (text, values) => (await client.query(text, values)).rows, (text) => client.query(text));
  await client.query('commit');
  console.log(added ? `Database ready (${added} ${added === 1 ? 'step' : 'steps'} run).` : 'Database already up to date.');
} catch (e) {
  console.error('Database setup failed and changed nothing:', e.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
