import type { MetadataRoute } from 'next';
import { site } from '@/lib/orders/mails';
import { listed } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!listed()) return [];
  const c = await read();
  const at = (path: string): { url: string } => ({ url: site() + path });
  return [
    ...['/', '/shop', '/contact', '/shipping', '/refunds', '/terms', '/privacy', '/track'].map(at),
    ...c.occasions.filter((o) => o.live).map((o) => at(`/gifts/${o.id}`)),
    ...c.items.filter((p) => p.live).map((p) => ({ ...at(`/shop/${p.id}`), lastModified: Date.parse(p.updatedAt) ? p.updatedAt : undefined, images: [site() + p.photo] })),
  ];
}
