// Shared rules of the admin API: same-origin requests from a signed-in owner
// only, bodies capped while they are read, plain error messages.
import { Invalid, Newer, ReadOnly } from './errors';
import { signedIn } from './session';

export const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'" } });
export const problem = (status: number, error: string, field?: string): Response => json({ error, field }, status);

/** Refuses requests that another site made the browser send. */
export function sameOrigin(req: Request): boolean {
  // Browsers set this header themselves and pages cannot change it.
  const site = req.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

export class TooBig extends Error {}
export async function bytes(req: Request, max: number): Promise<Uint8Array> {
  if (Number(req.headers.get('content-length') ?? 0) > max) throw new TooBig();
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new TooBig();
    }
    parts.push(value);
  }
  return Buffer.concat(parts);
}
export async function body(req: Request, max = 256 * 1024): Promise<Record<string, unknown>> {
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new Invalid('Request', 'Send JSON.');
  let v: unknown;
  try {
    v = JSON.parse(Buffer.from(await bytes(req, max)).toString('utf8'));
  } catch (e) {
    if (e instanceof TooBig) throw e;
    throw new Invalid('Request', 'That request could not be read.');
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Invalid('Request', 'That request could not be read.');
  return v as Record<string, unknown>;
}

/** Turns the errors a handler may throw into answers the panel can show. */
export async function answer(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof Invalid) return problem(400, e.message, e.field);
    if (e instanceof Newer) return problem(409, 'This product was changed in another tab. Reload the page to see the latest version.');
    if (e instanceof TooBig) return problem(413, 'That file is too big.');
    if (e instanceof ReadOnly) return problem(507, 'This host does not let the site save files. Set SHOP_DATA_DIR to a folder on a permanent disk.');
    console.error('shop admin:', e instanceof Error ? e.message : 'unknown error');
    return problem(500, 'Something went wrong and nothing was changed. Try again.');
  }
}

/** Wraps an admin handler. Nothing runs before the origin and sign-in checks pass. */
export function admin<C>(run: (req: Request, ctx: C) => Promise<Response>): (req: Request, ctx: C) => Promise<Response> {
  return (req, ctx) =>
    answer(async () => {
      if (!sameOrigin(req)) return problem(403, 'This request did not come from the admin panel.');
      if (!(await signedIn())) return problem(401, 'You are signed out. Sign in again.');
      return run(req, ctx);
    });
}
