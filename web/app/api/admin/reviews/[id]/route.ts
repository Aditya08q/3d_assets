import { isUuid } from '@/lib/orders/schema';
import { removeReview, setReview } from '@/lib/orders/reviews';
import { admin, body, json, problem } from '@/lib/shop/server/api';

type Ctx = { params: Promise<{ id: string }> };
const gone = (): Response => problem(404, 'This review was deleted. Reload the page.');

export const PATCH = admin<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { state } = await body(req, 1024);
  if (state !== 'shown' && state !== 'hidden') return problem(400, 'That request could not be read.');
  return isUuid(id) && (await setReview(id, state)) ? json({ ok: true }) : gone();
});
export const DELETE = admin<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return isUuid(id) && (await removeReview(id)) ? json({ ok: true }) : gone();
});
