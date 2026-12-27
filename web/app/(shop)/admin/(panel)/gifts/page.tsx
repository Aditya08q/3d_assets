import GiftPages from '@/components/admin/GiftPages';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest } from '@/lib/shop/server/store';

export default async function Gifts() {
  await requireAdmin();
  const c = await readNewest();
  return <GiftPages occasions={c.occasions} products={c.items.map(({ id, name, live }) => ({ id, name: live ? name : `${name} (hidden)` }))} />;
}
