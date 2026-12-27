// A customer's photo or 3D file, sent before the order that will use it. ?kind=photo
// or ?kind=model; the file's name travels in a header, never in the address.
import { after } from 'next/server';
import { keep, MAX_MODEL, MAX_PHOTO, tidyFiles } from '@/lib/orders/files';
import { caller, hit } from '@/lib/server/limits';
import { hasDatabase } from '@/lib/server/mode';
import { answer, bytes, json, problem, sameOrigin } from '@/lib/shop/server/api';

const PER_VISITOR = 15;
const PER_DAY = 1000;
/** Files are held in memory while they arrive, so only a few at a time. */
const AT_ONCE = 6;
const held = globalThis as typeof globalThis & { markUploads?: number };

function nameOf(req: Request): string {
  try {
    return decodeURIComponent(req.headers.get('x-file-name') ?? '').slice(0, 200);
  } catch {
    return '';
  }
}

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    if (!hasDatabase()) return problem(503, 'Uploads are not switched on yet.');
    const kind = new URL(req.url).searchParams.get('kind');
    if (kind !== 'photo' && kind !== 'model') return problem(400, 'That request could not be read.');
    const who = caller(req);
    if ((await hit('upload', who, 10 * 60_000)) > PER_VISITOR) return problem(429, 'That is a lot of files in a short time. Try again in ten minutes.');
    if ((await hit('upload-day', 'everyone', 24 * 3_600_000)) > PER_DAY) return problem(503, 'We cannot take more files today. Send your order without it, and we will ask you for the file.');
    if ((held.markUploads ?? 0) >= AT_ONCE) return problem(503, 'Many files are arriving right now. Try again in a few seconds.');
    held.markUploads = (held.markUploads ?? 0) + 1;
    try {
      const f = await keep(who, kind, nameOf(req), await bytes(req, kind === 'photo' ? MAX_PHOTO : MAX_MODEL));
      if (f === 'full') return problem(507, 'We cannot take more files right now. Send your order without it, and we will ask you for the file.');
      if (f === 'enough') return problem(429, 'You have sent as many files as we can take in one day. Send your order without this one, and we will ask you for it.');
      after(tidyFiles);
      return json(f, 201);
    } finally {
      held.markUploads--;
    }
  });
}
