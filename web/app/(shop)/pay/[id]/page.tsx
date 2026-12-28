// The dummy payment page. It answers "not found" on a live site.
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import PretendPay from '@/components/shop/PretendPay';
import { isUuid } from '@/lib/orders/schema';
import { till } from '@/lib/orders/pay';
import { toPay } from '@/lib/orders/store';

export const metadata: Metadata = { title: 'Test payment', robots: { index: false, follow: false } };

export default async function Pay({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const order = till() === 'dummy' && isUuid(id) ? await toPay(id) : null;
  if (!order) notFound();
  return (
    <main className="lost">
      <span className="eyebrow">Test payment</span>
      <PretendPay id={id} reference={order.ref} total={order.total} payment={order.payment} track={`/order/${order.token}`} />
    </main>
  );
}
