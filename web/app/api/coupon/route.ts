// Checks a coupon a customer typed. The list of codes never leaves the server.
import { caller, hit } from '@/lib/server/limits';
import { hasDatabase } from '@/lib/server/mode';
import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';
import { read } from '@/lib/shop/server/store';
import { findOffer } from '@/lib/shop/total';

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    if (!hasDatabase()) return problem(503, 'Coupons are not switched on yet.');
    const { code } = await body(req, 1024);
    if (typeof code !== 'string' || !code.trim() || code.length > 40) return problem(400, 'Type a coupon code.');
    if ((await hit('coupon', caller(req), 10 * 60_000)) > 20) return problem(429, 'That is a lot of codes in a short time. Try again in ten minutes.');
    const offer = findOffer((await read()).settings.coupons, code);
    return offer ? json({ offer }) : problem(404, 'That code does not work. It may be mistyped or over.');
  });
}
