// Validation for everything that enters the catalog: the seed file, the saved
// file and every admin request. Unknown keys are dropped, text is trimmed and
// capped, links must be https and pictures and models must be on our own origin.
import { LICENCES } from './licences.ts';
import type { Business, Catalog, Category, Coupon, Credit, Delivery, Field, Gift, ModelRef, Occasion, Product, Settings, Size, Way } from './types';

export class Invalid extends Error {
  field: string;
  constructor(field: string, message: string) {
    super(message);
    this.field = field;
  }
}

export const LIMITS = { products: 5000, cats: 40, ways: 12, colours: 6, sizes: 6, fields: 2, poses: 6, price: 1_000_000, coupons: 50, occasions: 24, picks: 60 } as const;

const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
const HEX = /^#[0-9a-f]{6}$/;
const IMAGE = /^\/(?:shop-assets\/img\/[a-z0-9-]{1,60}|media\/[0-9a-f]{32})\.(?:webp|jpg|png)$/;
const MESH = /^\/(?:shop-assets\/models\/[a-z0-9-]{1,60}|media\/[0-9a-f]{32})\.json$/;
/** Gift pages a shop starts with. A product that is gone or hidden is skipped. */
const OCCASIONS: Occasion[] = [
  { id: 'diwali', name: 'Diwali', line: 'Tealights, lamps and festive pieces for the home and the puja shelf.', live: true, items: ['lotus', 'om', 'shubh', 'jali', 'moon', 'ruffle', 'slantshade', 'coasters'] },
  { id: 'raksha-bandhan', name: 'Raksha Bandhan', line: 'Small gifts with a name on them, for brothers and sisters.', live: true, items: ['keychain', 'bracelet', 'puzzle', 'flip', 'photo', 'robot', 'xo', 'warrior'] },
  { id: 'birthday', name: 'Birthdays', line: 'Cake toppers, name gifts and toys for every age.', live: true, items: ['topper', 'puzzle', 'keychain', 'rex', 'octopus', 'astronaut', 'photo', 'chess'] },
  { id: 'wedding', name: 'Weddings', line: 'Two names, one gift: for the couple, the cake and the new home.', live: true, items: ['flip', 'topper', 'house', 'photo', 'heart', 'moon', 'bubble'] },
  { id: 'housewarming', name: 'Housewarming', line: 'Name plates, key holders, lamps and planters for a new home.', live: true, items: ['house', 'keys', 'shubh', 'ribbed', 'coasters', 'jali', 'spiralshade', 'tissue'] },
  { id: 'office', name: 'Office gifts', line: 'Desk gear people keep using. Ask us about names and larger numbers.', live: true, items: ['organizer', 'headphone', 'phone', 'honeycomb', 'carousel', 'cable', 'hexcup', 'chargestand'] },
];
/** Ids the shop uses for its own addresses. */
const RESERVED = new Set(['new', 'found']);

type Obj = Record<string, unknown>;
const obj = (v: unknown, field: string): Obj => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Invalid(field, `${field} is missing.`);
  return v as Obj;
};
const list = (v: unknown, field: string, max: number): unknown[] => {
  if (!Array.isArray(v)) throw new Invalid(field, `${field} must be a list.`);
  if (v.length > max) throw new Invalid(field, `${field}: ${max} at most.`);
  return v;
};
/** Control characters and bidirectional overrides have no place in a product name. */
export const clean = (s: string): string => s.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();

function text(v: unknown, field: string, max: number, need = true): string {
  const s = typeof v === 'string' ? clean(v) : '';
  if (need && !s) throw new Invalid(field, `${field} is needed.`);
  if (s.length > max) throw new Invalid(field, `${field} is too long. Keep it under ${max} characters.`);
  return s;
}
function num(v: unknown, field: string, lo: number, hi: number, whole = true): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi)
    throw new Invalid(field, `${field} must be between ${lo} and ${hi.toLocaleString('en-IN')}.`);
  return whole ? Math.round(v) : Math.round(v * 1000) / 1000;
}
function id(v: unknown, field: string): string {
  if (typeof v !== 'string' || !ID.test(v) || RESERVED.has(v)) throw new Invalid(field, `${field} can only use small letters, numbers and dashes.`);
  return v;
}
function hex(v: unknown, field: string): string {
  const s = typeof v === 'string' ? v.toLowerCase() : '';
  if (!HEX.test(s)) throw new Invalid(field, `${field} must be a colour like #ff4d2e.`);
  return s;
}
const when = (v: unknown): string => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : new Date(0).toISOString());
function image(v: unknown, field: string): string {
  if (typeof v !== 'string' || !IMAGE.test(v)) throw new Invalid(field, `${field} is needed. Upload a picture.`);
  return v;
}
function link(v: unknown, field: string): string {
  const s = text(v, field, 400);
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new Invalid(field, `${field} must be a full link that starts with https://`);
  }
  if (u.protocol !== 'https:' || u.username || u.password) throw new Invalid(field, `${field} must be a full link that starts with https://`);
  return u.href;
}
function model(v: unknown): ModelRef {
  const o = obj(v, '3D model');
  if (o.kind === 'studio') return { kind: 'studio', id: id(o.id, '3D model') };
  if (o.kind === 'mesh' && typeof o.src === 'string' && MESH.test(o.src)) return { kind: 'mesh', src: o.src };
  throw new Invalid('3D model', 'That 3D model file is not one of ours. Upload it again.');
}
function way(v: unknown): Way {
  const o = obj(v, 'Colours');
  const c = list(o.c, 'Colours', LIMITS.colours).map((x) => hex(x, 'Colours'));
  if (!c.length) throw new Invalid('Colours', 'Every colour choice needs at least one colour.');
  return { name: text(o.name, 'Colour name', 40), c };
}
function credit(v: unknown): Credit {
  const o = obj(v, 'Designer credit');
  const licence = text(o.licence, 'Licence', 60);
  if (!LICENCES.some(([n]) => n === licence))
    throw new Invalid('Licence', 'Pick a licence from the list. Others, such as NonCommercial ones, do not let you sell prints.');
  const c: Credit = {
    title: text(o.title, 'Design name', 120),
    by: text(o.by, 'Designer', 80),
    url: link(o.url, 'Link to the design'),
    licence,
    licenceUrl: link(o.licenceUrl, 'Link to the licence'),
    note: text(o.note, 'Credit note', 300, false),
  };
  if (o.home) c.home = link(o.home, "Designer's page");
  if (o.base) {
    const b = obj(o.base, 'Based on');
    c.base = { name: text(b.name, 'Based on', 120), url: link(b.url, 'Based on') };
  }
  return c;
}

export function product(v: unknown): Product {
  const o = obj(v, 'Product');
  const p: Product = {
    id: id(o.id, 'Product id'),
    cat: id(o.cat, 'Category'),
    name: text(o.name, 'Name', 70),
    line: text(o.line, 'Short line', 120),
    price: num(o.price, 'Price', 1, LIMITS.price),
    live: o.live === true,
    featured: o.featured === true,
    bg: hex(o.bg, 'Backdrop colour'),
    photo: image(o.photo, 'Photo'),
    ways: list(o.ways, 'Colours', LIMITS.ways).map(way),
    mat: text(o.mat, 'Material', 120),
    about: text(o.about, 'Description', 1200),
    care: text(o.care, 'Good to know', 600, false),
    view: [0, 10],
    addedAt: when(o.addedAt),
    updatedAt: when(o.updatedAt),
  };
  if (!p.ways.length) throw new Invalid('Colours', 'Add at least one colour.');
  if (Array.isArray(o.view)) p.view = [num(o.view[0], 'View', -180, 180), num(o.view[1], 'View', -85, 85)];
  if (o.photo2) p.photo2 = image(o.photo2, 'Second photo');
  if (o.wide) p.wide = image(o.wide, 'Wide photo');
  if (o.model) p.model = model(o.model);
  if (Array.isArray(o.sizes) && o.sizes.length)
    p.sizes = list(o.sizes, 'Sizes', LIMITS.sizes).map((x): Size => {
      const s = obj(x, 'Sizes');
      return { name: text(s.name, 'Size name', 30), k: num(s.k, 'Size price', 0.1, 20, false), len: num(s.len, 'Size scale', 0.1, 10, false) };
    });
  if (Array.isArray(o.fields) && o.fields.length)
    p.fields = list(o.fields, 'Personalisation', LIMITS.fields).map((x): Field => {
      const f = obj(x, 'Personalisation');
      return { label: text(f.label, 'Question', 40), sample: text(f.sample, 'Example answer', 40), max: num(f.max, 'Longest answer', 1, 40) };
    });
  if (o.extra) {
    const e = obj(o.extra, 'Extra letters');
    p.extra = { free: num(e.free, 'Letters included', 0, 40), each: num(e.each, 'Price per extra letter', 0, 10_000) };
  }
  if (Array.isArray(o.poses) && o.poses.length) p.poses = list(o.poses, 'Poses', LIMITS.poses).map((x) => text(x, 'Pose', 30));
  if (Array.isArray(o.silk) && o.silk.length) p.silk = list(o.silk, 'Silk colours', LIMITS.colours).map((x) => num(x, 'Silk colours', 0, LIMITS.colours));
  for (const k of ['fonts', 'askPhoto', 'lamp', 'glow', 'wall', 'flatlay'] as const) if (o[k] === true) p[k] = true;
  if (o.tag) p.tag = text(o.tag, 'Label', 20);
  if (o.dims) p.dims = text(o.dims, 'Dimensions', 160);
  if (o.credit) p.credit = credit(o.credit);
  return p;
}

export function category(v: unknown): Category {
  const o = obj(v, 'Category');
  return { id: id(o.id, 'Category id'), name: text(o.name, 'Category name', 40), cover: typeof o.cover === 'string' && ID.test(o.cover) ? o.cover : '' };
}

export function settings(v: unknown): Settings {
  const o = obj(v, 'Settings');
  return {
    notice: text(o.notice, 'Notice', 160, false),
    samplePrices: o.samplePrices === true,
    business: business(o.business ?? {}),
    delivery: o.delivery === undefined ? { fee: 79, freeFrom: 999, make: [2, 5], ship: [3, 7] } : delivery(o.delivery),
    gift: o.gift === undefined ? { on: true, price: 99 } : gift(o.gift),
    coupons: coupons(o.coupons ?? []),
  };
}
export function business(v: unknown): Business {
  const o = obj(v, 'Business details');
  const email = text(o.email, 'Shop email', 254, false);
  if (email && !/^[^\s@<>"',;]{1,64}@[^\s@<>"',;]+\.[^\s@<>"',;.]{2,}$/.test(email)) throw new Invalid('Shop email', 'That email address does not look right.');
  const phone = text(o.phone, 'Shop phone', 24, false);
  if (phone && !/^[+\d][\d\s()-]{8,}$/.test(phone)) throw new Invalid('Shop phone', 'Type the phone number with its country code, such as +91 and ten digits.');
  let whatsapp = text(o.whatsapp, 'WhatsApp number', 24, false).replace(/\D/g, '');
  if (whatsapp.length === 10) whatsapp = `91${whatsapp}`;
  if (whatsapp && (whatsapp.length < 11 || whatsapp.length > 15)) throw new Invalid('WhatsApp number', 'Type the WhatsApp number with its country code, such as +91 and ten digits.');
  return { name: text(o.name, 'Business name', 120, false), address: text(o.address, 'Business address', 400, false), email, phone, whatsapp, officer: text(o.officer, 'Complaints contact', 120, false) };
}
export function delivery(v: unknown): Delivery {
  const o = obj(v, 'Delivery');
  const days = (x: unknown, field: string): [number, number] => {
    const [a, b] = list(x, field, 2);
    const lo = num(a, field, 0, 120);
    return [lo, num(b, field, Math.max(1, lo), 120)];
  };
  return {
    fee: num(o.fee, 'Delivery charge', 0, 10_000),
    freeFrom: num(o.freeFrom, 'Free delivery from', 0, LIMITS.price),
    make: days(o.make, 'Days to print'),
    ship: days(o.ship, 'Days with the courier'),
  };
}
export function gift(v: unknown): Gift {
  const o = obj(v, 'Gift wrap');
  return { on: o.on === true, price: num(o.price, 'Gift wrap price', 0, 10_000) };
}
export function coupons(v: unknown): Coupon[] {
  const l = list(v, 'Coupons', LIMITS.coupons).map((x): Coupon => {
    const o = obj(x, 'Coupons');
    const code = text(o.code, 'Coupon code', 20).toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new Invalid('Coupon code', 'Coupon codes use 3 to 20 letters and numbers, with no spaces.');
    const kind = o.kind === 'amount' ? 'amount' : 'percent';
    const until = typeof o.until === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.until) && !Number.isNaN(Date.parse(o.until)) ? o.until : '';
    return { code, kind, value: num(o.value, `Discount for ${code}`, 1, kind === 'percent' ? 90 : 100_000), min: num(o.min ?? 0, `Smallest order for ${code}`, 0, LIMITS.price), until, on: o.on === true };
  });
  if (new Set(l.map((c) => c.code)).size !== l.length) throw new Invalid('Coupons', 'Two coupons have the same code.');
  return l;
}
export function occasion(v: unknown): Occasion {
  const o = obj(v, 'Gift page');
  return {
    id: id(o.id, 'Gift page address'),
    name: text(o.name, 'Gift page name', 40),
    line: text(o.line, 'Gift page text', 200, false),
    live: o.live === true,
    items: [...new Set(list(o.items, 'Gift page products', LIMITS.picks).map((x) => id(x, 'Gift page products')))],
  };
}

export function catalog(v: unknown): Catalog {
  const o = obj(v, 'Catalog');
  const cats = list(o.cats, 'Categories', LIMITS.cats).map(category);
  const items = list(o.items, 'Products', LIMITS.products).map(product);
  if (!cats.length) throw new Invalid('Categories', 'Keep at least one category.');
  if (new Set(cats.map((c) => c.id)).size !== cats.length) throw new Invalid('Categories', 'Two categories have the same id.');
  if (new Set(items.map((p) => p.id)).size !== items.length) throw new Invalid('Products', 'Two products have the same id.');
  const occasions = list(o.occasions ?? OCCASIONS, 'Gift pages', LIMITS.occasions).map(occasion);
  if (new Set(occasions.map((x) => x.id)).size !== occasions.length) throw new Invalid('Gift pages', 'Two gift pages have the same address.');
  const known = new Set(cats.map((c) => c.id));
  const lost = items.find((p) => !known.has(p.cat));
  if (lost) throw new Invalid('Category', `${lost.name} needs a category that exists.`);
  return {
    version: 1,
    rev: num(o.rev, 'Revision', 0, Number.MAX_SAFE_INTEGER),
    updatedAt: when(o.updatedAt),
    settings: settings(o.settings),
    cats,
    occasions,
    items,
  };
}

/** "Ganesha lamp" becomes ganesha-lamp, or ganesha-lamp-2 if that is taken. */
export function slug(name: string, taken: (id: string) => boolean): string {
  const base =
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 48)
      .replace(/^-|-$/g, '') || 'item';
  let s = base;
  for (let i = 2; RESERVED.has(s) || taken(s); i++) s = `${base}-${i}`;
  return s;
}

/** A mesh file: up to 8 parts, each with 16-bit positions in 0.01 mm and 16-bit indices, base64. */
export type MeshPart = { c: number | string; v: string; i: string; t?: string };
export type MeshFile = { parts: MeshPart[] };
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
export const MESH_PARTS = 24;

export function meshFile(v: unknown): MeshFile {
  const bad = (): never => {
    throw new Invalid('3D model', 'That 3D model could not be read. Upload the STL or OBJ again.');
  };
  const parts = list(obj(v, '3D model').parts, '3D model', MESH_PARTS).map((x): MeshPart => {
    const o = obj(x, '3D model');
    if (typeof o.v !== 'string' || typeof o.i !== 'string' || !B64.test(o.v) || !B64.test(o.i)) return bad();
    const pos = Buffer.from(o.v, 'base64');
    const idx = Buffer.from(o.i, 'base64');
    if (!pos.length || pos.length % 6 || !idx.length || idx.length % 6) return bad();
    const count = pos.length / 6;
    for (let k = 0; k < idx.length; k += 2) if (idx.readUInt16LE(k) >= count) return bad();
    return { c: num(o.c, '3D model', 0, LIMITS.colours), v: o.v, i: o.i };
  });
  return parts.length ? { parts } : bad();
}
