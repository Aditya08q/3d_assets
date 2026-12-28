// Orders and enquiries in the database. Customers' details live here: they are never
// logged or put in an address, and are emailed to nobody but the customer.
import { randomInt } from 'node:crypto';
import { sql, tx } from '@/lib/server/db';
import { testMode } from '@/lib/server/mode';
import { claim, type FileInfo, tidyFiles } from './files';
import { queueMail } from './mails';
import { till } from './pay';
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
  pin: string;
  service: string;
  timeline: string;
  message: string;
  lines: OrderLine[];
  total: number;
  delivery: number;
  discount: number;
  coupon: string;
  wrap: number;
  gifted: boolean;
  gift_note: string;
  courier: string;
  tracking: string;
  tracking_url: string;
  token: string;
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

export type Receipt = { id: string; ref: string; payment: Payment; token: string };
/** Saves once per attempt: sending the same attempt again gives back the first receipt. */
export async function save(attempt: string, v: Enquiry | Order): Promise<Receipt> {
  const test = testMode();
  const isOrder = v.kind === 'order';
  const row = [
    makeRef(),
    attempt,
    v.kind,
    test,
    !isOrder ? 'none' : test ? 'test_waiting' : till() === 'razorpay' ? 'waiting' : 'none',
    v.name,
    v.email,
    v.phone,
    isOrder ? v.address : '',
    isOrder ? '3D Printing' : v.service,
    isOrder ? '' : v.timeline,
    v.message,
    JSON.stringify(isOrder ? v.lines : []),
    isOrder ? v.total : 0,
    ...(isOrder ? [v.pin, v.delivery, v.discount, v.coupon, v.wrap, v.gifted, v.giftNote] : ['', 0, 0, '', 0, false, '']),
  ];
  return tx(async (q) => {
    const [{ fresh, ...r }] = await q<Receipt & { fresh: boolean }>(
      `insert into mark.orders (ref, attempt, kind, test, payment, name, email, phone, address, service, timeline, message, lines, total,
         pin, delivery, discount, coupon, wrap, gifted, gift_note)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14, $15, $16, $17, $18, $19, $20, $21)
       on conflict (attempt) do update set attempt = excluded.attempt
       returning id, ref, payment, token, (xmax = 0) as fresh`,
      row,
    );
    if (fresh) {
      await claim(q, r.id, v.files);
      if (isOrder) await queueMail(q, r.id, 'placed');
    }
    return r;
  });
}

/** What the test payment page may show: no personal details. */
export async function toPay(id: string): Promise<{ ref: string; total: number; payment: Payment; token: string } | null> {
  const [r] = await sql<{ ref: string; total: number; payment: Payment; token: string }>("select ref, total, payment, token from mark.orders where id = $1 and test and kind = 'order'", [id]);
  return r ?? null;
}
/** Records a pretend payment. Real orders can never match. */
export async function pretendToPay(id: string, ok: boolean): Promise<boolean> {
  return tx(async (q) => {
    const rows = await q("update mark.orders set payment = $2, updated_at = now() where id = $1 and test and pay_id = '' and payment in ('test_waiting', 'test_failed') returning id", [
      id,
      ok ? 'test_paid' : 'test_failed',
    ]);
    if (rows.length && ok) await queueMail(q, id, 'paid');
    return rows.length > 0;
  });
}

/** The customer's own page. Its address is a secret only they have, and it still shows no name, phone or address. */
export type Mine = Pick<Saved, 'id' | 'ref' | 'test' | 'status' | 'payment' | 'lines' | 'total' | 'delivery' | 'discount' | 'coupon' | 'wrap' | 'gifted' | 'courier' | 'tracking' | 'tracking_url' | 'created_at'>;
export async function mine(token: string): Promise<Mine | null> {
  const [r] = await sql<Mine>(
    `select id, ref, test, status, payment, lines, total, delivery, discount, coupon, wrap, gifted, courier, tracking, tracking_url, created_at
     from mark.orders where token = $1 and kind = 'order'`,
    [token],
  );
  return r ?? null;
}
/** Finds that page for a customer who knows the reference and the phone number they ordered with. */
export async function find(ref: string, phone: string): Promise<string | null> {
  const digits = phone.replace(/\D/g, '').slice(-10);
  if (digits.length < 10) return null;
  const [r] = await sql<{ token: string }>("select token from mark.orders where ref = $1 and kind = 'order' and right(regexp_replace(phone, '\\D', '', 'g'), 10) = $2", [ref.trim().toUpperCase(), digits]);
  return r?.token ?? null;
}

export type Filter = { status: Status | ''; q: string; page: number };
export async function list({ status, q, page }: Filter): Promise<{ rows: Saved[]; total: number; counts: Record<string, number> }> {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const where = "($1 = '' or status = $1) and ($2 = '%%' or ref ilike $2 or name ilike $2 or email ilike $2 or phone ilike $2)";
  const [rows, [{ n }], tally] = await Promise.all([
    sql<Saved>(
      `select id, ref, kind, test, status, payment, name, email, phone, address, pin, service, timeline, message, lines, total,
         delivery, discount, coupon, wrap, gifted, gift_note, courier, tracking, tracking_url, token, note, alert, created_at
       from mark.orders where ${where} order by created_at desc, id limit $3 offset $4`,
      [status, like, PER_PAGE, (page - 1) * PER_PAGE],
    ),
    sql<{ n: number }>(`select count(*)::int as n from mark.orders where ${where}`, [status, like]),
    sql<{ status: string; n: number }>('select status, count(*)::int as n from mark.orders group by status'),
  ]);
  return { rows, total: n, counts: Object.fromEntries(tally.map((t) => [t.status, t.n])) };
}

/** The files of these orders, without their contents. */
export async function filesOf(ids: string[]): Promise<(FileInfo & { order_id: string })[]> {
  return ids.length ? sql('select id, order_id, name, type, size from mark.files where order_id = any($1::uuid[]) order by created_at', [ids]) : [];
}

export type Change = { status?: Status; note?: string; courier?: string; tracking?: string; tracking_url?: string };
export async function change(id: string, to: Change): Promise<boolean> {
  return tx(async (q) => {
    const [r] = await q<{ kind: string }>(
      `update mark.orders set status = coalesce($2, status), note = coalesce($3, note), courier = coalesce($4, courier),
         tracking = coalesce($5, tracking), tracking_url = coalesce($6, tracking_url), updated_at = now(),
         finished_at = case when coalesce($2, status) in ('done', 'cancelled') then coalesce(finished_at, now()) end
       where id = $1 returning kind`,
      [id, to.status ?? null, to.note ?? null, to.courier ?? null, to.tracking ?? null, to.tracking_url ?? null],
    );
    if (r?.kind === 'order' && (to.status === 'sent' || to.status === 'cancelled')) await queueMail(q, id, to.status);
    return Boolean(r);
  });
}
export async function remove(id: string): Promise<boolean> {
  return (await sql('delete from mark.orders where id = $1 returning id', [id])).length > 0;
}

/** Housekeeping: old enquiries, used-up limits, old visit counts and old files. Run on a timer by instrumentation.ts. */
export async function tidy(): Promise<void> {
  await sql("delete from mark.orders where kind = 'enquiry' and created_at < now() - $1::interval", [KEEP_ENQUIRIES]);
  await sql('delete from mark.limits where until < now()');
  await sql("delete from mark.visits where day < current_date - 800");
  await tidyFiles();
}
