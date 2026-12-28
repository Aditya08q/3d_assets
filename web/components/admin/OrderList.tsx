'use client';

// Orders from the shop and enquiries from the contact form, newest first.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/shop/Icon';
import type { FileInfo } from '@/lib/orders/files';
import type { MailKind } from '@/lib/orders/mails';
import { STATUSES, type Status } from '@/lib/orders/schema';
import type { Saved } from '@/lib/orders/store';
import { inr } from '@/lib/shop/price';
import { call, message } from './call';
import Confirm from './Confirm';

export type Mail = { kind: MailKind; state: 'waiting' | 'sent' | 'test'; subject: string; text: string };
export type Row = Omit<Saved, 'created_at'> & { at: string; files: FileInfo[]; mails: Mail[] };
type Props = { rows: Row[]; counts: Record<string, number>; status: Status | ''; q: string; page: number; pages: number; alertsOff: boolean; payNote?: string };

const PAID: Record<Row['payment'], string> = {
  none: 'Not paid online',
  waiting: 'Not paid yet',
  paid: 'Paid online',
  test_waiting: 'Test payment not finished',
  test_paid: 'Test payment only, no money received',
  test_failed: 'Test payment failed',
};
const MAIL: Record<MailKind, string> = { placed: 'Order received', paid: 'Payment received', sent: 'On its way', cancelled: 'Cancelled' };
const MAIL_STATE = { waiting: 'waiting to be sent', sent: 'sent', test: 'test, not sent' } as const;
const size = (n: number): string => (n < 1e6 ? `${Math.ceil(n / 1000)} KB` : `${(n / 1e6).toFixed(1)} MB`);

function Note({ row, save }: { row: Row; save: (note: string) => void }) {
  const [v, setV] = useState(row.note);
  return (
    <label>
      Your note (customers never see it)
      <textarea rows={2} maxLength={2000} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== row.note && save(v)} />
    </label>
  );
}

type Parcel = { status?: Status; courier: string; tracking: string; tracking_url: string };
/** What the customer sees on their order page, and in the email about their parcel. */
function Parcel({ row, busy, save }: { row: Row; busy: boolean; save: (p: Parcel) => void }) {
  const gone = row.status === 'sent' || row.status === 'done';
  return (
    <form
      className="parcel"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string): string => String(f.get(k) ?? '');
        save({ courier: get('courier'), tracking: get('tracking'), tracking_url: get('tracking_url'), ...(gone ? {} : { status: 'sent' }) });
      }}
    >
      <label>
        Courier
        <input name="courier" defaultValue={row.courier} maxLength={60} />
      </label>
      <label>
        Tracking number
        <input name="tracking" defaultValue={row.tracking} maxLength={60} />
      </label>
      <label>
        Tracking link (optional)
        <input name="tracking_url" type="url" defaultValue={row.tracking_url} maxLength={400} placeholder="https://" />
      </label>
      <button type="submit" className="btn" disabled={busy}>
        {gone ? 'Save parcel details' : 'Mark as sent'}
      </button>
    </form>
  );
}

export default function OrderList({ rows, counts, status, q, page, pages, alertsOff, payNote }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [doomed, setDoomed] = useState<Row | null>(null);
  const link = (to: { status?: string; page?: number }): string => {
    const p = new URLSearchParams();
    const s = to.status ?? status;
    if (s) p.set('status', s);
    if (q) p.set('q', q);
    if (to.page && to.page > 1) p.set('page', String(to.page));
    return `/admin/orders${p.size ? `?${p}` : ''}`;
  };
  const run = async (job: () => Promise<unknown>, done: string): Promise<void> => {
    setBusy(true);
    try {
      await job();
      setNote({ text: done });
      router.refresh();
    } catch (e) {
      setNote({ text: message(e), bad: true });
    } finally {
      setBusy(false);
    }
  };
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <main className="panel">
      <div className="ahead">
        <div>
          <span className="eyebrow">Inbox</span>
          <h1>Orders and enquiries</h1>
          <p>{`${all} in total, ${counts.new ?? 0} new`}</p>
        </div>
      </div>
      {alertsOff ? <p className="notice warn">Email alerts are not set up, so check this page for new orders. Setup is in docs/backend.md.</p> : null}
      {payNote ? <p className="notice warn">{payNote}</p> : null}
      <div className="abar2">
        <form className="find" action="/admin/orders" role="search">
          <Icon name="search" />
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <input type="search" name="q" placeholder="Name, phone or reference" aria-label="Search orders" defaultValue={q} maxLength={80} />
        </form>
        <nav className="seg chips" aria-label="Show">
          <Link href={link({ status: '' })} prefetch={false} aria-current={status ? undefined : 'page'}>
            All
          </Link>
          {STATUSES.map(([k, n]) => (
            <Link key={k} href={link({ status: k })} prefetch={false} aria-current={status === k ? 'page' : undefined}>
              {`${n} ${counts[k] ?? 0}`}
            </Link>
          ))}
        </nav>
      </div>

      <div className="rows" aria-busy={busy}>
        {rows.map((r) => (
          <details className="order" key={r.id}>
            <summary>
              <span>
                <b>{r.name}</b>
                <small>{`${r.ref}, ${r.at}`}</small>
              </span>
              <span className="tags">
                {r.test ? <i className="test">TEST</i> : null}
                <i className={r.status}>{STATUSES.find(([k]) => k === r.status)?.[1]}</i>
              </span>
              <strong>{r.kind === 'order' ? inr(r.total) : r.service}</strong>
            </summary>
            <div className="obody">
              <dl>
                {r.phone ? (
                  <div>
                    <dt>Phone</dt>
                    <dd>
                      <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}>{r.phone}</a>
                    </dd>
                  </div>
                ) : null}
                {r.email ? (
                  <div>
                    <dt>Email</dt>
                    <dd>
                      <a href={`mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent(r.ref)}`}>{r.email}</a>
                    </dd>
                  </div>
                ) : null}
                {r.address ? (
                  <div>
                    <dt>Deliver to</dt>
                    <dd className="pre">{r.pin ? `${r.address}\nPIN ${r.pin}` : r.address}</dd>
                  </div>
                ) : null}
                {r.timeline ? (
                  <div>
                    <dt>Timeline</dt>
                    <dd>{r.timeline}</dd>
                  </div>
                ) : null}
                {r.lines.length ? (
                  <div>
                    <dt>To print</dt>
                    <dd>
                      <ul>
                        {r.lines.map((l, i) => (
                          <li key={i}>
                            <b>{`${l.qty} × ${l.name}`}</b>
                            {l.what ? `, ${l.what}` : ''}
                            {`, ${inr(l.each)} each`}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ) : null}
                {r.files.length ? (
                  <div>
                    <dt>Files</dt>
                    <dd>
                      <ul>
                        {r.files.map((f) => (
                          <li key={f.id}>
                            <a href={`/api/admin/files/${f.id}`} download={f.name}>
                              {f.name}
                            </a>
                            {`, ${size(f.size)}`}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ) : null}
                {r.gifted ? (
                  <div>
                    <dt>Gift wrap</dt>
                    <dd className="pre">{r.gift_note ? `Yes. Card: ${r.gift_note}` : 'Yes, no card message'}</dd>
                  </div>
                ) : null}
                {r.message ? (
                  <div>
                    <dt>Message</dt>
                    <dd className="pre">{r.message}</dd>
                  </div>
                ) : null}
                {r.kind === 'order' ? (
                  <div>
                    <dt>Payment</dt>
                    <dd>
                      {PAID[r.payment]}
                      {r.payment === 'paid' && r.status === 'cancelled' ? '. Refund it in your Razorpay dashboard.' : ''}
                      <br />
                      {[
                        `Products ${inr(r.lines.reduce((n, l) => n + l.each * l.qty, 0))}`,
                        r.discount && `coupon ${r.coupon} −${inr(r.discount)}`,
                        r.wrap && `gift wrap ${inr(r.wrap)}`,
                        `delivery ${inr(r.delivery)}`,
                        `total ${inr(r.total)}`,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                ) : null}
                {r.kind === 'order' ? (
                  <div>
                    <dt>Customer sees</dt>
                    <dd>
                      <a href={`/order/${r.token}`} target="_blank" rel="noopener noreferrer">
                        Their order page
                      </a>
                      {r.mails.map((m) => (
                        <details key={m.kind} className="mail">
                          <summary>{`Email: ${MAIL[m.kind]} (${MAIL_STATE[m.state]})`}</summary>
                          <b>{m.subject}</b>
                          <p className="pre">{m.text}</p>
                        </details>
                      ))}
                      {r.email ? null : <p>No email address, so they get no order emails.</p>}
                    </dd>
                  </div>
                ) : null}
              </dl>
              <div className="oacts">
                <label>
                  Status
                  <select
                    value={r.status}
                    disabled={busy}
                    onChange={(e) => {
                      const to = e.target.value;
                      void run(() => call('PATCH', `orders/${r.id}`, { status: to }), `${r.ref} updated`);
                    }}
                  >
                    {STATUSES.map(([k, n]) => (
                      <option key={k} value={k}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                {r.kind === 'order' && r.status !== 'cancelled' ? (
                  <Parcel
                    key={`${r.status}${r.courier}${r.tracking}${r.tracking_url}`}
                    row={r}
                    busy={busy}
                    save={(p) => void run(() => call('PATCH', `orders/${r.id}`, p), p.status ? `${r.ref} marked as sent` : 'Parcel details saved')}
                  />
                ) : null}
                <Note key={r.note} row={r} save={(text) => void run(() => call('PATCH', `orders/${r.id}`, { note: text }), 'Note saved')} />
                <button type="button" className="link" disabled={busy} onClick={() => setDoomed(r)}>
                  Delete for good
                </button>
              </div>
            </div>
          </details>
        ))}
        {rows.length ? null : <p className="none">{q || status ? 'Nothing matches that.' : 'Nothing yet. Orders and enquiries from the site appear here.'}</p>}
      </div>
      {pages > 1 ? (
        <div className="more">
          <p>{`Page ${page} of ${pages}`}</p>
          <div className="row">
            {page > 1 ? (
              <Link className="btn" href={link({ page: page - 1 })} prefetch={false}>
                Newer
              </Link>
            ) : null}
            {page < pages ? (
              <Link className="btn" href={link({ page: page + 1 })} prefetch={false}>
                Older
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
      {doomed ? (
        <Confirm
          title={`Delete ${doomed.ref}?`}
          text="This removes the customer’s details for good. It cannot be undone."
          yes="Delete"
          onNo={() => setDoomed(null)}
          onYes={() => {
            const r = doomed;
            setDoomed(null);
            void run(() => call('DELETE', `orders/${r.id}`), `${r.ref} deleted`);
          }}
        />
      ) : null}
      <p className={`toast${note.text ? ' on' : ''}${note.bad ? ' bad' : ''}`} role="status" key={note.text} onAnimationEnd={() => setNote({ text: '' })}>
        {note.text}
      </p>
    </main>
  );
}
