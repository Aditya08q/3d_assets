// A review from a customer's own order page. It waits for the owner to approve it.
import { isUuid } from '@/lib/orders/schema';
import { addReview } from '@/lib/orders/reviews';
import { caller, hit } from '@/lib/server/limits';
import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';
import { clean } from '@/lib/shop/schema';
import { Invalid } from '@/lib/shop/server/errors';

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    const o = await body(req, 8192);
    if (!isUuid(o.token) || typeof o.product !== 'string' || o.product.length > 60) return problem(400, 'That request could not be read.');
    const stars = o.stars;
    if (typeof stars !== 'number' || !Number.isInteger(stars) || stars < 1 || stars > 5) throw new Invalid('Stars', 'Pick one to five stars.');
    const name = typeof o.name === 'string' ? clean(o.name.replace(/\s+/g, ' ')) : '';
    const text = typeof o.body === 'string' ? clean(o.body.replace(/\r\n?/g, '\n')) : '';
    if (!name || name.length > 40) throw new Invalid('Name', 'Type the name to show, up to 40 characters.');
    if (text.length > 1000) throw new Invalid('Review', 'Keep your review under 1,000 characters.');
    if ((await hit('review', caller(req), 10 * 60_000)) > 20) return problem(429, 'Try again in ten minutes.');
    return (await addReview(o.token, { product: o.product, stars, name, body: text })) ? json({ ok: true }, 201) : problem(409, 'You can review each product once, after it is delivered.');
  });
}
