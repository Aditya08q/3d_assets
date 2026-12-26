import AdminHeader from '@/components/admin/AdminHeader';
import { requireAdmin } from '@/lib/shop/server/session';
import { status } from '@/lib/shop/server/store';

export default async function Panel({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();
  const { canSave } = await status();
  return (
    <>
      <AdminHeader />
      {canSave ? null : (
        <p className="notice warn">
          This host does not let the site save files, so changes here will not be kept. Set SHOP_DATA_DIR to a folder on a permanent disk.
        </p>
      )}
      {children}
    </>
  );
}
