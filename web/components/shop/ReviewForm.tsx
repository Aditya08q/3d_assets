'use client';

import { useState } from 'react';

type Item = { id: string; name: string; done: boolean };

function One({ token, item }: { token: string; item: Item }) {
  const [done, setDone] = useState(item.done);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (done) return <p>{`${item.name}: thank you, we have your review.`}</p>;
  return (
    <form
      className="checkout review"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError('');
        try {
          const r = await fetch('/api/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, product: item.id, stars: Number(f.get('stars')), name: f.get('name'), body: f.get('body') }),
          });
          if (r.ok) return setDone(true);
          setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'That did not work. Try again.');
        } catch {
          setError('No connection. Try again.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>{item.name}</h3>
      <fieldset className="pick">
        <legend>Your stars</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n}>
            <input type="radio" name="stars" value={n} required aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} />
            <span aria-hidden="true">★</span>
          </label>
        ))}
      </fieldset>
      <div className="fields">
        <label>
          Name to show
          <input name="name" required maxLength={40} autoComplete="given-name" />
        </label>
        <label>
          Your review (optional)
          <textarea name="body" maxLength={1000} rows={3} />
        </label>
      </div>
      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Sending…' : 'Send review'}
      </button>
      <p role="alert" className="bad">
        {error}
      </p>
    </form>
  );
}

export default function ReviewForm({ token, products }: { token: string; products: Item[] }) {
  return (
    <>
      <h2>How was it?</h2>
      <p>Your review appears on the product page once we have checked it. We check for rude words and private details, and we do not hide a review for its low stars.</p>
      {products.map((p) => (
        <One key={p.id} token={token} item={p} />
      ))}
    </>
  );
}
