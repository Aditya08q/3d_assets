import { after } from 'next/server';
import { isUuid, STATUSES, type Status } from '@/lib/orders/schema';
import { sendMails } from '@/lib/orders/mails';
import { closePayment } from '@/lib/orders/pay';
import { type Change, change, remove } from '@/lib/orders/store';
import { admin, body, json, problem } from '@/lib/shop/server/api';
import { clean } from '@/lib/shop/schema';
import { Invalid } from '@/lib/shop/server/errors';

type Ctx = { params: Promise<{ id: string }> };
const gone = (): Response => problem(404, 'This order was deleted. Reload the page.');

/** The change itself stands even if the payment company cannot be reached. */
const stopPaying = (id: string): Promise<void> => closePayment(id).catch((e: unknown) => console.error('payment link not closed:', e instanceof Error ? e.message : 'unknown error'));

export const PATCH = admin<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { status, note, courier, tracking, tracking_url: url } = await body(req, 8192);
  if (status !== undefined && !STATUSES.some(([k]) => k === status)) throw new Invalid('Status', 'Pick a status from the list.');
  if (note !== undefined && (typeof note !== 'string' || note.length > 2000)) throw new Invalid('Note', 'Keep the note under 2,000 characters.');
  const short = (v: unknown, field: string, max: number): string | undefined => {
    if (v === undefined) return undefined;
    if (typeof v !== 'string' || v.length > max) throw new Invalid(field, `Keep the ${field.toLowerCase()} under ${max} characters.`);
    return clean(v.replace(/\s+/g, ' '));
  };
  const link = short(url, 'Tracking link', 400);
  if (link && !(URL.canParse(link) && new URL(link).protocol === 'https:')) throw new Invalid('Tracking link', 'The tracking link must start with https://');
  if (!isUuid(id)) return gone();
  const to: Change = {
    status: status as Status | undefined,
    note: typeof note === 'string' ? clean(note) : undefined,
    courier: short(courier, 'Courier', 60),
    tracking: short(tracking, 'Tracking number', 60),
    tracking_url: link,
  };
  if (!(await change(id, to))) return gone();
  if (status === 'cancelled') await stopPaying(id);
  after(sendMails);
  return json({ ok: true });
});

export const DELETE = admin<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  if (isUuid(id)) await stopPaying(id);
  return isUuid(id) && (await remove(id)) ? json({ ok: true }) : gone();
});
