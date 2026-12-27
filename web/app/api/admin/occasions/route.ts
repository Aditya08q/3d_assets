// The gift pages: add, rename, reorder, hide, remove and choose their products.
import { slug } from '@/lib/shop/schema';
import { admin, body, json } from '@/lib/shop/server/api';
import { Invalid } from '@/lib/shop/server/errors';
import { update } from '@/lib/shop/server/store';
import type { Occasion } from '@/lib/shop/types';

export const PUT = admin(async (req) => {
  const { occasions } = await body(req);
  if (!Array.isArray(occasions)) throw new Invalid('Gift pages', 'Gift pages are missing.');
  await update((c) => {
    const next: Occasion[] = [];
    for (const x of occasions as Partial<Occasion>[]) {
      const known = c.occasions.find((k) => k.id === x?.id);
      const name = typeof x?.name === 'string' ? x.name : '';
      next.push({ ...x, id: known?.id ?? slug(name, (s) => [...c.occasions, ...next].some((k) => k.id === s)) } as Occasion);
    }
    c.occasions = next;
  });
  return json({ ok: true });
});
