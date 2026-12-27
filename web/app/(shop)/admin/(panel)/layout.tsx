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
          There is no database yet, so nothing can be saved here and the site takes no orders. Setup is in docs/backend.md.
        </p>
      )}
      {children}
    </>
  );
}
