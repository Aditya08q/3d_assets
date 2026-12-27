'use client';

import { useState } from 'react';

/** Opens the payment company's page. */
export default function PayNow({ token, label }: { token: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pay = async (): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      const o = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (o.url) return location.assign(o.url);
      setError(o.error ?? 'The payment page did not open. Try again.');
    } catch {
      setError('No connection. Try again.');
    }
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="btn hot" disabled={busy} onClick={() => void pay()}>
        {busy ? 'Opening…' : label}
      </button>
      <p role="alert" className="bad">
        {error}
      </p>
    </>
  );
}
