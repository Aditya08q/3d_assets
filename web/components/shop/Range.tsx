'use client';

// The filterable grid. The first page is rendered on the server from the address
// (/shop?cat=lamps&sort=low), so every view can be linked; more pages are fetched.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FOUND, type Page, type Query, SORTS } from '@/lib/shop/query';
import ProductCard from './ProductCard';

type Props = { query: Query; first: Page; cats: { id: string; name: string }[]; hasFound: boolean };

function address(q: Partial<Query>): string {
  const p = new URLSearchParams();
  if (q.cat) p.set('cat', q.cat);
  if (q.q) p.set('q', q.q);
  if (q.sort && q.sort !== 'top') p.set('sort', q.sort);
  return p.size ? `?${p}` : '';
}

export default function Range({ query, first, cats, hasFound }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(first.items);
  const [page, setPage] = useState(first.page);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const chips = [{ id: '', name: 'All' }, ...(hasFound ? [{ id: FOUND, name: 'Ready-made designs' }] : []), ...cats];
  const plain = !query.cat && !query.q && query.sort === 'top';
  const title = query.q ? `Results for “${query.q}”` : query.cat ? (chips.find((c) => c.id === query.cat)?.name ?? 'Shop') : 'The whole range';
  const last = page >= first.pages;

  // Typing in the search box brings the results into view.
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (query.q && document.activeElement?.closest('.find')) box.current?.scrollIntoView({ block: 'start' });
  }, [query.q]);

  const more = async (): Promise<void> => {
    setState('busy');
    try {
      const a = address(query);
      const r = await fetch(`/api/shop/products${a}${a ? '&' : '?'}page=${page + 1}`);
      if (!r.ok) throw new Error(String(r.status));
      const next = (await r.json()) as Page;
      setItems((l) => [...l, ...next.items.filter((p) => !l.some((x) => x.id === p.id))]);
      setPage(next.page);
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <section className="shop" id="shop" ref={box}>
      <div className="bar">
        <div>
          <span className="eyebrow">Shop</span>
          <h2>{title}</h2>
        </div>
        <div className="chips" role="group" aria-label="Filter">
          {chips.map((c) => (
            <Link
              key={c.id}
              href={`/shop${address({ cat: c.id, sort: query.sort })}`}
              scroll={false}
              aria-current={!query.q && query.cat === c.id ? 'true' : undefined}
            >
              {c.name}
            </Link>
          ))}
        </div>
        <label className="sort">
          Sort
          <select
            value={query.sort}
            onChange={(e) => router.replace(`/shop${address({ ...query, sort: e.target.value as Query['sort'] })}`, { scroll: false })}
          >
            {SORTS.map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} big={plain} />
        ))}
        {plain && last ? (
          <a className="ask" href="#ask">
            <b>Can’t find it? Ask for it.</b>
            <span>Spare parts, bulk gifts and your own designs</span>
          </a>
        ) : null}
      </div>
      {first.total ? (
        <div className="more">
          <p>{`Showing ${items.length} of ${first.total}`}</p>
          {last ? null : (
            <button type="button" className="btn" disabled={state === 'busy'} onClick={() => void more()}>
              {state === 'busy' ? 'Loading…' : 'Show more'}
            </button>
          )}
          {state === 'failed' ? <p role="alert">Those could not be loaded. Check your connection and try again.</p> : null}
        </div>
      ) : (
        <p className="none">Nothing matches that yet. Try “lamp”, “name” or “planter”.</p>
      )}
    </section>
  );
}
