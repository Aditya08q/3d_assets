export class Refused extends Error {
  field?: string;
}
/** One request to the admin API. A signed-out answer goes back to the sign-in page. */
export async function call<T = { ok: true }>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/admin/${path}`, {
      method,
      ...(body instanceof Blob ? { body } : body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
    });
  } catch {
    throw new Refused('No connection. Nothing was changed. Try again.');
  }
  const data = (await r.json().catch(() => ({}))) as T & { error?: string; field?: string };
  if (r.ok) return data;
  if (r.status === 401 && path !== 'session') location.assign('/admin/login');
  const e = new Refused(data.error ?? 'Something went wrong. Nothing was changed.');
  e.field = data.field;
  throw e;
}
export const message = (e: unknown): string => (e instanceof Error ? e.message : 'Something went wrong.');
