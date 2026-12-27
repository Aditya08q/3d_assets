// Searching, sorting and paging the catalog. The browser is only ever sent the
// page it asks for, so the shop stays fast with thousands of products.
import { lowest } from './price.ts';
import type { Catalog, Product } from './types';

export const PAGE = 24;
export const SORTS = [
  ['top', 'Featured'],
  ['new', 'Newest'],
  ['low', 'Price, low to high'],
  ['high', 'Price, high to low'],
] as const;
export type Sort = (typeof SORTS)[number][0];
export type Query = { cat: string; q: string; sort: Sort; page: number };

/** The part of a product a card needs. */
export type Card = Pick<
  Product,
  'id' | 'cat' | 'name' | 'line' | 'price' | 'bg' | 'photo' | 'photo2' | 'wide' | 'ways' | 'sizes' | 'fields' | 'extra' | 'poses' | 'askPhoto' | 'tag'
> & { by?: string };
export type Page = { items: Card[]; total: number; page: number; pages: number };

/** Category id for designs made by other people. */
export const FOUND = 'found';

export function toCard(p: Product): Card {
  const { id, cat, name, line, price, bg, photo, photo2, wide, ways, sizes, fields, extra, poses, askPhoto, tag, credit } = p;
  return { id, cat, name, line, price, bg, photo, photo2, wide, ways, sizes, fields, extra, poses, askPhoto, tag, by: credit?.by };
}

export function readQuery(get: (k: string) => string | null | undefined): Query {
  const sort = get('sort') ?? '';
  const page = Number.parseInt(get('page') ?? '1', 10);
  return {
    cat: (get('cat') ?? '').slice(0, 60),
    q: (get('q') ?? '').trim().slice(0, 80),
    sort: SORTS.find(([k]) => k === sort)?.[0] ?? 'top',
    page: Number.isInteger(page) && page > 0 ? Math.min(page, 10_000) : 1,
  };
}

export function search(c: Catalog, { cat, q, sort, page }: Query): Page {
  const names = new Map(c.cats.map((x) => [x.id, x.name]));
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let l = c.items.filter((p) => {
    if (!p.live) return false;
    if (cat === FOUND ? !p.credit : cat && p.cat !== cat) return false;
    if (!words.length) return true;
    const hay = `${p.name} ${p.line} ${p.about} ${names.get(p.cat) ?? ''} ${p.credit?.by ?? ''}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  if (sort === 'low') l = [...l].sort((a, b) => lowest(a) - lowest(b));
  else if (sort === 'high') l = [...l].sort((a, b) => lowest(b) - lowest(a));
  else if (sort === 'new') l = [...l].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  return { items: l.slice((page - 1) * PAGE, page * PAGE).map(toCard), total: l.length, page, pages: Math.max(1, Math.ceil(l.length / PAGE)) };
}

export type CategoryCard = { id: string; name: string; photo: string; from: number; count: number };
/** Categories that have something to sell, with a cover photo and the lowest price. */
export function categories(c: Catalog): CategoryCard[] {
  return c.cats.flatMap(({ id, name, cover }) => {
    const l = c.items.filter((p) => p.live && p.cat === id);
    if (!l.length) return [];
    return [{ id, name, photo: (l.find((p) => p.id === cover) ?? l[0]).photo, from: Math.min(...l.map(lowest)), count: l.length }];
  });
}
export const featured = (c: Catalog, n: number): Card[] =>
  c.items
    .filter((p) => p.live && p.featured)
    .slice(0, n)
    .map(toCard);
