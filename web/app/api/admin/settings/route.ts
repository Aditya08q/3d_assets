// Shop details: the business, delivery, gift wrap and coupons.
import { business, coupons, delivery, gift } from '@/lib/shop/schema';
import { admin, body, json } from '@/lib/shop/server/api';
import { update } from '@/lib/shop/server/store';

export const PUT = admin(async (req) => {
  const o = await body(req);
  const next = { business: business(o.business), delivery: delivery(o.delivery), gift: gift(o.gift), coupons: coupons(o.coupons) };
  await update((c) => {
    c.settings = { ...c.settings, ...next };
  });
  return json({ ok: true });
});
