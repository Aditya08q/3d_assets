// Visitor numbers without following anyone: a count per day for each page, each
// site people came from, and each step towards an order. No cookie, no address, no
// device, nothing that says two views were the same person.
import { sql } from './db';
import { today } from '../shop/total';

const FLUSH_MS = 5000;
/** Names of other sites come from the browser, so a day holds only so many. */
const MAX_NAMES = 300;
type State = { counts: Map<string, number>; timer?: NodeJS.Timeout; day: string; sources: Set<string>; who: Map<string, number>; reset: number };
const g = globalThis as typeof globalThis & { markVisits?: State };
const s: State = (g.markVisits ??= { counts: new Map(), day: '', sources: new Set(), who: new Map(), reset: 0 });

/** At most 60 counts a minute per address. Kept in memory for that minute only. */
export function tooMany(who: string): boolean {
  if (Date.now() > s.reset) {
    s.who.clear();
    s.reset = Date.now() + 60_000;
  }
  const n = (s.who.get(who) ?? 0) + 1;
  if (s.who.size < 50_000 || n > 1) s.who.set(who, n);
  return n > 60;
}

async function flush(): Promise<void> {
  s.timer = undefined;
  const l = [...s.counts].map(([k, n]) => [...k.split('\n'), n] as [string, string, string, number]);
  s.counts.clear();
  if (!l.length) return;
  await sql(
    `insert into mark.visits as v (day, kind, name, n) select * from unnest($1::date[], $2::text[], $3::text[], $4::int[])
     on conflict (day, kind, name) do update set n = v.n + excluded.n`,
    [l.map((x) => x[0]), l.map((x) => x[1]), l.map((x) => x[2]), l.map((x) => x[3])],
  ).catch((e: unknown) => console.error('visitor numbers not saved:', e instanceof Error ? e.message : 'unknown error'));
}
export type VisitKind = 'visit' | 'page' | 'source' | 'step';
export function count(kind: VisitKind, name: string): void {
  const day = today();
  if (day !== s.day) {
    s.day = day;
    s.sources.clear();
  }
  let n = name;
  if (kind === 'source' && !s.sources.has(n)) {
    if (s.sources.size >= MAX_NAMES) n = 'other sites';
    else s.sources.add(n);
  }
  const k = `${day}\n${kind}\n${n}`;
  s.counts.set(k, (s.counts.get(k) ?? 0) + 1);
  s.timer ??= setTimeout(() => void flush(), FLUSH_MS).unref();
}

export type Stats = { days: { day: string; visits: number; pages: number; orders: number }[]; pages: [string, number][]; sources: [string, number][]; steps: Record<string, number> };
export async function stats(days: number): Promise<Stats> {
  await flush();
  const from = "((now() at time zone 'Asia/Kolkata')::date - $1::int + 1)";
  const [daily, top, steps] = await Promise.all([
    sql<Stats['days'][number]>(
      `select to_char(d, 'YYYY-MM-DD') as day,
         coalesce((select sum(n) from mark.visits v where v.day = d::date and kind = 'visit'), 0)::int as visits,
         coalesce((select sum(n) from mark.visits v where v.day = d::date and kind = 'page'), 0)::int as pages,
         (select count(*) from mark.orders o where kind = 'order' and (o.created_at at time zone 'Asia/Kolkata')::date = d::date)::int as orders
       from generate_series(${from}, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d order by d`,
      [days],
    ),
    sql<{ kind: string; name: string; n: number }>(
      `select kind, name, n from (
         select kind, name, sum(n)::int as n, row_number() over (partition by kind order by sum(n) desc, name) as place
         from mark.visits where day >= ${from} and kind in ('page', 'source') group by kind, name) x where place <= 12 order by n desc, name`,
      [days],
    ),
    sql<{ name: string; n: number }>(`select name, sum(n)::int as n from mark.visits where kind = 'step' and day >= ${from} group by name`, [days]),
  ]);
  const pick = (k: string): [string, number][] => top.filter((t) => t.kind === k).map((t) => [t.name, t.n]);
  return { days: daily, pages: pick('page'), sources: pick('source'), steps: Object.fromEntries(steps.map((x) => [x.name, x.n])) };
}
