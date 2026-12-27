// For the host's health check and uptime monitors. Says whether the site and its
// database answer, and nothing else.
import { sql } from '@/lib/server/db';
import { hasDatabase } from '@/lib/server/mode';
import { json } from '@/lib/shop/server/api';

const held = globalThis as typeof globalThis & { markHealth?: { at: number; ok: Promise<boolean> } };

export async function GET(): Promise<Response> {
  if (!hasDatabase()) return json({ ok: true, database: 'none' });
  // Asked at most every five seconds, however often this address is called.
  if (!held.markHealth || Date.now() - held.markHealth.at > 5000)
    held.markHealth = {
      at: Date.now(),
      ok: sql('select 1 from mark.catalog limit 1').then(
        () => true,
        () => false,
      ),
    };
  const ok = await held.markHealth.ok;
  return json({ ok, database: ok ? 'ok' : 'down' }, ok ? 200 : 503);
}
