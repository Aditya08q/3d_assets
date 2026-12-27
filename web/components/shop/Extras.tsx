'use client';

// Coupon, gift wrap and the price breakdown under the cart.
import { useState } from 'react';
import { inr } from '@/lib/shop/price';
import type { Offer, Rules, Sums } from '@/lib/shop/total';

export function Totals({ sum: s, rules }: { sum: Sums; rules?: Rules }) {
  const short = rules && s.delivery ? rules.delivery.freeFrom - (s.items - s.discount) : 0;
  return (
    <>
      <dl className="bill">
        <div>
          <dt>Products</dt>
          <dd>{inr(s.items)}</dd>
        </div>
        {s.discount ? (
          <div>
            <dt>Coupon</dt>
            <dd>{`−${inr(s.discount)}`}</dd>
          </div>
        ) : null}
        {s.wrap ? (
          <div>
            <dt>Gift wrap</dt>
            <dd>{inr(s.wrap)}</dd>
          </div>
        ) : null}
        <div>
          <dt>Delivery</dt>
          <dd>{s.delivery ? inr(s.delivery) : 'Free'}</dd>
        </div>
      </dl>
      {short > 0 ? <p>{`Add ${inr(short)} more for free delivery.`}</p> : null}
      <div>
        <span>Total</span>
        <span>{inr(s.total)}</span>
      </div>
    </>
  );
}

type Props = {
  rules: Rules;
  items: number;
  offer: Offer | null;
  onOffer: (o: Offer | null) => void;
  wrap: boolean;
  onWrap: (on: boolean) => void;
  giftNote: string;
  onGiftNote: (s: string) => void;
};
export default function Extras({ rules: { gift }, items, offer, onOffer, wrap, onWrap, giftNote, onGiftNote }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const apply = async (): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
      const o = (await r.json().catch(() => ({}))) as { offer?: Offer; error?: string };
      if (!o.offer) return setError(o.error ?? 'That did not work. Try again.');
      onOffer(o.offer);
      setCode('');
    } catch {
      setError('No connection. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="extras">
      {gift.on ? (
        <>
          <label className="check">
            <input type="checkbox" checked={wrap} onChange={(e) => onWrap(e.target.checked)} />
            {`Gift wrap, ${gift.price ? inr(gift.price) : 'free'}`}
          </label>
          {wrap ? (
            <textarea aria-label="Message for the gift card" placeholder="Message for the gift card (optional)" maxLength={200} rows={2} value={giftNote} onChange={(e) => onGiftNote(e.target.value)} />
          ) : null}
        </>
      ) : null}
      {offer ? (
        <p role="status">
          {items < offer.min ? `${offer.code} works on orders of ${inr(offer.min)} or more. ` : `Coupon ${offer.code} is on. `}
          <button type="button" className="rm" onClick={() => onOffer(null)}>
            Remove it
          </button>
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void apply();
          }}
        >
          <input aria-label="Coupon code" placeholder="Coupon code" autoComplete="off" autoCapitalize="characters" maxLength={20} required value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="btn" disabled={busy}>
            Apply
          </button>
        </form>
      )}
      <p role="alert" className="bad">
        {error}
      </p>
    </div>
  );
}
