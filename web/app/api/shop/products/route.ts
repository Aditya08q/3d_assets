// Public, read-only. One page of the catalog (?cat, q, sort, page), or the
// products in a cart (?ids=a,b,c) with today's delivery and gift wrap prices.
import { toCard, readQuery, search } from '@/lib/shop/query';
import { read } from '@/lib/shop/server/store';

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const catalog = await read();
  const ids = params.get('ids');
  const headers = { 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'" };
  if (ids !== null) {
    const want = new Set(ids.slice(0, 6000).split(',').slice(0, 100));
    const { delivery, gift } = catalog.settings;
    return Response.json({ rules: { delivery, gift }, items: catalog.items.filter((p) => p.live && want.has(p.id)).map(toCard) }, { headers });
  }
  return Response.json(
    search(
      catalog,
      readQuery((k) => params.get(k)),
    ),
    { headers },
  );
}
