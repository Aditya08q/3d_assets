import type { Metadata } from 'next';
import { Draft } from '@/components/shop/Business';
import { inr } from '@/lib/shop/price';
import { read } from '@/lib/shop/server/store';
import { making, travelling } from '@/lib/shop/total';
import { page } from '@/lib/shop/server/seo';

export const generateMetadata = (): Metadata => page('/shipping', 'Shipping', 'What delivery costs and how long it takes.');

export default async function Shipping() {
  const { settings: s } = await read();
  const d = s.delivery;
  return (
    <main className="lost prose">
      <Draft business={s.business} />
      <h1>Shipping</h1>
      <h2>What it costs</h2>
      <p>
        {d.fee ? `Delivery is ${inr(d.fee)} for each order${d.freeFrom ? `, and free when your products come to ${inr(d.freeFrom)} or more` : ''}.` : 'Delivery is free.'}
        {' You see the charge in your cart before you order.'}
      </p>
      <h2>How long it takes</h2>
      <p>{`Everything is printed after you order. Printing takes ${making(d)}, and the courier then takes ${travelling(d)}, depending on where you live. Large orders can take longer, and we tell you if yours will.`}</p>
      <h2>Where we deliver</h2>
      <p>Addresses in India that couriers reach. If no courier serves your PIN code, we tell you and return your payment in full.</p>
      <h2>Following your parcel</h2>
      <p>
        {'Your order page shows the courier and tracking number once your parcel leaves. You can open it from '}
        <a href="/track">Track your order</a>
        {' with your reference and phone number.'}
      </p>
      <h2>Lost or late parcels</h2>
      <p>If your parcel has not arrived 7 days after the time above, write to us. We trace it with the courier, and if it is lost we print it again or return your payment, whichever you prefer.</p>
    </main>
  );
}
