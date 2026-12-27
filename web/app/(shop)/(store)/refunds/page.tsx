import type { Metadata } from 'next';
import { Draft } from '@/components/shop/Business';
import { page } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';

export const generateMetadata = (): Metadata => page('/refunds', 'Returns and refunds', 'Cancelling an order, damaged or wrong items, and how refunds are paid.');

export default async function Refunds() {
  const { settings: s } = await read();
  return (
    <main className="lost prose">
      <Draft business={s.business} />
      <h1>Returns and refunds</h1>
      <h2>Cancelling</h2>
      <p>You can cancel for a full refund until we start printing. Write to us with your reference as soon as you can. Once printing has started, we cannot cancel.</p>
      <h2>Damaged, faulty or wrong items</h2>
      <p>Tell us within 7 days of delivery and send a photo. We print it again and deliver it free, or refund it in full, whichever you prefer. You do not pay to send it back.</p>
      <h2>Changing your mind</h2>
      <p>Every piece is made for you after you order, often with your own name or photo, so we do not take returns because you changed your mind or because of a spelling you typed. Fine layer lines and small colour differences from the photos are part of 3D printing and are not faults.</p>
      <h2>How refunds are paid</h2>
      <p>We start a refund within 2 working days of agreeing to it, and it goes back the way you paid. Banks usually take 5 to 7 working days to show it.</p>
      <h2>How to ask</h2>
      <p>
        {'Use the details on our '}
        <a href="/contact">contact page</a>
        {'. These rules do not take away any right the law gives you.'}
      </p>
    </main>
  );
}
