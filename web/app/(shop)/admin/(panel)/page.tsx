import ProductTable, { type Row } from '@/components/admin/ProductTable';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest, status } from '@/lib/shop/server/store';

export default async function Products() {
  await requireAdmin();
  const [c, { undos }] = await Promise.all([readNewest(), status()]);
  const rows = c.items.map(({ id, name, line, cat, price, live, featured, photo, credit }): Row => ({
    id,
    name,
    line,
    cat,
    price,
    live,
    featured,
    photo,
    by: credit?.by,
  }));
  return <ProductTable rows={rows} cats={c.cats.map(({ id, name }) => ({ id, name }))} canUndo={undos > 0} />;
}
