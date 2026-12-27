// Pictures and models uploaded in the admin panel. Names are content hashes, so
// a file never changes once it is saved.
import { readMedia } from '@/lib/shop/server/store';

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const f = await readMedia((await params).file);
  if (!f) return new Response('Not found', { status: 404 });
  return new Response(f.data, {
    headers: { 'Content-Type': f.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'; sandbox" },
  });
}
