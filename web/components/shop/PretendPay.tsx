'use client';

import { useState } from 'react';
import type { Payment } from '@/lib/orders/schema';
import { inr } from '@/lib/shop/price';

export default function PretendPay({ id, reference, total, payment, track }: { track: string; id: string; reference: string; total: number; payment: Payment }) {
  const [now, setNow] = useState(payment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const answer = async (ok: boolean): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/pay/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ok }) });
      if (r.ok) setNow(ok ? 'test_paid' : 'test_failed');
      else setError('That did not work. Reload the page and try again.');
    } catch {
      setError('No connection. Try again.');
    } finally {
      setBusy(false);
    }
  };
  if (now === 'test_paid')
    return (
      <>
        <h1>Test order placed</h1>
        <p>{`Your reference is ${reference}. This was a test, so no money moved and nothing will be printed.`}</p>
        <div className="row">
          <a className="btn hot" href={track}>
            See your order
          </a>
          <a className="btn" href="/shop">
            Back to the shop
          </a>
        </div>
      </>
    );
  return (
    <>
      <h1>{`Pretend to pay ${inr(total)}`}</h1>
      <p>{`Order ${reference}. This page stands in for the real payment page. It asks for no card or UPI details and charges nobody.`}</p>
      {now === 'test_failed' ? <p role="status">The test payment failed. The order is saved, and you can try again.</p> : null}
      <div className="row">
        <button type="button" className="btn hot" disabled={busy} onClick={() => void answer(true)}>
          Payment works
        </button>
        <button type="button" className="btn" disabled={busy} onClick={() => void answer(false)}>
          Payment fails
        </button>
      </div>
      <p role="alert">{error}</p>
    </>
  );
}
