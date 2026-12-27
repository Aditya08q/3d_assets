// Taking payment. Razorpay hosts the page where customers pay (a payment link per
// order), so no card or UPI detail ever reaches this site. An order counts as paid
// only when Razorpay itself says so: every "paid" signal, from the customer coming
// back or from the webhook, makes the server ask Razorpay for the link's state.
//
// Which till is open:
//   dummy     test mode without keys: the pretend payment page, charges nobody
//   razorpay  test mode with rzp_test_ keys, or a live site with rzp_live_ keys
//   none      orders are saved and the owner arranges payment
import { createHmac, timingSafeEqual } from 'node:crypto';
import { sql, tx } from '../server/db.ts';
import { isLocal, testModeFor } from '../server/mode.ts';
import { queueMail } from './mails.ts';

type Env = Record<string, string | undefined>;
export type Till = 'dummy' | 'razorpay' | 'none';

export function tillFor(env: Env): { till: Till; why?: string } {
  const test = testModeFor(env);
  const off: Till = test ? 'dummy' : 'none';
  const key = env.RAZORPAY_KEY_ID ?? '';
  if (!key && !env.RAZORPAY_KEY_SECRET) return { till: off };
  if (!key || !env.RAZORPAY_KEY_SECRET) return { till: off, why: 'Set both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.' };
  if (key.startsWith('rzp_test_')) return test ? { till: 'razorpay' } : { till: off, why: 'These are Razorpay test keys, and they only work in test mode.' };
  if (!key.startsWith('rzp_live_')) return { till: off, why: 'RAZORPAY_KEY_ID should start with rzp_test_ or rzp_live_.' };
  if (test) return { till: off, why: 'Live Razorpay keys are ignored in test mode.' };
  if (env.RAZORPAY_LIVE !== 'on') return { till: off, why: 'Real payment waits for RAZORPAY_LIVE=on. Try a full purchase with Razorpay test keys first.' };
  if (!env.RAZORPAY_WEBHOOK_SECRET || !env.SITE_URL?.startsWith('https://')) return { till: off, why: 'Real payment also needs RAZORPAY_WEBHOOK_SECRET and SITE_URL (https).' };
  return { till: 'razorpay' };
}
export const till = (): Till => tillFor(process.env).till;

type Link = { id: string; short_url: string; status: string; amount: number; amount_paid: number; currency: string; reference_id: string };
async function ask(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Link> {
  // Only the tests point this elsewhere, and only at this computer.
  const other = process.env.RAZORPAY_API;
  const base = other && isLocal(other) && testModeFor(process.env) ? other : 'https://api.razorpay.com';
  const r = await fetch(`${base}/v1/payment_links${path}`, {
    method,
    headers: { Authorization: `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Razorpay answered ${r.status}`);
  return (await r.json()) as Link;
}

const OPEN = "payment in ('waiting', 'test_waiting') and status <> 'cancelled'";
export type Start = { url: string } | 'busy' | 'closed';
/** The address where this order is paid. Made once, then reused. */
export async function startPayment(token: string, site: string): Promise<Start> {
  if (till() !== 'razorpay') return 'closed';
  const [o] = await sql<{ id: string; ref: string; total: number; pay_url: string }>(`select id, ref, total, pay_url from mark.orders where token = $1 and ${OPEN}`, [token]);
  if (!o) return 'closed';
  if (o.pay_url) return { url: o.pay_url };
  // Two presses at once must not make two links, so one of them takes the order for 20 seconds.
  const [mine] = await sql<{ tries: number }>(
    `update mark.orders set pay_at = now(), pay_tries = pay_tries + 1 where id = $1 and pay_id = '' and ${OPEN}
       and (pay_at is null or pay_at < now() - interval '20 seconds') returning pay_tries as tries`,
    [o.id],
  );
  if (!mine) return 'busy';
  let link: Link;
  try {
    link = await ask('POST', '/', {
      amount: o.total * 100,
      currency: 'INR',
      description: `Order ${o.ref}`,
      // Razorpay takes each reference once, so a second try needs its own.
      reference_id: mine.tries > 1 ? `${o.ref}-${mine.tries}` : o.ref,
      callback_url: `${site}/order/${token}`,
      callback_method: 'get',
      notify: { sms: false, email: false },
      reminder_enable: false,
    });
    if (!/^plink_\w+$/.test(link.id) || !link.short_url.startsWith('https://')) throw new Error('Razorpay sent an unexpected answer');
  } catch (e) {
    await sql('update mark.orders set pay_at = null where id = $1', [o.id]);
    throw e;
  }
  await sql('update mark.orders set pay_id = $2, pay_url = $3 where id = $1', [o.id, link.id, link.short_url]);
  return { url: link.short_url };
}

/** Asks Razorpay about a link and records what it says. */
export async function settle(payId: string): Promise<void> {
  const [o] = await sql<{ id: string; ref: string; total: number }>("select id, ref, total from mark.orders where pay_id = $1 and payment in ('waiting', 'test_waiting')", [payId]);
  if (!o) return;
  const link = await ask('GET', `/${encodeURIComponent(payId)}`);
  if (link.status === 'expired' || link.status === 'cancelled') {
    await sql("update mark.orders set pay_id = '', pay_url = '', pay_at = null where id = $1 and pay_id = $2", [o.id, payId]);
    return;
  }
  if (link.status !== 'paid') return;
  if (link.id !== payId || link.currency !== 'INR' || link.amount !== o.total * 100 || link.amount_paid < link.amount) {
    console.error(`payment for ${o.ref} does not match the order: check it in Razorpay`);
    return;
  }
  await tx(async (q) => {
    const rows = await q("update mark.orders set payment = case when test then 'test_paid' else 'paid' end, updated_at = now() where id = $1 and payment in ('waiting', 'test_waiting') returning id", [o.id]);
    if (rows.length) await queueMail(q, o.id, 'paid');
  });
}
/** When the customer looks at their order: ask, but not on every reload. */
export async function checkPayment(token: string): Promise<void> {
  if (till() !== 'razorpay') return;
  const [o] = await sql<{ pay_id: string }>(
    "update mark.orders set pay_at = now() where token = $1 and pay_id <> '' and payment in ('waiting', 'test_waiting') and (pay_at is null or pay_at < now() - interval '2 seconds') returning pay_id",
    [token],
  );
  if (o) await settle(o.pay_id);
}
/** A cancelled or deleted order should not be payable. */
export async function closePayment(id: string): Promise<void> {
  if (till() !== 'razorpay') return;
  const [o] = await sql<{ pay_id: string }>("select pay_id from mark.orders where id = $1 and pay_id <> '' and payment in ('waiting', 'test_waiting')", [id]);
  if (o) await ask('POST', `/${encodeURIComponent(o.pay_id)}/cancel`);
}

export function signed(raw: Uint8Array, signature: string | null, secret = process.env.RAZORPAY_WEBHOOK_SECRET): boolean {
  if (!secret || !signature || !/^[0-9a-f]{64}$/.test(signature)) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(raw).digest(), Buffer.from(signature, 'hex'));
}
