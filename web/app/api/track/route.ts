// Finds a customer's order page from its reference and the phone number on the order.
import { find } from '@/lib/orders/store';
import { caller, hit } from '@/lib/server/limits';
import { hasDatabase } from '@/lib/server/mode';
import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    if (!hasDatabase()) return problem(503, 'Order tracking is not switched on yet.');
    const { ref, phone } = await body(req, 2048);
    if (typeof ref !== 'string' || typeof phone !== 'string' || ref.length > 40 || phone.length > 40) return problem(400, 'That request could not be read.');
    if ((await hit('track', caller(req), 15 * 60_000)) > 10) return problem(429, 'That is a lot of tries in a short time. Try again in 15 minutes.');
    // References are short, so one reference gets few guesses however many addresses ask.
    if ((await hit('track-ref', ref.trim().toUpperCase(), 3_600_000)) > 20) return problem(429, 'Too many tries for this order. Try again in an hour.');
    const token = await find(ref, phone);
    return token ? json({ to: `/order/${token}` }) : problem(404, 'We found no order with that reference and phone number. Check both and try again.');
  });
}
