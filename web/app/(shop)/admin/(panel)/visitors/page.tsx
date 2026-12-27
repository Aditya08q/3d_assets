import Link from 'next/link';
import DayBars from '@/components/admin/DayBars';
import { hasDatabase } from '@/lib/server/mode';
import { stats } from '@/lib/server/visits';
import { requireAdmin } from '@/lib/shop/server/session';
import { readNewest } from '@/lib/shop/server/store';

const SPANS = [7, 30, 90] as const;
const n = new Intl.NumberFormat('en-IN');
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Visitors({ searchParams }: Props) {
  await requireAdmin();
  if (!hasDatabase()) return null;
  const asked = Number([(await searchParams).days].flat()[0]);
  const days = SPANS.find((s) => s === asked) ?? 30;
  const [s, { items }] = await Promise.all([stats(days), readNewest()]);
  const total = (k: 'visits' | 'pages' | 'orders'): number => s.days.reduce((a, d) => a + d[k], 0);
  const names = new Map(items.map((p) => [`/shop/${p.id}`, p.name]));
  const nameOf = (path: string): string => names.get(path) ?? ({ '/': 'Main site', '/shop': 'Shop home', '/order': 'Order pages' } as Record<string, string>)[path] ?? path;
  const tiles: [string, number][] = [
    ['Visits', total('visits')],
    ['Pages opened', total('pages')],
    ['Added to a cart', s.steps.cart ?? 0],
    ['Started checkout', s.steps.checkout ?? 0],
    ['Orders', total('orders')],
  ];
  const table = (title: string, rows: [string, number][], none: string) => (
    <section className="block">
      <h2>{title}</h2>
      {rows.length ? (
        <table>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{n.format(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>{none}</p>
      )}
    </section>
  );
  return (
    <main className="panel">
      <div className="ahead">
        <div>
          <span className="eyebrow">Shop</span>
          <h1>Visitors</h1>
          <p>Counted without cookies and without knowing who anyone is. Visitors who ask not to be tracked are left out, so real numbers are a little higher.</p>
        </div>
        <nav className="seg chips" aria-label="Period">
          {SPANS.map((d) => (
            <Link key={d} href={`/admin/visitors?days=${d}`} prefetch={false} aria-current={d === days ? 'page' : undefined}>
              {`${d} days`}
            </Link>
          ))}
        </nav>
      </div>
      <dl className="tiles">
        {tiles.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{n.format(v)}</dd>
          </div>
        ))}
      </dl>
      <section className="block">
        <h2>Visits each day</h2>
        <DayBars days={s.days} />
      </section>
      <div className="two">
        {table(
          'Pages opened most',
          s.pages.map(([k, v]) => [nameOf(k), v]),
          'No pages opened yet.',
        )}
        {table(
          'Where visits came from',
          s.sources.map(([k, v]) => [k === 'direct' ? 'Typed the address, or an app' : k, v]),
          'No visits yet.',
        )}
      </div>
    </main>
  );
}
