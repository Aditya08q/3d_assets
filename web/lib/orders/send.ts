// Sends an order or enquiry from the browser. Pressing Send twice, or trying again
// after a lost connection, never makes two orders: the same details keep the same
// attempt number, and the server saves each number once.
export type Sent = { ref: string; /** The customer's own order page. */ track?: string; pay?: string };
export class NotSent extends Error {
  field?: string;
}

let last = { details: '', attempt: '' };
function attemptFor(details: string): string {
  if (last.details !== details) {
    // randomUUID needs https (or localhost); this also works when testing on a phone over Wi-Fi.
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    const x = Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('');
    last = { details, attempt: [x.slice(0, 8), x.slice(8, 12), x.slice(12, 16), x.slice(16, 20), x.slice(20)].join('-') };
  }
  return last.attempt;
}

export async function send(details: Record<string, unknown>): Promise<Sent> {
  const attempt = attemptFor(JSON.stringify(details));
  let r: Response;
  try {
    r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...details, attempt }) });
  } catch {
    throw new NotSent('No connection. Nothing was lost: check your internet and send it again.');
  }
  const data = (await r.json().catch(() => ({}))) as Partial<Sent> & { error?: string; field?: string };
  if (r.ok && data.ref) {
    last = { details: '', attempt: '' };
    return { ref: data.ref, track: data.track, pay: data.pay };
  }
  const e = new NotSent(data.error ?? 'The site is busy. Wait a few seconds and send it again.');
  e.field = data.field;
  throw e;
}
