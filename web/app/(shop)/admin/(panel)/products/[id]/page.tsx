import { notFound } from 'next/navigation';
import ProductEditor from '@/components/admin/ProductEditor';
import { requireAdmin } from '@/lib/shop/server/session';
import { read } from '@/lib/shop/server/store';

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const c = await read();
  const p = c.items.find((x) => x.id === id);
  if (!p) notFound();
  return <ProductEditor key={`${id}${p.updatedAt}`} cats={c.cats} start={p} id={id} />;
}
