import type { MetadataRoute } from 'next';
import { site } from '@/lib/orders/mails';
import { listed } from '@/lib/shop/server/seo';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  if (!listed()) return { rules: { userAgent: '*', disallow: '/' } };
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/order/', '/pay/'] }, sitemap: `${site()}/sitemap.xml` };
}
