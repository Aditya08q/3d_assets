// Orders and enquiries in the database. Customers' details live here and nowhere
// else: they are never logged, emailed or put in an address.
import { randomInt } from 'node:crypto';
import { sql } from '@/lib/server/db';
import { testMode } from '@/lib/server/mode';
import type { Enquiry, Order, OrderLine, Payment, Status } from './schema';

export type Saved = {
  id: string;
  ref: string;
  kind: 'order' | 'enquiry';
  test: boolean;
  status: Status;
  payment: Payment;
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
  timeline: string;
  message: string;
  lines: OrderLine[];
  total: number;
  note: string;
  alert: 'waiting' | 'sent' | 'test';
  created_at: Date;
};
export const PER_PAGE = 50;
/** Enquiries hold a person's details with no sale to account for, so they are not kept for ever. */
const KEEP_ENQUIRIES = '12 months';

// No 0/O, 1/I/L or U, so a reference can be read out over the phone.
const LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const makeRef = (): string => `MK-${Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join('')}`;

export type Receipt = { id: string; ref: string; payment: Payment };
/** Saves once per attempt: sending the same attempt again gives back the first receipt. */
export async function save(attempt: string, v: Enquiry | Order): Promise<Receipt> {
  const test = testMode();
  const isOrder = v.kind === 'order';
  const row = [
    makeRef(),
    attempt,
    v.kind,
    test,
    test && isOrder ? 'test_waiting' : 'none',
    v.name,
    v.email,
    v.phone,
    isOrder ? v.address : '',
    isOrder ? '3D Printing' : v.service,
    isOrder ? '' : v.timeline,
    v.message,
    JSON.stringify(isOrder ? v.lines : []),
    isOrder ? v.total : 0,
  ];
  const [r] = await sql<Receipt>(
    `insert into mark.orders (ref, attempt, kind, test, payment, name, email, phone, address, service, timeline, message, lines, total)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14)
     on conflict (attempt) do update set attempt = excluded.attempt
     returning id, ref, payment`,
    row,
  );
  return r;
}

/** What the test payment page may show: no personal details. */
export async function toPay(id: string): Promise<{ ref: string; total: number; payment: Payment } | null> {
  const [r] = await sql<{ ref: string; total: number; payment: Payment }>("select ref, total, payment from mark.orders where id = $1 and test and kind = 'order'", [id]);
  return r ?? null;
}
/** Records a pretend payment. Real orders can never match. */
export async function pretendToPay(id: string, ok: boolean): Promise<boolean> {
  const rows = await sql("update mark.orders set payment = $2, updated_at = now() where id = $1 and test and payment in ('test_waiting', 'test_failed') returning id", [
    id,
    ok ? 'test_paid' : 'test_failed',
  ]);
  return rows.length > 0;
}

export type Filter = { status: Status | ''; q: string; page: number };
export async function list({ status, q, page }: Filter): Promise<{ rows: Saved[]; total: number; counts: Record<string, number> }> {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const where = "($1 = '' or status = $1) and ($2 = '%%' or ref ilike $2 or name ilike $2 or email ilike $2 or phone ilike $2)";
  const [rows, [{ n }], tally] = await Promise.all([
    sql<Saved>(
      `select id, ref, kind, test, status, payment, name, email, phone, address, service, timeline, message, lines, total, note, alert, created_at
       from mark.orders where ${where} order by created_at desc, id limit $3 offset $4`,
      [status, like, PER_PAGE, (page - 1) * PER_PAGE],
    ),
    sql<{ n: number }>(`select count(*)::int as n from mark.orders where ${where}`, [status, like]),
    sql<{ status: string; n: number }>('select status, count(*)::int as n from mark.orders group by status'),
  ]);
  return { rows, total: n, counts: Object.fromEntries(tally.map((t) => [t.status, t.n])) };
}

export async function change(id: string, to: { status?: Status; note?: string }): Promise<boolean> {
  const rows = await sql('update mark.orders set status = coalesce($2, status), note = coalesce($3, note), updated_at = now() where id = $1 returning id', [
    id,
    to.status ?? null,
    to.note ?? null,
  ]);
  return rows.length > 0;
}
export async function remove(id: string): Promise<boolean> {
  return (await sql('delete from mark.orders where id = $1 returning id', [id])).length > 0;
}

/** Housekeeping: old enquiries and used-up limits. */
export async function tidy(): Promise<void> {
  await sql("delete from mark.orders where kind = 'enquiry' and created_at < now() - $1::interval", [KEEP_ENQUIRIES]);
  await sql('delete from mark.limits where until < now()');
}
