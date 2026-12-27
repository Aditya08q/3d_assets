// Keeps finished public pages so that a crowd costs one render, not one each.
//
// Every response still gets its own CSP nonce. A page is cut at each place its
// nonce appears and the pieces in between are compressed once. Answering is then
// joining those pieces with a new nonce, which is far cheaper than rendering and
// compressing the page again.
import { randomUUID } from 'node:crypto';
import { constants, crc32, deflateRawSync } from 'node:zlib';

const GZIP_HEAD = Buffer.from([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255]);
const GZIP_END = Buffer.from([3, 0]);
const NONCE = /'nonce-([A-Za-z0-9+/=_-]{16,})'/;

export const newNonce = () => Buffer.from(randomUUID()).toString('base64');

/** A deflate "stored" block: bytes that are carried as they are. */
function stored(bytes) {
  const head = Buffer.alloc(5);
  head.writeUInt16LE(bytes.length, 1);
  head.writeUInt16LE(~bytes.length & 0xffff, 3);
  return Buffer.concat([head, bytes]);
}

/** Cuts a page at its nonce. Null when the page and its policy do not belong together. */
export function cut(html, csp) {
  const nonce = NONCE.exec(csp ?? '')?.[1];
  if (!nonce) return null;
  const parts = html.toString('utf8').split(nonce);
  if (parts.length < 2) return null;
  const plain = parts.map((s) => Buffer.from(s));
  // Each piece is a complete run of blocks that refers to nothing outside itself
  // and ends on a byte boundary, so pieces can be joined in one deflate stream.
  const packed = plain.map((b) => deflateRawSync(b, { level: 6, finishFlush: constants.Z_SYNC_FLUSH }));
  return { nonce, csp, plain, packed, size: plain.reduce((n, b) => n + b.length, 0) };
}

/** The page with a new nonce, as { csp, body }, gzipped or not. */
export function stamp(page, nonce, gzip) {
  const mark = Buffer.from(nonce);
  const csp = page.csp.replaceAll(page.nonce, nonce);
  const plain = page.plain.flatMap((b, i) => (i ? [mark, b] : [b]));
  if (!gzip) return { csp, body: Buffer.concat(plain) };
  let crc = 0;
  for (const b of plain) crc = crc32(b, crc);
  const tail = Buffer.alloc(8);
  tail.writeUInt32LE(crc >>> 0, 0);
  tail.writeUInt32LE((page.size + mark.length * (page.plain.length - 1)) >>> 0, 4);
  const block = stored(mark);
  return { csp, body: Buffer.concat([GZIP_HEAD, ...page.packed.flatMap((b, i) => (i ? [block, b] : [b])), GZIP_END, tail]) };
}

const PAGES = new Set(['/', '/privacy', '/shipping', '/refunds', '/terms', '/contact', '/track']);
const WORDS = ['cat', 'q', 'sort', 'page'];
/** The one address a public page is kept under, or null for everything else. Other
 *  query words (such as ad campaign tags) do not change the page. */
export function keyOf(method, url, headers) {
  if ((method !== 'GET' && method !== 'HEAD') || url.startsWith('//')) return null;
  // Moving between shop pages asks for data, not a page.
  if (headers.rsc || headers['next-router-prefetch'] || headers['next-action']) return null;
  let u;
  try {
    u = new URL(url, 'http://x');
  } catch {
    return null;
  }
  if (PAGES.has(u.pathname) || /^\/(?:shop|gifts)\/[a-z0-9-]{1,60}$/.test(u.pathname)) return u.pathname;
  if (u.pathname !== '/shop') return null;
  const p = new URLSearchParams();
  for (const k of WORDS) {
    const v = u.searchParams.get(k);
    if (v) p.set(k, v.slice(0, 80));
  }
  return `/shop${p.size ? `?${p}` : ''}`;
}

export class Busy extends Error {}

/**
 * render(key) makes a page: { status, headers, body }. version() changes when the
 * catalog does; a page made from an older catalog is never served.
 */
export class PageCache {
  #kept = new Map();
  #making = new Map();
  #size = 0;
  constructor({ render, version, maxAgeMs = 60_000, maxBytes = 64 * 1024 * 1024, maxRenders = 100 }) {
    Object.assign(this, { render, version, maxAgeMs, maxBytes, maxRenders });
  }
  async get(key) {
    const v = await this.version();
    const hit = this.#kept.get(key);
    if (hit && hit.v === v && Date.now() - hit.at < this.maxAgeMs) {
      // Newest use last, so the page used longest ago is the first to go.
      this.#kept.delete(key);
      this.#kept.set(key, hit);
      return hit;
    }
    // Everyone who asks while a page is being made shares it.
    const id = `${v} ${key}`;
    let making = this.#making.get(id);
    if (!making) {
      if (this.#making.size >= this.maxRenders) throw new Busy();
      making = this.#make(key, v).finally(() => this.#making.delete(id));
      this.#making.set(id, making);
    }
    return making;
  }
  async #make(key, v) {
    const r = await this.render(key);
    const page = { ...r, v, at: Date.now(), cut: cut(r.body, r.headers['content-security-policy']) };
    // Only a complete, public page is kept, and only if the catalog did not change
    // while it was being made. Errors and "not found" are made again next time.
    if (r.status !== 200 || !page.cut || v < 0 || (await this.version()) !== v) return page;
    page.body = null;
    this.#drop(key);
    this.#kept.set(key, page);
    this.#size += page.cut.size;
    for (const old of this.#kept.keys()) {
      if (this.#size <= this.maxBytes) break;
      this.#drop(old);
    }
    return page;
  }
  #drop(key) {
    const old = this.#kept.get(key);
    if (!old) return;
    this.#kept.delete(key);
    this.#size -= old.cut.size;
  }
}
