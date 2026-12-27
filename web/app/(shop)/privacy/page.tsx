import type { Metadata } from 'next';
import { connection } from 'next/server';

export const metadata: Metadata = { title: 'Privacy' };

export default async function Privacy() {
  await connection();
  return (
    <main className="lost prose">
      <a className="logo" href="/">
        <i />
        Mark
      </a>
      <h1>Your details</h1>
      <h2>What we keep</h2>
      <p>When you send an enquiry: your name, email and what you wrote. When you order: your name, phone, delivery address, your email if you give it, and what you ordered, including any name or text you asked us to print.</p>
      <h2>What we use it for</h2>
      <p>Answering you, and making and delivering your order. We do not sell it or use it for advertising.</p>
      <h2>How long</h2>
      <p>Enquiries are deleted after 12 months. Orders are kept for our accounts until we no longer need them.</p>
      <h2>What stays on your device</h2>
      <p>Your cart, your language choice, and photos or 3D files you preview on this site. They are not sent to us. To limit misuse, we count how often a form is sent from one connection, using a scrambled form of its address.</p>
      <h2>See, correct or delete your details</h2>
      <p>
        Write to us with the <a href="/#contact">contact form</a> and give your reference if you have one.
      </p>
    </main>
  );
}
