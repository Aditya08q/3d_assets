// The shop catalog. One JSON document holds everything the shop shows, so
// products can be added, hidden or removed from the admin panel without a
// code change. lib/shop/schema.ts is the only way data gets into these types.

export type Way = { name: string; c: string[] };
/** k multiplies the price, len multiplies every length. */
export type Size = { name: string; k: number; len: number };
export type Field = { label: string; sample: string; max: number };
export type Credit = {
  title: string;
  by: string;
  url: string;
  home?: string;
  licence: string;
  licenceUrl: string;
  note: string;
  base?: { name: string; url: string };
};
/** studio: drawn by lib/shop/engine/forge.mjs. mesh: a JSON mesh file on our own origin. */
export type ModelRef = { kind: 'studio'; id: string } | { kind: 'mesh'; src: string };

export type Product = {
  id: string;
  cat: string;
  name: string;
  line: string;
  price: number;
  /** Shown in the shop. Hidden products stay in the admin panel. */
  live: boolean;
  /** Shown in the 3D Printing section of the main site and the shop's first rail. */
  featured: boolean;
  bg: string;
  photo: string;
  photo2?: string;
  wide?: string;
  model?: ModelRef;
  ways: Way[];
  sizes?: Size[];
  /** What the customer types: a name, a date. The first is sent to the model as text, the second as text2. */
  fields?: Field[];
  /** Letters included in the price, and rupees for each one after that. */
  extra?: { free: number; each: number };
  poses?: string[];
  fonts?: boolean;
  askPhoto?: boolean;
  lamp?: boolean;
  glow?: boolean;
  wall?: boolean;
  flatlay?: boolean;
  silk?: number[];
  tag?: string;
  dims?: string;
  mat: string;
  about: string;
  care: string;
  /** Opening camera angle: degrees around, degrees up. */
  view: [number, number];
  credit?: Credit;
  addedAt: string;
  updatedAt: string;
};

export type Category = { id: string; name: string; cover: string };
/** What the law and the payment company want customers to see. Empty until the owner fills it in. */
export type Business = {
  name: string;
  address: string;
  email: string;
  phone: string;
  /** Digits only, with the country code: 91XXXXXXXXXX. Empty hides every WhatsApp button. */
  whatsapp: string;
  /** The person customers can complain to (Consumer Protection (E-Commerce) Rules, 2020). */
  officer: string;
};
/** Rupees and working days. Orders of freeFrom or more travel free; 0 means never. */
export type Delivery = { fee: number; freeFrom: number; make: [number, number]; ship: [number, number] };
export type Gift = { on: boolean; price: number };
export type Coupon = { code: string; kind: 'percent' | 'amount'; value: number; min: number; until: string; on: boolean };
export type Settings = { notice: string; samplePrices: boolean; business: Business; delivery: Delivery; gift: Gift; coupons: Coupon[] };
/** A gift page such as /gifts/diwali. */
export type Occasion = { id: string; name: string; line: string; live: boolean; items: string[] };
export type Catalog = {
  version: 1;
  /** Goes up by one on every save. */
  rev: number;
  updatedAt: string;
  settings: Settings;
  cats: Category[];
  occasions: Occasion[];
  /** In display order: the first product is shown first. */
  items: Product[];
};

/** What a customer chose. */
export type Choice = { way: number; size: number; qty: number; text: string[]; font?: string; pose?: number; photo?: string; /** The uploaded photo, once it is sent. */ file?: string };
export type CartLine = Choice & { id: string };
