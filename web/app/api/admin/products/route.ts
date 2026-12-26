// Add a product, or change several at once (show, hide, feature, price, order, delete).
import { slug } from '@/lib/shop/schema';
import { admin, body, json } from '@/lib/shop/server/api';
import { Invalid } from '@/lib/shop/server/errors';
import { update } from '@/lib/shop/server/store';
import type { Product } from '@/lib/shop/types';

export const POST = admin(async (req) => {
  const { product } = await body(req);
  if (typeof product !== 'object' || product === null) throw new Invalid('Product', 'Product is missing.');
  let id = '';
  await update((c) => {
    const p = product as Product;
    id = slug(typeof p.name === 'string' ? p.name : '', (s) => c.items.some((x) => x.id === s));
    const now = new Date().toISOString();
    c.items.unshift({ ...p, id, addedAt: now, updatedAt: now });
  });
  return json({ id }, 201);
});

const FLAGS: Record<string, Partial<Product>> = { show: { live: true }, hide: { live: false }, feature: { featured: true }, unfeature: { featured: false } };

export const PATCH = admin(async (req) => {
  const { ids, action, value } = await body(req);
  if (!Array.isArray(ids) || !ids.length || !ids.every((x): x is string => typeof x === 'string')) throw new Invalid('Products', 'Pick at least one product.');
  const picked = new Set(ids);
  const number = (lo: number, hi: number, message: string): number => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < lo || value > hi) throw new Invalid('Value', message);
    return value;
  };
  await update((c) => {
    const now = new Date().toISOString();
    const hit = c.items.filter((p) => picked.has(p.id));
    if (!hit.length) throw new Invalid('Products', 'Those products are not in the catalog any more. Reload the page.');
    const each = (f: (p: Product) => void): void =>
      hit.forEach((p) => {
        f(p);
        p.updatedAt = now;
      });
    const flag = typeof action === 'string' && Object.hasOwn(FLAGS, action) ? FLAGS[action] : null;
    if (flag) each((p) => Object.assign(p, flag));
    else if (action === 'price') {
      const n = number(1, 1_000_000, 'Type a price in rupees.');
      each((p) => (p.price = Math.round(n)));
    } else if (action === 'percent') {
      const n = number(-90, 500, 'Type a change between -90% and 500%.');
      each((p) => (p.price = Math.max(1, Math.round(p.price * (1 + n / 100)))));
    } else if (action === 'delete') c.items = c.items.filter((p) => !picked.has(p.id));
    else if (action === 'move') {
      // value is the position, in the list without them, where they go.
      const rest = c.items.filter((p) => !picked.has(p.id));
      rest.splice(Math.round(number(0, c.items.length, 'Pick a position.')), 0, ...hit);
      c.items = rest;
    } else throw new Invalid('Action', 'That change is not known.');
  });
  return json({ ok: true });
});
