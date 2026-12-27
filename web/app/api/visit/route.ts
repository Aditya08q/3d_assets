// Counts a page view or a step towards an order. The page says only where it is
// and which site led there; no cookie, id or address is kept (lib/server/visits.ts).
import { hasDatabase } from '@/lib/server/mode';
import { caller } from '@/lib/server/limits';
import { count, tooMany } from '@/lib/server/visits';
import { answer, body, problem, sameOrigin } from '@/lib/shop/server/api';
import { read } from '@/lib/shop/server/store';

const PAGES = new Set(['/', '/shop', '/contact', '/shipping', '/refunds', '/terms', '/privacy', '/track']);
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i;

/** Only names the site knows are counted, so nobody can fill the table with their own. */
async function pageName(path: unknown): Promise<string | null> {
  if (typeof path !== 'string') return null;
  if (PAGES.has(path)) return path;
  const [, area, id, more] = path.split('/');
  if (more !== undefined || !id) return null;
  // An order page's address is private to its customer.
  if (area === 'order') return '/order';
  const c = await read();
  if (area === 'shop') return c.items.some((p) => p.live && p.id === id) ? path : null;
  if (area === 'gifts') return c.occasions.some((o) => o.live && o.id === id) ? path : null;
  return null;
}
const sourceName = (v: unknown): string => (typeof v === 'string' && /^[a-z0-9.-]{3,80}$/.test(v) ? v.replace(/^www\./, '') : 'direct');

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from our website.');
    const o = await body(req, 1024);
    const done = new Response(null, { status: 204 });
    if (!hasDatabase() || BOT.test(req.headers.get('user-agent') ?? '') || tooMany(caller(req))) return done;
    if (o.step === 'cart' || o.step === 'checkout') count('step', o.step);
    const page = await pageName(o.path);
    if (page) {
      count('page', page);
      if (o.first === true) {
        count('visit', 'all');
        count('source', sourceName(o.from));
      }
    }
    return done;
  });
}
