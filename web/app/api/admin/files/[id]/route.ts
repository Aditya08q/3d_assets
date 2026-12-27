// A customer's file, for the signed-in owner only. Pictures open in the browser;
// everything else is a download. ?save=1 downloads a picture too.
import { open } from '@/lib/orders/files';
import { isUuid } from '@/lib/orders/schema';
import { admin, problem } from '@/lib/shop/server/api';

export const GET = admin<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const f = isUuid(id) ? await open(id) : null;
  if (!f) return problem(404, 'This file was deleted.');
  const how = f.picture && !new URL(req.url).searchParams.has('save') ? 'inline' : 'attachment';
  return new Response(f.data, {
    headers: {
      'Content-Type': f.type,
      'Content-Disposition': `${how}; filename="${f.name.replace(/[^\w. -]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, '_')}`,
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
