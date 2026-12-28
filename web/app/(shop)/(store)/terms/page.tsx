import type { Metadata } from 'next';
import BusinessDetails, { Draft } from '@/components/shop/Business';
import { page } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';

export const generateMetadata = (): Metadata => page('/terms', 'Terms', 'The terms for ordering from the Mark print shop.');

export default async function Terms() {
  const { settings: s } = await read();
  return (
    <main className="lost prose">
      <Draft business={s.business} />
      <h1>Terms</h1>
      <h2>Who you buy from</h2>
      <BusinessDetails business={s.business} />
      <h2>Orders and prices</h2>
      <p>Prices are in Indian rupees. Your cart shows the products, delivery and any gift wrap or discount before you order. An order is accepted when we receive your payment or confirm it to you. If we cannot make something, or a price was clearly a mistake, we tell you and return your payment in full.</p>
      <h2>What you send us</h2>
      <p>You keep the rights to your photos, text and 3D files. You allow us to use them only to make your order. Send only things you have the right to use: we do not print other people’s characters, logos or designs without permission, weapons, or anything unlawful, and we refund such orders.</p>
      <h2>What we make</h2>
      <p>Each piece is 3D printed, so it has fine layer lines, and its size and colour can differ slightly from the photos. Unless a product page says so, our prints are not toys for children under three, not for hot food or drink, and not for carrying people or loads.</p>
      <h2>Designs by others</h2>
      <p>Some designs belong to other designers and are printed under the licence named on the product page. Buying a print does not give you rights in the design.</p>
      <h2>Delivery, returns and privacy</h2>
      <p>
        {'See '}
        <a href="/shipping">shipping</a>, <a href="/refunds">returns and refunds</a>
        {' and '}
        <a href="/privacy">privacy</a>
        {'. They are part of these terms.'}
      </p>
      <h2>If something goes wrong</h2>
      <p>Write to us first and we will try to put it right. We are responsible for what we sell as the law requires. Indian law applies.</p>
    </main>
  );
}
