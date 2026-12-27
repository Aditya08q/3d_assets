// What search engines and link previews get. Everything here needs SITE_URL, and a
// test site asks not to be listed at all.
import type { Metadata } from 'next';
import { site } from '@/lib/orders/mails';
import type { Score } from '@/lib/orders/reviews';
import { testMode } from '@/lib/server/mode';
import { lowest } from '../price';
import type { Product, Settings } from '../types';

/** Search engines may list this site: it is live and knows its own address. */
export const listed = (): boolean => !testMode() && site().startsWith('https://');

export const base = (): Metadata => ({
  ...(URL.canParse(site()) ? { metadataBase: new URL(site()) } : {}),
  ...(listed() ? {} : { robots: { index: false, follow: false } }),
});
export function page(path: string, title: string, description: string, picture?: string): Metadata {
  if (!site()) return { title, description };
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, siteName: 'Mark', type: 'website', locale: 'en_IN', ...(picture ? { images: [picture] } : {}) } };
}

/** The product in schema.org words, for price and stars in search results. Null while prices are samples: Google would show them as real. */
export function productData(p: Product, s: Settings, score: Score): object | null {
  if (!listed() || s.samplePrices) return null;
  const url = `${site()}/shop/${p.id}`;
  const days = ([a, b]: [number, number]): object => ({ '@type': 'QuantitativeValue', minValue: a, maxValue: b, unitCode: 'DAY' });
  const price = lowest(p);
  const fee = s.delivery.freeFrom && price >= s.delivery.freeFrom ? 0 : s.delivery.fee;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.about,
    image: [p.photo, p.photo2].filter(Boolean).map((x) => site() + x),
    sku: p.id,
    material: p.mat,
    url,
    offers: {
      '@type': 'Offer',
      url,
      price,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      ...(s.business.name ? { seller: { '@type': 'Organization', name: s.business.name } } : {}),
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: fee, currency: 'INR' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
        deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: days(s.delivery.make), transitTime: days(s.delivery.ship) },
      },
    },
    ...(score.count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: score.stars.toFixed(1), reviewCount: score.count } } : {}),
  };
}
