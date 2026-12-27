import type { Metadata } from 'next';
import BusinessDetails, { Draft } from '@/components/shop/Business';
import WhatsApp from '@/components/shop/WhatsApp';
import { page } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';

export const generateMetadata = (): Metadata => page('/contact', 'Contact', 'How to reach the Mark print shop, and who answers complaints.');

export default async function Contact() {
  const { business } = (await read()).settings;
  return (
    <main className="lost prose">
      <Draft business={business} />
      <h1>Contact</h1>
      <p>Questions about an order, a custom print or a larger number: write to us, with your reference if you have one.</p>
      <div className="row">
        <WhatsApp number={business.whatsapp} text="Hello, I have a question." label="WhatsApp us" />
        <a className="btn" href="/#contact">
          Use the contact form
        </a>
        <a className="btn" href="/track">
          Track your order
        </a>
      </div>
      <BusinessDetails business={business} />
      <h2>Complaints</h2>
      <p>The person named above handles complaints. We confirm that we have yours within 48 hours and settle it within a month.</p>
    </main>
  );
}
