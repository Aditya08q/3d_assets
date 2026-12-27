import type { Metadata } from 'next';
import TrackForm from '@/components/shop/TrackForm';
import { page } from '@/lib/shop/server/seo';

export const generateMetadata = (): Metadata => page('/track', 'Track your order', 'See where your order is with its reference and your phone number.');

export default function Track() {
  return (
    <main className="lost prose">
      <h1>Track your order</h1>
      <p>Type the reference you got when you ordered, and the phone number you gave us.</p>
      <TrackForm />
    </main>
  );
}
