// Emails to customers: order received, payment received, on its way, cancelled.
// They are queued with the order, so a busy or broken email service loses none.
// Until Resend is set up, test mode shows them in the admin panel instead.
import { sql, type Sql } from '../server/db.ts';
import { testMode } from '../server/mode.ts';
import { inr } from '../shop/price.ts';
import type { OrderLine, Payment } from './schema';

export type MailKind = 'placed' | 'paid' | 'sent' | 'cancelled';
export type Mails = 'on' | 'test' | 'off';
/** Customers can only be written to from the shop's own domain, and need a link that works. */
export const customerMail = (): Mails =>
  testMode() ? 'test' : process.env.RESEND_API_KEY && process.env.ALERT_EMAIL_FROM && process.env.SITE_URL ? 'on' : 'off';
export const site = (): string => (process.env.SITE_URL ?? '').replace(/\/+$/, '');
/** This site's address for links that leave it. A live site always uses SITE_URL, never what the visitor sent. */
export const siteOf = (req: Request): string => site() || (testMode() ? `http://${req.headers.get('host') ?? 'localhost:3000'}` : '');

export async function queueMail(q: Sql, order: string, kind: MailKind): Promise<void> {
  if (customerMail() === 'off') return;
  await q("insert into mark.mails (order_id, kind) select id, $2 from mark.orders where id = $1 and email <> '' on conflict do nothing", [order, kind]);
}

export type About = { ref: string; test: boolean; total: number; payment: Payment; lines: OrderLine[]; courier: string; tracking: string; tracking_url: string; token: string };
export function letter(kind: MailKind, o: About): { subject: string; text: string } {
  const paid = o.payment === 'paid' || o.payment === 'test_paid';
  // Nothing the customer typed: otherwise anyone could make the shop send their words to a stranger.
  const list = o.lines.map((l) => `- ${l.qty} x ${l.name}`).join('\n');
  const link = `See your order: ${site() || 'http://localhost:3000'}/order/${o.token}`;
  const body: Record<MailKind, [string, string[]]> = {
    placed: [`We have your order ${o.ref}`, ['Thank you for your order.', list, `Total: ${inr(o.total)}`, paid ? 'Your payment has arrived.' : 'If you have not paid yet, you can do that from your order page.']],
    paid: [`Payment received for ${o.ref}`, [`We received your payment of ${inr(o.total)}. Your order is in line to be printed.`]],
    sent: [`Your order ${o.ref} is on its way`, ['Your order has left our workshop.', [o.courier && `Courier: ${o.courier}`, o.tracking && `Tracking number: ${o.tracking}`, o.tracking_url && `Follow it: ${o.tracking_url}`].filter(Boolean).join('\n')]],
    cancelled: [`Your order ${o.ref} was cancelled`, ['Your order was cancelled and will not be printed.', paid ? 'We will send your payment back the way you paid.' : '']],
  };
  const [subject, parts] = body[kind];
  return { subject: `${o.test ? '[TEST] ' : ''}${subject}`, text: [...parts, link, ...(o.test ? ['This was a test order. Nothing was sold or charged.'] : [])].filter(Boolean).join('\n\n') };
}

type Waiting = About & { order_id: string; kind: MailKind; email: string };
async function sendOnce(): Promise<boolean> {
  // Taking a row for two minutes stops a second server from sending it as well.
  const l = await sql<Waiting>(
    `update mark.mails m set tries = m.tries + 1, at = now() from mark.orders o
     where o.id = m.order_id and (m.order_id, m.kind) in (
       select order_id, kind from mark.mails where state = 'waiting' and tries < 10 and (at is null or at < now() - interval '2 minutes')
       order by created_at limit 20 for update skip locked)
     returning m.order_id, m.kind, o.email, o.ref, o.test, o.total, o.payment, o.lines, o.courier, o.tracking, o.tracking_url, o.token`,
  );
  for (const w of l) {
    const how = customerMail();
    const { subject, text } = letter(w.kind, w);
    if (how === 'test') console.info(`Test email to the customer, not sent: "${subject}". Read it in the admin panel, under Orders.`);
    else {
      // A test order can never write to anyone, wherever its row ended up.
      if (w.test) continue;
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `${w.order_id}-${w.kind}` },
        body: JSON.stringify({ from: process.env.ALERT_EMAIL_FROM, to: [w.email], subject, text }),
        signal: AbortSignal.timeout(10_000),
      }).catch(() => null);
      if (!r?.ok) {
        console.error(`email to a customer not sent (${w.ref}, ${w.kind}): ${r ? `the email service answered ${r.status}` : 'no connection'}`);
        continue;
      }
    }
    await sql('update mark.mails set state = $3 where order_id = $1 and kind = $2', [w.order_id, w.kind, how === 'test' ? 'test' : 'sent']);
  }
  return l.length > 0;
}

const held = globalThis as typeof globalThis & { markMails?: Promise<void> };
/** Safe to call after every change: one run at a time. */
export function sendMails(): Promise<void> {
  if (customerMail() === 'off') return Promise.resolve();
  held.markMails ??= (async () => {
    try {
      while (await sendOnce());
    } catch (e) {
      console.error('customer emails stopped:', e instanceof Error ? e.message : 'unknown error');
    } finally {
      held.markMails = undefined;
    }
  })();
  return held.markMails;
}

export async function mailsOf(ids: string[]): Promise<{ order_id: string; kind: MailKind; state: 'waiting' | 'sent' | 'test' }[]> {
  return ids.length ? sql('select order_id, kind, state from mark.mails where order_id = any($1::uuid[]) order by created_at', [ids]) : [];
}
