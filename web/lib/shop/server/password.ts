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
