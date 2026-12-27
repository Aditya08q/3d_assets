import CategoryEditor from '@/components/admin/CategoryEditor';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest } from '@/lib/shop/server/store';

export default async function Categories() {
  await requireAdmin();
  const c = await readNewest();
  const cats = c.cats.map((k) => ({ ...k, products: c.items.filter((p) => p.cat === k.id).map(({ id, name }) => ({ id, name })) }));
  return <CategoryEditor cats={cats} settings={c.settings} />;
}
