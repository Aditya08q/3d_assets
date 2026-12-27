// Who may use the admin panel. One owner account, configured with two
// environment variables. Without both, the panel is switched off.
import { createHmac } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { forget, hit, wait } from '@/lib/server/limits';
import { hasDatabase } from '@/lib/server/mode';
import { checkPassword, checkToken, isHash, makeToken } from './password';

const HOURS = 8;
const PROD = process.env.NODE_ENV === 'production';
// __Host- makes the browser insist on https, path=/ and no parent domain.
const COOKIE = PROD ? '__Host-mark-admin' : 'mark-admin';
const FLAGS = { httpOnly: true, secure: PROD, sameSite: 'strict', path: '/' } as const;

type Config = { hash: string; key: string };
function config(): Config | null {
  const hash = process.env.ADMIN_PASSWORD_HASH ?? '';
  const secret = process.env.ADMIN_SESSION_SECRET ?? '';
  if (!isHash(hash) || secret.length < 32) return null;
  // The key depends on the password hash: a new password signs everyone out.
  return { hash, key: createHmac('sha256', secret).update(hash).digest('base64url') };
}
export const isConfigured = (): boolean => config() !== null;

export async function signedIn(): Promise<boolean> {
  const c = config();
  const token = (await cookies()).get(COOKIE)?.value;
  return Boolean(c && token && checkToken(token, c.key));
}
/** For admin pages: anyone else lands on the sign-in page. */
export async function requireAdmin(): Promise<void> {
  if (!(await signedIn())) redirect('/admin/login');
}

const TRIES = 5;
const LOCK_MS = 15 * 60_000;
let line: Promise<unknown> = Promise.resolve();
let waiting = 0;

export type SignIn = 'ok' | 'wrong' | 'off' | 'busy' | { waitMs: number };
export async function signIn(password: string, who: string): Promise<SignIn> {
  const c = config();
  // Wrong passwords are counted in the database: without one there is no lockout,
  // and nothing the panel could save, so nobody signs in.
  if (!c || !hasDatabase()) return 'off';
  const waitMs = await wait('login', who, TRIES);
  if (waitMs) return { waitMs };
  // Checks run one at a time with a pause after a wrong one, so guessing stays
  // slow even from many addresses at once.
  if (waiting >= 10) return 'busy';
  waiting++;
  const job = line.then(async (): Promise<SignIn> => {
    if (await checkPassword(password, c.hash)) {
      await forget('login', who);
      (await cookies()).set(COOKIE, makeToken(c.key, HOURS * 3_600_000), { ...FLAGS, maxAge: HOURS * 3600 });
      return 'ok';
    }
    await hit('login', who, LOCK_MS);
    await new Promise((r) => setTimeout(r, 400));
    return 'wrong';
  });
  line = job.catch(() => undefined);
  try {
    return await job;
  } finally {
    waiting--;
  }
}
export async function signOut(): Promise<void> {
  (await cookies()).set(COOKIE, '', { ...FLAGS, maxAge: 0 });
}
