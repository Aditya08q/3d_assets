// Counts tries per caller in the database, so the count holds across restarts and
// across several servers. Addresses are stored only as a keyed hash.
import { createHmac, randomBytes } from 'node:crypto';
import { isIPv6 } from 'node:net';
import { sql } from './db';

const held = globalThis as typeof globalThis & { markSalt?: string };
const key = (what: string, who: string): string => {
  const secret = process.env.ADMIN_SESSION_SECRET || (held.markSalt ??= randomBytes(32).toString('hex'));
  return `${what}:${createHmac('sha256', secret).update(who).digest('base64url').slice(0, 27)}`;
};

/** One home or phone line holds a whole /64 of IPv6 addresses and can use a new one
 *  for every request, so those count as one visitor. IPv4 is left as it is. */
function network(address: string): string {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.[1];
  if (v4 || !isIPv6(address)) return v4 ?? address;
  // The URL parser writes every address the same short way: lower case, no leading zeros.
  const [head, tail] = new URL(`http://[${address.split('%')[0]}]`).hostname.slice(1, -1).split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const gap = Array<string>(8 - start.length - end.length).fill('0');
  return `${[...start, ...gap, ...end].slice(0, 4).join(':')}::/64`;
}

/** The visitor's address. Proxies append to this header, so only the end of it can
 *  be trusted: the last entry behind one proxy, the one before it behind two. */
export function caller(req: Request): string {
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXIES) || 1);
  return network(req.headers.get('x-forwarded-for')?.split(',').at(-hops)?.trim() || 'unknown');
}

/** Adds one try and returns how many there have been in this window. */
export async function hit(what: string, who: string, windowMs: number): Promise<number> {
  const [{ n }] = await sql<{ n: number }>(
    `insert into mark.limits as l (key, n, until) values ($1, 1, now() + $2::int * interval '1 millisecond')
     on conflict (key) do update set
       n = case when l.until < now() then 1 else l.n + 1 end,
       until = case when l.until < now() then excluded.until else l.until end
     returning n`,
    [key(what, who), windowMs],
  );
  return n;
}
/** Takes `amount` from what this caller may use in one window. False, and nothing is
 *  taken, when it does not fit. `amount` must not be over `max`. */
export async function spend(what: string, who: string, windowMs: number, amount: number, max: number): Promise<boolean> {
  const rows = await sql(
    `insert into mark.limits as l (key, n, until) values ($1, $3::int, now() + $2::int * interval '1 millisecond')
     on conflict (key) do update set
       n = case when l.until < now() then excluded.n else l.n + excluded.n end,
       until = case when l.until < now() then excluded.until else l.until end
     where l.until < now() or l.n + excluded.n <= $4::int
     returning n`,
    [key(what, who), windowMs, amount, max],
  );
  return rows.length > 0;
}
/** Milliseconds until this caller may try again, or 0. */
export async function wait(what: string, who: string, max: number): Promise<number> {
  const [r] = await sql<{ ms: number }>('select ceil(extract(epoch from until - now()) * 1000)::int as ms from mark.limits where key = $1 and until > now() and n >= $2', [
    key(what, who),
    max,
  ]);
  return r?.ms ?? 0;
}
export async function forget(what: string, who: string): Promise<void> {
  await sql('delete from mark.limits where key = $1', [key(what, who)]);
}
