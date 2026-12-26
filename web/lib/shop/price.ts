// Every pricing rule of the shop. The cart, the product page, the cards and the
// admin preview all use this file.
import type { Choice, Product } from './types';

type Priced = Pick<Product, 'price' | 'sizes' | 'fields' | 'extra'>;

export const inr = (n: number): string => '₹' + Math.round(n).toLocaleString('en-IN');

/** The size a product opens on: the one at its listed price. */
export const baseSize = (p: Pick<Product, 'sizes'>): number => Math.max(0, p.sizes?.findIndex((s) => s.k === 1) ?? 0);

export const fresh = (p: Pick<Product, 'sizes' | 'fields'>): Choice => ({
  way: 0,
  size: baseSize(p),
  qty: 1,
  text: (p.fields ?? []).map((f) => f.sample),
});

/** Price of one. Sizes round to a price that ends in 9; letters past the included ones cost extra. */
export function priceOf(p: Priced, c: Pick<Choice, 'size' | 'text'>): number {
  let n = p.price;
  const k = p.sizes?.[c.size]?.k ?? 1;
  if (k !== 1) n = Math.max(1, Math.round((n * k) / 10) * 10 - 1);
  if (p.extra && p.fields) {
    const letters = Math.max(...p.fields.map((f, i) => (c.text[i] || f.sample).replace(/\s/g, '').length));
    n += Math.max(0, letters - p.extra.free) * p.extra.each;
  }
  return n;
}

/** The lowest price a customer can pay, for "From ₹…". */
export function lowest(p: Priced): number {
  const text = (p.fields ?? []).map((f) => f.sample);
  const sizes = p.sizes?.length ? p.sizes.map((_, i) => i) : [0];
  return Math.min(...sizes.map((size) => priceOf(p, { size, text })));
}
export const isFrom = (p: Priced): boolean => Boolean(p.sizes || p.extra);
