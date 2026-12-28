// Categories (add, rename, order, remove) and the shop's notice line.
import { slug } from '@/lib/shop/schema';
import { admin, body, json } from '@/lib/shop/server/api';
import { Invalid } from '@/lib/shop/server/errors';
import { update } from '@/lib/shop/server/store';
import type { Category, Settings } from '@/lib/shop/types';

export const PUT = admin(async (req) => {
  const { cats, settings } = await body(req);
  if (!Array.isArray(cats)) throw new Invalid('Categories', 'Categories are missing.');
  await update((c) => {
    const next: Category[] = [];
    for (const x of cats as Partial<Category>[]) {
      const name = typeof x?.name === 'string' ? x.name : '';
      const known = c.cats.find((k) => k.id === x?.id);
      next.push({ id: known?.id ?? slug(name, (s) => [...c.cats, ...next].some((k) => k.id === s)), name, cover: typeof x?.cover === 'string' ? x.cover : '' });
    }
    const lost = c.cats.find((k) => !next.some((n) => n.id === k.id) && c.items.some((p) => p.cat === k.id));
    if (lost) throw new Invalid('Categories', `${lost.name} still has products. Move or delete them first.`);
    c.cats = next;
    const s = (settings ?? {}) as Partial<Settings>;
    c.settings = { ...c.settings, notice: s.notice ?? '', samplePrices: s.samplePrices === true };
  });
  return json({ ok: true });
});
