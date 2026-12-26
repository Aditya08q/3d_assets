// The admin password and the signed sign-in token. Only a scrypt hash of the
// password is ever configured (npm run admin:password makes one).
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export const MIN_PASSWORD = 12;
const N = 2 ** 15;
const R = 8;
const P = 3;
const derive = (password: string, salt: Buffer, len: number): Promise<Buffer> =>
  new Promise((ok, no) => scrypt(password.normalize('NFKC'), salt, len, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

/** "scrypt.<salt>.<key>", with no characters that .env files treat specially. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt.${salt.toString('base64url')}.${(await derive(password, salt, 32)).toString('base64url')}`;
}

const HASH = /^scrypt\.([\w-]{22})\.([\w-]{43})$/;
export const isHash = (s: string): boolean => HASH.test(s);

export async function checkPassword(password: string, hash: string): Promise<boolean> {
  const m = HASH.exec(hash);
  if (!m) return false;
  const want = Buffer.from(m[2], 'base64url');
  return timingSafeEqual(await derive(password, Buffer.from(m[1], 'base64url'), want.length), want);
}

const sign = (body: string, secret: string): string => createHmac('sha256', secret).update(body).digest('base64url');

export function makeToken(secret: string, ttlMs: number, now = Date.now()): string {
  const body = `${(now + ttlMs).toString(36)}.${randomBytes(12).toString('base64url')}`;
  return `${body}.${sign(body, secret)}`;
}

export function checkToken(token: string, secret: string, now = Date.now()): boolean {
  const m = /^(([0-9a-z]{1,11})\.[\w-]{16})\.([\w-]{43})$/.exec(token);
  if (!m) return false;
  const good = timingSafeEqual(Buffer.from(sign(m[1], secret)), Buffer.from(m[3]));
  return good && Number.parseInt(m[2], 36) > now;
}

/** Counts wrong passwords per caller and locks that caller out for a while. */
export class Attempts {
  #seen = new Map<string, { n: number; until: number }>();
  #max: number;
  #windowMs: number;
  constructor(max: number, windowMs: number) {
    this.#max = max;
    this.#windowMs = windowMs;
  }
  /** Milliseconds this caller still has to wait, or 0. */
  wait(who: string, now = Date.now()): number {
    const s = this.#seen.get(who);
    if (!s || s.until <= now) return 0;
    return s.n >= this.#max ? s.until - now : 0;
  }
  fail(who: string, now = Date.now()): void {
    if (this.#seen.size > 5000) for (const [k, s] of this.#seen) if (s.until <= now) this.#seen.delete(k);
    if (this.#seen.size > 5000) this.#seen.clear();
    const s = this.#seen.get(who);
    this.#seen.set(who, { n: s && s.until > now ? s.n + 1 : 1, until: now + this.#windowMs });
  }
  clear(who: string): void {
    this.#seen.delete(who);
  }
}
