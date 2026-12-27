// The dummy payment page. It answers "not found" on a live site.
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import PretendPay from '@/components/shop/PretendPay';
import { isUuid } from '@/lib/orders/schema';
import { toPay } from '@/lib/orders/store';
import { testMode } from '@/lib/server/mode';

export const metadata: Metadata = { title: 'Test payment', robots: { index: false, follow: false } };

export default async function Pay({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const order = testMode() && isUuid(id) ? await toPay(id) : null;
  if (!order) notFound();
  return (
    <main className="lost">
      <span className="eyebrow">Test payment</span>
      <PretendPay id={id} reference={order.ref} total={order.total} payment={order.payment} />
    </main>
  );
}
