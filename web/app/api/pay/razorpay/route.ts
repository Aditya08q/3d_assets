// Razorpay tells us here when a payment link is paid. The message is only a hint:
// after its signature is checked, the server asks Razorpay for the link itself.
import { after } from 'next/server';
import { sendMails } from '@/lib/orders/mails';
import { settle, signed, till } from '@/lib/orders/pay';
import { answer, bytes, json, problem } from '@/lib/shop/server/api';

type Event = { payload?: { payment_link?: { entity?: { id?: unknown } } } };

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (till() !== 'razorpay') return problem(404, 'Not found.');
    const raw = await bytes(req, 64 * 1024);
    if (!signed(raw, req.headers.get('x-razorpay-signature'))) return problem(400, 'Bad signature.');
    let e: Event;
    try {
      e = JSON.parse(Buffer.from(raw).toString('utf8')) as Event;
    } catch {
      return problem(400, 'Not JSON.');
    }
    const id = e?.payload?.payment_link?.entity?.id;
    // An error here answers 500, and Razorpay sends the message again later.
    if (typeof id === 'string' && /^plink_\w{1,40}$/.test(id)) await settle(id);
    after(sendMails);
    return json({ ok: true });
  });
}
