'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Stars from '@/components/shop/Stars';
import type { AdminReview } from '@/lib/orders/reviews';
import { call, message } from './call';
import Confirm from './Confirm';

type Row = Omit<AdminReview, 'created_at'> & { at: string };
const STATE = { waiting: 'Waiting for you', shown: 'On the site', hidden: 'Hidden' } as const;

export default function ReviewList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [doomed, setDoomed] = useState<Row | null>(null);
  const run = async (job: () => Promise<unknown>, done: string): Promise<void> => {
    setBusy(true);
    try {
      await job();
      setNote(done);
      router.refresh();
    } catch (e) {
      setNote(message(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="panel narrow">
      <div className="ahead">
        <div>
          <span className="eyebrow">Shop</span>
          <h1>Reviews</h1>
          <p>Only customers with a delivered order can write one. Hide reviews for rude words or private details, never for low stars: Indian guidelines on online reviews ask shops to show good and bad ones alike.</p>
        </div>
      </div>
      <p role="status">{note}</p>
      <div className="rows" aria-busy={busy}>
        {rows.map((r) => (
          <article className="rev" key={r.id}>
            <div>
              <b>{r.product}</b>
              <Stars value={r.stars} />
              {r.body ? <p className="pre">{r.body}</p> : null}
              <small>{[r.name, r.at, r.ref && `order ${r.ref}`].filter(Boolean).join(', ')}</small>
            </div>
            <span className="tags">
              {r.test ? <i className="test">TEST</i> : null}
              <i className={r.state === 'waiting' ? 'new' : r.state === 'hidden' ? 'done' : ''}>{STATE[r.state]}</i>
            </span>
            <div className="row">
              {r.state === 'shown' ? null : (
                <button type="button" className="btn" disabled={busy} onClick={() => void run(() => call('PATCH', `reviews/${r.id}`, { state: 'shown' }), 'It shows on the product page within a minute')}>
                  Show on site
                </button>
              )}
              {r.state === 'hidden' ? null : (
                <button type="button" className="btn" disabled={busy} onClick={() => void run(() => call('PATCH', `reviews/${r.id}`, { state: 'hidden' }), 'Hidden within a minute')}>
                  Hide
                </button>
              )}
              <button type="button" className="link" disabled={busy} onClick={() => setDoomed(r)}>
                Delete
              </button>
            </div>
          </article>
        ))}
        {rows.length ? null : <p className="none">No reviews yet. When you mark an order as done, its customer can write one from their order page.</p>}
      </div>
      {doomed ? (
        <Confirm
          title="Delete this review?"
          text="It cannot be brought back, and its customer can then write a new one."
          yes="Delete"
          onNo={() => setDoomed(null)}
          onYes={() => {
            const { id } = doomed;
            setDoomed(null);
            void run(() => call('DELETE', `reviews/${id}`), 'Deleted');
          }}
        />
      ) : null}
    </main>
  );
}
