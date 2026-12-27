import { isUuid, STATUSES, type Status } from '@/lib/orders/schema';
import { change, remove } from '@/lib/orders/store';
import { admin, body, json, problem } from '@/lib/shop/server/api';
import { clean } from '@/lib/shop/schema';
import { Invalid } from '@/lib/shop/server/errors';

type Ctx = { params: Promise<{ id: string }> };
const gone = (): Response => problem(404, 'This order was deleted. Reload the page.');

export const PATCH = admin<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { status, note } = await body(req, 8192);
  if (status !== undefined && !STATUSES.some(([k]) => k === status)) throw new Invalid('Status', 'Pick a status from the list.');
  if (note !== undefined && (typeof note !== 'string' || note.length > 2000)) throw new Invalid('Note', 'Keep the note under 2,000 characters.');
  if (!isUuid(id)) return gone();
  return (await change(id, { status: status as Status | undefined, note: typeof note === 'string' ? clean(note) : undefined })) ? json({ ok: true }) : gone();
});

export const DELETE = admin<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return isUuid(id) && (await remove(id)) ? json({ ok: true }) : gone();
});
