// Orders from the shop's cart and enquiries from the contact form.
import { after } from 'next/server';
import { sendAlerts } from '@/lib/orders/alerts';
import { sendMails, siteOf } from '@/lib/orders/mails';
import { startPayment, till } from '@/lib/orders/pay';
import { enquiry, isUuid, order, type Payment, PriceChanged } from '@/lib/orders/schema';
import { makeRef, save } from '@/lib/orders/store';
import { caller, hit } from '@/lib/server/limits';
import { hasDatabase } from '@/lib/server/mode';
import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';
import { Invalid } from '@/lib/shop/server/errors';
import { read } from '@/lib/shop/server/store';

const PER_VISITOR = 10;
const WINDOW_MS = 10 * 60_000;
/** Nobody real sends this many in a day. It stops a flood from filling the database. */
const PER_DAY = 5000;

/** Where to pay. The order is saved already, so if the payment company is away the customer pays from their order page. */
async function payAt(req: Request, id: string, token: string, payment: Payment): Promise<string | undefined> {
  if (till() === 'dummy') return payment === 'test_waiting' || payment === 'test_failed' ? `/pay/${id}` : undefined;
  try {
    const s = await startPayment(token, siteOf(req));
    return typeof s === 'string' ? undefined : s.url;
  } catch (e) {
    console.error('payment not started:', e instanceof Error ? e.message : 'unknown error');
    return undefined;
  }
}

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    if (!hasDatabase()) return problem(503, 'This form is not switched on yet. Please use the contact details on this page.');
    const o = await body(req, 64 * 1024);
    // People never see this field. Programs that fill in every field do.
    if (o.website) return json({ ref: makeRef() }, 201);
    if (!isUuid(o.attempt)) throw new Invalid('Request', 'That request could not be read. Reload the page and try again.');
    let checked;
    try {
      checked = o.kind === 'order' ? order(o, await read()) : enquiry(o);
    } catch (e) {
      if (e instanceof PriceChanged) return problem(409, 'A price changed while you were shopping. Check the new total, then send it again.', 'Total');
      throw e;
    }
    if ((await hit('order', caller(req), WINDOW_MS)) > PER_VISITOR) return problem(429, 'That is a lot of messages in a short time. Try again in ten minutes.');
    if ((await hit('order-day', 'everyone', 24 * 3_600_000)) > PER_DAY) return problem(503, 'We cannot take more messages right now. Please try again tomorrow.');
    const { id, ref, payment, token } = await save(o.attempt, checked);
    after(sendAlerts);
    if (checked.kind === 'enquiry') return json({ ref }, 201);
    after(sendMails);
    return json({ ref, track: `/order/${token}`, pay: await payAt(req, id, token, payment) }, 201);
  });
}
