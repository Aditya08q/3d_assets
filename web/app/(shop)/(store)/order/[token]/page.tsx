// A customer's own order page. Its address is secret, and it still shows no name,
// phone number or address, in case someone forwards the link.
import type { Metadata } from 'next';
import { after } from 'next/server';
import { notFound } from 'next/navigation';
import Icon from '@/components/shop/Icon';
import PayNow from '@/components/shop/PayNow';
import ReviewForm from '@/components/shop/ReviewForm';
import WhatsApp from '@/components/shop/WhatsApp';
import { sendMails } from '@/lib/orders/mails';
import { checkPayment, till } from '@/lib/orders/pay';
import { reviewed } from '@/lib/orders/reviews';
import { isUuid, type Payment } from '@/lib/orders/schema';
import { type Mine, mine } from '@/lib/orders/store';
import { hasDatabase } from '@/lib/server/mode';
import { inr } from '@/lib/shop/price';
import { read } from '@/lib/shop/server/store';
import { making, travelling } from '@/lib/shop/total';

export const metadata: Metadata = { title: 'Your order', robots: { index: false, follow: false }, referrer: 'same-origin' };

const PAID: Record<Payment, string> = {
  none: 'We will contact you about payment',
  waiting: 'Not paid yet',
  paid: 'Paid',
  test_waiting: 'Test payment not finished',
  test_paid: 'Test payment only, no money moved',
  test_failed: 'Test payment failed',
};
const STEPS = [
  ['new', 'Received'],
  ['doing', 'Printing'],
  ['sent', 'On its way'],
  ['done', 'Delivered'],
] as const;
const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' });

function headline(o: Mine, owed: boolean): string {
  if (o.status === 'cancelled') return 'Order cancelled';
  if (o.status === 'done') return 'Delivered';
  if (o.status === 'sent') return 'On its way';
  if (owed) return 'One step left: payment';
  return o.status === 'doing' ? 'We are printing it' : 'We have your order';
}

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!hasDatabase() || !isUuid(token)) notFound();
  await checkPayment(token).catch((e: unknown) => console.error('payment not checked:', e instanceof Error ? e.message : 'unknown error'));
  after(sendMails);
  const o = await mine(token);
  if (!o) notFound();
  const { settings: s } = await read();
  const owed = o.status !== 'cancelled' && ['waiting', 'test_waiting', 'test_failed'].includes(o.payment);
  const at = STEPS.findIndex(([k]) => k === o.status);
  const had = o.status === 'done' ? await reviewed(o.id) : [];
  const items = o.lines.reduce((n, l) => n + l.each * l.qty, 0);
  const paid = o.payment === 'paid' || o.payment === 'test_paid';
  return (
    <main className="lost prose order-page">
      <span className="eyebrow">{`Order ${o.ref}, ${when.format(new Date(o.created_at))}`}</span>
      <h1>{headline(o, owed)}</h1>
      {o.test ? <p className="draft">This is a test order. Nothing was sold and nobody was charged.</p> : null}
      {o.status === 'cancelled' ? (
        <p>{paid ? 'It will not be printed. We send your payment back the way you paid.' : 'It will not be printed, and there is nothing to pay.'}</p>
      ) : (
        <ol className="steps">
          {STEPS.map(([k, n], i) => (
            <li key={k} className={i <= at ? 'on' : ''} aria-current={i === at ? 'step' : undefined}>
              <i>{i <= at ? <Icon name="check" /> : null}</i>
              {n}
            </li>
          ))}
        </ol>
      )}
      {owed ? (
        till() === 'dummy' ? (
          <a className="btn hot" href={`/pay/${o.id}`}>
            {`Pay ${inr(o.total)}`}
          </a>
        ) : till() === 'razorpay' ? (
          <PayNow token={token} label={`Pay ${inr(o.total)}`} />
        ) : (
          <p>We will contact you about payment.</p>
        )
      ) : null}
      {o.status === 'sent' || (o.status === 'done' && (o.courier || o.tracking)) ? (
        <>
          <h2>Your parcel</h2>
          <p>{[o.courier || 'With the courier', o.tracking && `tracking number ${o.tracking}`].filter(Boolean).join(', ')}</p>
          {o.tracking_url ? (
            <a className="btn" href={o.tracking_url} target="_blank" rel="noopener noreferrer">
              Follow it on the courier’s site
            </a>
          ) : null}
        </>
      ) : null}
      {o.status === 'new' || o.status === 'doing' ? <p>{`Printing takes ${making(s.delivery)}, then the courier takes ${travelling(s.delivery)}. Keep this page: it always shows where your order is.`}</p> : null}
      <h2>What you ordered</h2>
      <dl>
        {o.lines.map((l, i) => (
          <div key={i}>
            <dt>{inr(l.each * l.qty)}</dt>
            <dd>{`${l.qty} × ${l.name}${l.what ? `, ${l.what}` : ''}`}</dd>
          </div>
        ))}
        {o.discount ? (
          <div>
            <dt>{`−${inr(o.discount)}`}</dt>
            <dd>{`Coupon ${o.coupon}`}</dd>
          </div>
        ) : null}
        {o.gifted ? (
          <div>
            <dt>{o.wrap ? inr(o.wrap) : 'Free'}</dt>
            <dd>Gift wrap</dd>
          </div>
        ) : null}
        {items ? (
          <div>
            <dt>{o.delivery ? inr(o.delivery) : 'Free'}</dt>
            <dd>Delivery</dd>
          </div>
        ) : null}
        <div>
          <dt>{inr(o.total)}</dt>
          <dd>{`Total. ${PAID[o.payment]}.`}</dd>
        </div>
      </dl>
      {o.status === 'done' ? <ReviewForm token={token} products={[...new Map(o.lines.map((l) => [l.id, l.name]))].map(([id, name]) => ({ id, name, done: had.includes(id) }))} /> : null}
      <div className="row">
        <WhatsApp number={s.business.whatsapp} text={`Hello, I have a question about my order ${o.ref}.`} label="Ask about this order" />
        <a className="btn" href="/contact">
          Contact
        </a>
        <a className="btn" href="/refunds">
          Returns and refunds
        </a>
      </div>
    </main>
  );
}
