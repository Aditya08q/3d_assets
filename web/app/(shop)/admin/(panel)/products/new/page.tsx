import ProductEditor from '@/components/admin/ProductEditor';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest } from '@/lib/shop/server/store';

/** A blank product, or a copy of one (?from=id). */
export default async function NewProduct({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  await requireAdmin();
  const { from } = await searchParams;
  const c = await readNewest();
  const source = c.items.find((p) => p.id === from);
  return <ProductEditor key={from ?? 'new'} cats={c.cats} start={source ? { ...source, name: `${source.name} copy`, live: false } : null} />;
}
