import DetailsEditor from '@/components/admin/DetailsEditor';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest } from '@/lib/shop/server/store';

export default async function Details() {
  await requireAdmin();
  const { settings } = await readNewest();
  return <DetailsEditor settings={settings} />;
}
