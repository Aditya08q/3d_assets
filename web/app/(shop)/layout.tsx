// The shop and its admin panel are their own root layout: the main site's styles
// and intro animation stay on the main site, and moving between the two is an
// ordinary page load.
import type { Metadata, Viewport } from 'next';
import TestBadge from '@/components/TestBadge';
import Visits from '@/components/Visits';
import { base } from '@/lib/shop/server/seo';
import '@fontsource-variable/syne/wght.css';
import '@fontsource-variable/manrope/wght.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/700.css';
import './shop.css';

export const generateMetadata = (): Metadata => ({
  ...base(),
  title: { default: 'Mark print shop', template: '%s | Mark print shop' },
  description: '3D printed lamps, planters, name gifts, desk gear and toys, made to order in India.',
});
export const viewport: Viewport = { width: 'device-width', initialScale: 1, colorScheme: 'dark' };

export default function ShopRoot({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="grain" aria-hidden="true" />
        {children}
        <TestBadge />
        <Visits />
      </body>
    </html>
  );
}
