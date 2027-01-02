// Test mode: a local database, alerts that are only printed, and a payment page
// that charges nobody. It is on in `npm run dev` and `npm run preview`.
//
// MARK_TEST_MODE cannot turn it on against a real database: as soon as DATABASE_URL
// points at another computer, it is ignored. A public test site, which needs a
// database elsewhere, says so with its own name, MARK_TEST_SITE=on. Everything saved
// in test mode is marked as a test for good (see db/schema.ts).
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isLocal(url: string): boolean {
  try {
    return LOCAL.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

type Env = Record<string, string | undefined>;
export const testSiteFor = (env: Env): boolean => env.MARK_TEST_SITE === 'on';

export function testModeFor(env: Env): boolean {
  if (testSiteFor(env)) return true;
  if (env.DATABASE_URL && !isLocal(env.DATABASE_URL)) return false;
  return env.NODE_ENV !== 'production' || env.MARK_TEST_MODE === 'on';
}

export const testMode = (): boolean => testModeFor(process.env);
/** A test site on the internet, which strangers may find. */
export const testSite = (): boolean => testSiteFor(process.env);
/** Products can be saved and orders taken: there is a real database, or a test one. */
export const hasDatabase = (): boolean => Boolean(process.env.DATABASE_URL) || testMode();
