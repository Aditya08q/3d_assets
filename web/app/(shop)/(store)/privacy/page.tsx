import type { Metadata } from 'next';
import { page } from '@/lib/shop/server/seo';

export const generateMetadata = (): Metadata => page('/privacy', 'Privacy', 'What we keep when you order or write to us, why, and for how long.');

export default function Privacy() {
  return (
    <main className="lost prose">
      <h1>Your details</h1>
      <h2>What we keep</h2>
      <p>When you send an enquiry: your name, email and what you wrote. When you order: your name, phone, delivery address, your email if you give it, and what you ordered, including any name or text you asked us to print. If you add a photo or a 3D file, we keep that file with your order. If you write a review, we keep it and show it with the name you type.</p>
      <h2>What we use it for</h2>
      <p>Answering you, and making and delivering your order. We do not sell it or use it for advertising.</p>
      <h2>How long</h2>
      <p>Enquiries are deleted after 12 months. Orders are kept for our accounts until we no longer need them. A photo is deleted after 2 days if you do not order, and photos and 3D files are deleted 60 days after your order is finished.</p>
      <h2>Who else sees it</h2>
      <p>The courier gets your name, phone and address to deliver your parcel. If you pay online, the payment company handles your card or UPI details, and we never see them. If you give us your email, our email service sends you order updates.</p>
      <h2>What stays on your device</h2>
      <p>Your cart and your language choice. A 3D file you preview stays on your device until you send it with a message, and a photo until you add the product to your cart. To limit misuse, we count how often a form is sent from one connection, using a scrambled form of its address.</p>
      <h2>Visitor numbers</h2>
      <p>We count how many times each page is opened each day and which site people came from. We use no cookies for this and keep nothing that says who you are. If your browser asks sites not to track you, we do not count you.</p>
      <h2>See, correct or delete your details</h2>
      <p>
        Write to us with the <a href="/#contact">contact form</a> and give your reference if you have one.
      </p>
    </main>
  );
}
