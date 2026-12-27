'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '@/components/shop/Icon';
import type { Business, Coupon, Settings } from '@/lib/shop/types';
import { call, message } from './call';

const FIELDS: [keyof Business, string, string, number][] = [
  ['name', 'Business name', 'As on your GST or bank papers', 120],
  ['email', 'Email', 'you@example.com', 254],
  ['phone', 'Phone', '+91 55555 55555', 24],
  ['whatsapp', 'WhatsApp number', 'Leave empty to hide the button', 24],
  ['officer', 'Person who answers complaints', 'Name and role', 120],
];

function Num({ label, value, onChange, max = 10_000, min = 0 }: { label: string; value: number; onChange: (n: number) => void; max?: number; min?: number }) {
  return (
    <label>
      {label}
      <input type="number" inputMode="numeric" required min={min} max={max} step={1} value={Number.isNaN(value) ? '' : value} onChange={(e) => onChange(e.target.valueAsNumber)} />
    </label>
  );
}

export default function DetailsEditor({ settings: s0 }: { settings: Settings }) {
  const router = useRouter();
  const [s, setS] = useState(s0);
  // After a save the server sends back what it stored, such as a phone number with its country code.
  useEffect(() => setS(s0), [s0]);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [busy, setBusy] = useState(false);
  const { business: b, delivery: d, gift: g, coupons } = s;
  const coupon = (i: number, c: Partial<Coupon>): void => setS({ ...s, coupons: coupons.map((x, j) => (j === i ? { ...x, ...c } : x)) });
  const range = (k: 'make' | 'ship', at: 0 | 1, n: number): void => setS({ ...s, delivery: { ...d, [k]: at ? [d[k][0], n] : [n, d[k][1]] } });
  return (
    <main className="panel narrow">
      <div className="ahead">
        <div>
          <span className="eyebrow">Shop</span>
          <h1>Shop details</h1>
          <p>Your business, delivery, gift wrap and coupons. The policy pages, the cart and the contact section all read from here.</p>
        </div>
      </div>
      <form
        className="form2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await call('PUT', 'settings', { business: b, delivery: d, gift: g, coupons });
            setNote({ text: 'Saved' });
            router.refresh();
          } catch (x) {
            setNote({ text: message(x), bad: true });
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset>
          <legend>Your business</legend>
          <p className="hint2">Customers see these on the contact and terms pages. Indian rules for online shops ask for all of them, and so does Razorpay.</p>
          <div className="two">
            {FIELDS.map(([k, label, hint, max]) => (
              <label key={k}>
                {label}
                <input value={b[k]} placeholder={hint} maxLength={max} type={k === 'email' ? 'email' : 'text'} onChange={(e) => setS({ ...s, business: { ...b, [k]: e.target.value } })} />
              </label>
            ))}
          </div>
          <label>
            Address
            <textarea rows={3} value={b.address} maxLength={400} onChange={(e) => setS({ ...s, business: { ...b, address: e.target.value } })} />
          </label>
        </fieldset>
        <fieldset>
          <legend>Delivery</legend>
          <div className="two">
            <Num label="Charge for each order, ₹" value={d.fee} onChange={(fee) => setS({ ...s, delivery: { ...d, fee } })} />
            <Num label="Free from, ₹ (0 for never)" value={d.freeFrom} max={1_000_000} onChange={(freeFrom) => setS({ ...s, delivery: { ...d, freeFrom } })} />
          </div>
          <div className="two">
            <Num label="Printing, fewest working days" value={d.make[0]} max={120} onChange={(n) => range('make', 0, n)} />
            <Num label="Printing, most working days" value={d.make[1]} max={120} min={1} onChange={(n) => range('make', 1, n)} />
            <Num label="Courier, fewest days" value={d.ship[0]} max={120} onChange={(n) => range('ship', 0, n)} />
            <Num label="Courier, most days" value={d.ship[1]} max={120} min={1} onChange={(n) => range('ship', 1, n)} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Gift wrap</legend>
          <div className="two">
            <label className="check">
              <input type="checkbox" checked={g.on} onChange={(e) => setS({ ...s, gift: { ...g, on: e.target.checked } })} />
              Offer gift wrap with a card
            </label>
            <Num label="Price, ₹" value={g.price} onChange={(price) => setS({ ...s, gift: { ...g, price } })} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Coupons</legend>
          {coupons.length ? null : <p className="hint2">No coupons. Add one and share its code on Instagram or in a parcel.</p>}
          {coupons.map((c, i) => (
            <div className="coupon" key={i}>
              <label>
                Code
                <input value={c.code} required maxLength={20} pattern="[A-Za-z0-9]{3,20}" title="3 to 20 letters and numbers" onChange={(e) => coupon(i, { code: e.target.value.toUpperCase() })} />
              </label>
              <label>
                Type
                <select value={c.kind} onChange={(e) => coupon(i, { kind: e.target.value === 'amount' ? 'amount' : 'percent' })}>
                  <option value="percent">Percent off</option>
                  <option value="amount">Rupees off</option>
                </select>
              </label>
              <Num label={c.kind === 'percent' ? 'Percent' : 'Rupees'} value={c.value} min={1} max={c.kind === 'percent' ? 90 : 100_000} onChange={(value) => coupon(i, { value })} />
              <Num label="Smallest order, ₹" value={c.min} max={1_000_000} onChange={(min) => coupon(i, { min })} />
              <label>
                Last day (optional)
                <input type="date" value={c.until} onChange={(e) => coupon(i, { until: e.target.value })} />
              </label>
              <label className="check">
                <input type="checkbox" checked={c.on} onChange={(e) => coupon(i, { on: e.target.checked })} />
                On
              </label>
              <button type="button" className="ico danger" aria-label={`Remove ${c.code || 'coupon'}`} onClick={() => setS({ ...s, coupons: coupons.filter((_, j) => j !== i) })}>
                <Icon name="bin" />
              </button>
            </div>
          ))}
          <button type="button" className="btn" onClick={() => setS({ ...s, coupons: [...coupons, { code: '', kind: 'percent', value: 10, min: 0, until: '', on: true }] })}>
            <Icon name="plus" />
            Add coupon
          </button>
        </fieldset>
        <div className="savebar">
          <button type="submit" className="btn hot" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <p className={note.bad ? 'bad' : ''} role="status">
            {note.text}
          </p>
        </div>
      </form>
    </main>
  );
}
