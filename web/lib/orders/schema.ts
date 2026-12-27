// Checks everything a visitor can send: an enquiry from the contact form, or an
// order from the shop's cart. Prices never come from the browser: they are worked
// out here from the catalog.
import { describe, FONTS } from '../shop/line.ts';
import { priceOf } from '../shop/price.ts';
import { clean, Invalid } from '../shop/schema.ts';
import type { Catalog, CartLine, Product } from '../shop/types';

export const STATUSES = [
  ['new', 'New'],
  ['doing', 'In progress'],
  ['done', 'Done'],
  ['cancelled', 'Cancelled'],
] as const;
export type Status = (typeof STATUSES)[number][0];
export type Payment = 'none' | 'test_waiting' | 'test_paid' | 'test_failed';
export const SERVICES = ['AI Agents', 'Drone Shows', 'Billboards', '3D Printing', 'More than one'] as const;
export const TIMELINES = ['This month', 'In 1 to 3 months', 'Later this year', 'Just exploring'] as const;
export const MAX_LINES = 50;
export const MAX_QTY = 99;

export type OrderLine = { id: string; name: string; what: string; qty: number; each: number };
type Person = { name: string; email: string; phone: string };
export type Enquiry = Person & { kind: 'enquiry'; service: string; timeline: string; message: string };
export type Order = Person & { kind: 'order'; address: string; message: string; lines: OrderLine[]; total: number };

/** The prices the customer saw are not the prices any more. */
export class PriceChanged extends Error {}

type Obj = Record<string, unknown>;
function text(v: unknown, field: string, max: number, need = true): string {
  const s = typeof v === 'string' ? clean(v.replace(/\r\n?/g, '\n')) : '';
  if (need && !s) throw new Invalid(field, `${field} is needed.`);
  if (s.length > max) throw new Invalid(field, `${field} is too long. Keep it under ${max} characters.`);
  return s;
}
const oneLine = (v: unknown, field: string, max: number, need = true): string => text(typeof v === 'string' ? v.replace(/\s+/g, ' ') : v, field, max, need);
function email(v: unknown, need: boolean): string {
  const s = oneLine(v, 'Email', 254, need);
  if (s && !/^[^\s@<>"',;]{1,64}@[^\s@<>"',;]+\.[^\s@<>"',;.]{2,}$/.test(s)) throw new Invalid('Email', 'That email address does not look right.');
  return s;
}
function phone(v: unknown): string {
  const s = oneLine(v, 'Phone', 24);
  const digits = s.replace(/\D/g, '');
  if (!/^[+\d][\d\s()-]*$/.test(s) || digits.length < 10 || digits.length > 15) throw new Invalid('Phone', 'Type a phone number with at least 10 digits.');
  return s;
}
const pick = (v: unknown, from: readonly string[], field: string): string => {
  if (typeof v !== 'string' || !from.includes(v)) throw new Invalid(field, `Pick a ${field.toLowerCase()} from the list.`);
  return v;
};

export function enquiry(o: Obj): Enquiry {
  return {
    kind: 'enquiry',
    name: oneLine(o.name, 'Name', 80),
    email: email(o.email, true),
    phone: '',
    service: pick(o.service, SERVICES, 'Service'),
    timeline: pick(o.timeline, TIMELINES, 'Timeline'),
    message: text(o.message, 'Project details', 4000, false),
  };
}

const index = (v: unknown, length: number): number => {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v >= length) throw new Invalid('Cart', 'Something in your cart has changed. Remove it and add it again.');
  return v;
};
function line(v: unknown, products: Map<string, Product>): OrderLine {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Obj;
  const p = typeof o.id === 'string' ? products.get(o.id) : undefined;
  if (!p) throw new Invalid('Cart', 'Something in your cart is not for sale any more. Remove it and try again.');
  const typed = Array.isArray(o.text) ? o.text : [];
  const c: CartLine = {
    id: p.id,
    way: index(o.way, p.ways.length),
    size: index(o.size, p.sizes?.length ?? 1),
    qty: index(o.qty, MAX_QTY + 1),
    text: (p.fields ?? []).map((f, i) => oneLine(typed[i], f.label, f.max, i === 0)),
  };
  if (!c.qty) throw new Invalid('Cart', 'Your cart is empty.');
  if (p.poses) c.pose = index(o.pose ?? 0, p.poses.length);
  if (p.fonts) c.font = FONTS.find(([k]) => k === o.font)?.[0] ?? FONTS[0][0];
  if (p.askPhoto) c.photo = oneLine(o.photo, 'Photo', 80, false) || 'not chosen yet';
  return { id: p.id, name: p.name, what: describe(p, c), qty: c.qty, each: priceOf(p, c) };
}

export function order(o: Obj, catalog: Catalog): Order {
  const person = { name: oneLine(o.name, 'Name', 80), phone: phone(o.phone), email: email(o.email, false) };
  const address = text(o.address, 'Delivery address', 500);
  const message = text(o.message, 'Note', 1000, false);
  if (!Array.isArray(o.lines) || !o.lines.length) throw new Invalid('Cart', 'Your cart is empty.');
  if (o.lines.length > MAX_LINES) throw new Invalid('Cart', `Order ${MAX_LINES} different things at most, or write to us for more.`);
  const products = new Map(catalog.items.filter((p) => p.live).map((p) => [p.id, p]));
  const lines = o.lines.map((l) => line(l, products));
  const total = lines.reduce((n, l) => n + l.each * l.qty, 0);
  if (total !== o.total) throw new PriceChanged();
  return { kind: 'order', ...person, address, message, lines, total };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);
