import { after } from 'next/server';
import OrderList, { type Row } from '@/components/admin/OrderList';
import { mailer, sendAlerts } from '@/lib/orders/alerts';
import { STATUSES } from '@/lib/orders/schema';
import { list, PER_PAGE } from '@/lib/orders/store';
import { hasDatabase } from '@/lib/server/mode';
import { requireAdmin } from '@/lib/shop/server/session';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export default async function Orders({ searchParams }: Props) {
  await requireAdmin();
  if (!hasDatabase()) return null;
  const params = await searchParams;
  const get = (k: string): string => [params[k]].flat()[0] ?? '';
  const status = STATUSES.find(([k]) => k === get('status'))?.[0] ?? '';
  const q = get('q').trim().slice(0, 80);
  const page = Math.min(10_000, Math.max(1, Number.parseInt(get('page'), 10) || 1));
  const { rows, total, counts } = await list({ status, q, page });
  // A second chance for alerts that could not be sent when the order came in.
  after(sendAlerts);
  return (
    <OrderList
      key={`${status} ${q} ${page}`}
      rows={rows.map(({ created_at, ...r }): Row => ({ ...r, at: when.format(new Date(created_at)) }))}
      counts={counts}
      status={status}
      q={q}
      page={page}
      pages={Math.max(1, Math.ceil(total / PER_PAGE))}
      alertsOff={mailer() === 'off'}
    />
  );
}
