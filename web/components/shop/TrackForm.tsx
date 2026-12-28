'use client';

import { useState } from 'react';

export default function TrackForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      className="checkout track"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
          const o = (await r.json().catch(() => ({}))) as { to?: string; error?: string };
          if (o.to) return location.assign(o.to);
          setError(o.error ?? 'That did not work. Try again.');
        } catch {
          setError('No connection. Try again.');
        }
        setBusy(false);
      }}
    >
      <div className="fields">
        <label>
          Reference
          <input name="ref" required maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
        <label>
          Phone number
          <input name="phone" type="tel" required minLength={10} maxLength={24} autoComplete="tel" />
        </label>
      </div>
      <button type="submit" className="btn hot" disabled={busy}>
        {busy ? 'Looking…' : 'Find my order'}
      </button>
      <p role="alert" className="bad">
        {error}
      </p>
    </form>
  );
}
