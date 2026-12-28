import ReviewList from '@/components/admin/ReviewList';
import { allReviews } from '@/lib/orders/reviews';
import { hasDatabase } from '@/lib/server/mode';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest } from '@/lib/shop/server/store';

const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

export default async function Reviews() {
  await requireAdmin();
  if (!hasDatabase()) return null;
  const [rows, { items }] = await Promise.all([allReviews(), readNewest()]);
  const names = new Map(items.map((p) => [p.id, p.name]));
  return <ReviewList rows={rows.map(({ created_at, ...r }) => ({ ...r, product: names.get(r.product) ?? r.product, at: when.format(new Date(created_at)) }))} />;
}
