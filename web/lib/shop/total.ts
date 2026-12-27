// What an order costs: products, coupon, gift wrap and delivery. The cart shows it
// with this file and the server charges with it, so the two can never disagree.
import type { Coupon, Settings } from './types';

export type Offer = Pick<Coupon, 'code' | 'kind' | 'value' | 'min'>;
/** The rules a browser needs. Coupon codes are never sent to it. */
export type Rules = Pick<Settings, 'delivery' | 'gift'>;
export type Sums = { items: number; discount: number; wrap: number; delivery: number; total: number };

export function sums(items: number, { delivery: d, gift }: Rules, { offer, wrap = false }: { offer?: Offer; wrap?: boolean } = {}): Sums {
  const off = !offer || items < offer.min ? 0 : offer.kind === 'percent' ? Math.floor((items * offer.value) / 100) : offer.value;
  // One rupee always stays: payment pages cannot take zero.
  const discount = Math.max(0, Math.min(off, items - 1));
  const w = wrap && gift.on ? gift.price : 0;
  const free = !items || (d.freeFrom > 0 && items - discount >= d.freeFrom);
  const delivery = free ? 0 : d.fee;
  return { items, discount, wrap: w, delivery, total: items - discount + w + delivery };
}

/** Today in India, as yyyy-mm-dd: coupons end at midnight there, wherever the server is. */
export const today = (now = new Date()): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);

/** The coupon a customer typed, if it can be used today. */
export function findOffer(coupons: Coupon[], typed: string, day = today()): Offer | null {
  const code = typed.trim().toUpperCase();
  const c = coupons.find((x) => x.on && x.code === code && (!x.until || x.until >= day));
  return c ? { code: c.code, kind: c.kind, value: c.value, min: c.min } : null;
}

const span = ([a, b]: [number, number]): string => (a === b ? `${a}` : `${a} to ${b}`);
export const making = (d: Settings['delivery']): string => `${span(d.make)} working days`;
export const travelling = (d: Settings['delivery']): string => `${span(d.ship)} days`;
