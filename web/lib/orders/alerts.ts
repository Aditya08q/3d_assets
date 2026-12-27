// Tells the owner about new orders and enquiries. The email says what arrived and
// how much it is worth, and never who it is from: personal details stay in the
// admin panel. An alert that fails stays "waiting" and is tried again with the
// next order, or when the owner opens the Orders page.
import { sql } from '@/lib/server/db';
import { testMode } from '@/lib/server/mode';
import { inr } from '@/lib/shop/price';
import { tidy } from './store';

/** Orders that arrive this soon after an alert share the next one. */
const GATHER_MS = 20_000;
type Waiting = { id: string; ref: string; kind: 'order' | 'enquiry'; test: boolean; service: string; total: number };

export type Mailer = 'on' | 'test' | 'off';
export const mailer = (): Mailer => (process.env.RESEND_API_KEY && process.env.ALERT_EMAIL_TO ? 'on' : testMode() ? 'test' : 'off');

function letter(l: Waiting[]): { subject: string; text: string } {
  const what = (o: Waiting): string => (o.kind === 'order' ? `Order ${o.ref}, ${inr(o.total)}` : `Enquiry ${o.ref}, ${o.service}`) + (o.test ? ' (TEST)' : '');
  const site = process.env.SITE_URL?.replace(/\/+$/, '');
  return {
    subject: `${l.every((o) => o.test) ? '[TEST] ' : ''}${l.length === 1 ? what(l[0]) : `${l.length} new orders and enquiries`}`,
    text: [...l.map(what), '', site ? `Open them: ${site}/admin/orders` : 'Open the admin panel to see them.'].join('\n'),
  };
}

async function post(l: Waiting[]): Promise<void> {
  const { subject, text } = letter(l);
  if (mailer() === 'test') {
    console.info(`\n--- Test email, not sent ---\n${subject}\n${text}\n----------------------------\n`);
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.ALERT_EMAIL_FROM || 'Mark website <onboarding@resend.dev>', to: [process.env.ALERT_EMAIL_TO], subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`the email service answered ${r.status}`);
}

/** Sends one alert for everything waiting. False when there was nothing. */
async function sendOnce(): Promise<boolean> {
  // Taking a row for two minutes stops a second server from sending it as well.
  const l = await sql<Waiting>(
    `update mark.orders set alert_tries = alert_tries + 1, alert_at = now()
     where id in (
       select id from mark.orders
       where alert = 'waiting' and alert_tries < 20 and (alert_at is null or alert_at < now() - interval '2 minutes')
       order by created_at limit 100 for update skip locked)
     returning id, ref, kind, test, service, total`,
  );
  if (!l.length) return false;
  await post(l);
  await sql('update mark.orders set alert = $2 where id = any($1::uuid[])', [l.map((o) => o.id), mailer() === 'test' ? 'test' : 'sent']);
  return true;
}

const held = globalThis as typeof globalThis & { markAlerts?: Promise<void> };
/** Safe to call after every order: one run at a time, and a busy hour makes few emails. */
export function sendAlerts(): Promise<void> {
  if (mailer() === 'off') return Promise.resolve();
  held.markAlerts ??= (async () => {
    try {
      while (await sendOnce()) await new Promise((r) => setTimeout(r, GATHER_MS).unref());
      await tidy();
    } catch (e) {
      console.error('order alert not sent:', e instanceof Error ? e.message : 'unknown error');
    } finally {
      held.markAlerts = undefined;
    }
  })();
  return held.markAlerts;
}
