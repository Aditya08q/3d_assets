import { admin, json, problem } from '@/lib/shop/server/api';
import { undo } from '@/lib/shop/server/store';

export const POST = admin(async () => ((await undo()) ? json({ ok: true }) : problem(409, 'There is nothing to undo.')));
