'use client';

// The last step of the cart: who it is for and where it goes.
import { useState } from 'react';
import { inr } from '@/lib/shop/price';
import type { CartLine } from '@/lib/shop/types';
import { NotSent, send, type Sent } from '@/lib/orders/send';

type Props = { lines: CartLine[]; total: number; samplePrices: boolean; onBack: () => void; onChanged: () => void; onSent: (s: Sent) => void };

export default function Checkout({ lines, total, samplePrices, onBack, onChanged, onSent }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      className="checkout"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError('');
        try {
          onSent(await send({ ...Object.fromEntries(f), kind: 'order', lines, total }));
        } catch (x) {
          setError(x instanceof Error ? x.message : 'Something went wrong. Try again.');
          if (x instanceof NotSent && (x.field === 'Total' || x.field === 'Cart')) onChanged();
          setBusy(false);
        }
      }}
    >
      <div className="fields">
        <label>
          Your name
          <input name="name" autoComplete="name" required maxLength={80} />
        </label>
        <label>
          Phone or WhatsApp
          <input name="phone" type="tel" autoComplete="tel" required minLength={10} maxLength={24} />
        </label>
        <label>
          Email (optional)
          <input name="email" type="email" autoComplete="email" maxLength={254} />
        </label>
        <label>
          Delivery address with PIN code
          <textarea name="address" autoComplete="street-address" required maxLength={500} rows={3} />
        </label>
        <label>
          Anything we should know? (optional)
          <textarea name="message" maxLength={1000} rows={2} />
        </label>
        <label className="skip" aria-hidden="true">
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {lines.some((l) => l.photo) ? <p className="note">We will ask you for your photo after you order. It has not been uploaded.</p> : null}
      <div className="sum">
        <div>
          <span>Total</span>
          <span>{inr(total)}</span>
        </div>
        <button type="submit" className="btn hot" disabled={busy}>
          {busy ? 'Sending…' : 'Place order'}
        </button>
        <button type="button" className="rm" onClick={onBack}>
          Back to cart
        </button>
        <p role="alert" className="bad">
          {error}
        </p>
        <p>
          {`${samplePrices ? 'Prices are samples. ' : ''}We confirm the price, delivery and payment with you before we print anything. We use these details only for this order: `}
          <a href="/privacy" target="_blank">
            privacy
          </a>
          .
        </p>
      </div>
    </form>
  );
}
