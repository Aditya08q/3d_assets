// The dummy payment. It exists only in test mode and only touches test orders.
import { after } from 'next/server';
import { isUuid } from '@/lib/orders/schema';
import { sendMails } from '@/lib/orders/mails';
import { till } from '@/lib/orders/pay';
import { pretendToPay } from '@/lib/orders/store';
import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (till() !== 'dummy') return problem(404, 'Not found.');
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    const { id, ok } = await body(req, 1024);
    if (!isUuid(id) || typeof ok !== 'boolean') return problem(400, 'That request could not be read.');
    after(sendMails);
    return (await pretendToPay(id, ok)) ? json({ ok: true }) : problem(409, 'This test order is already finished.');
  });
}
