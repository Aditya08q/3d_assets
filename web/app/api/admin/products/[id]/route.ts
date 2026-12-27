import { admin, body, json } from '@/lib/shop/server/api';
import { Invalid, Newer } from '@/lib/shop/server/errors';
import { update } from '@/lib/shop/server/store';
import type { Product } from '@/lib/shop/types';

type Ctx = { params: Promise<{ id: string }> };

/** Save one product. `seen` is the updatedAt the editor opened, so an older tab cannot undo newer work. */
export const PUT = admin<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { product, seen } = await body(req);
  if (typeof product !== 'object' || product === null) throw new Invalid('Product', 'Product is missing.');
  let updatedAt = '';
  await update((c) => {
    const i = c.items.findIndex((p) => p.id === id);
    if (i < 0) throw new Invalid('Product', 'This product was deleted. Go back to the list.');
    if (c.items[i].updatedAt !== seen) throw new Newer();
    updatedAt = new Date().toISOString();
    c.items[i] = { ...(product as Product), id, addedAt: c.items[i].addedAt, updatedAt };
  });
  return json({ id, updatedAt });
});
