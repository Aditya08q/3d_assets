// "Pay now" on a customer's order page.
import { siteOf } from '@/lib/orders/mails';
import { startPayment } from '@/lib/orders/pay';
import { isUuid } from '@/lib/orders/schema';
import { caller, hit } from '@/lib/server/limits';
import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    const { token } = await body(req, 1024);
    if (!isUuid(token)) return problem(400, 'That request could not be read.');
    if ((await hit('pay', caller(req), 10 * 60_000)) > 20) return problem(429, 'That is a lot of tries in a short time. Try again in ten minutes.');
    let s;
    try {
      s = await startPayment(token, siteOf(req));
    } catch (e) {
      console.error('payment not started:', e instanceof Error ? e.message : 'unknown error');
      return problem(502, 'The payment page did not open. Nothing was charged. Try again in a minute.');
    }
    if (s === 'busy') return problem(409, 'The payment page is being made. Try again in a few seconds.');
    if (s === 'closed') return problem(409, 'This order cannot be paid online right now. Reload the page to see where it stands.');
    return json(s);
  });
}
