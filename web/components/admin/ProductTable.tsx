'use client';

// The list of everything in the catalog: find, show or hide, reprice, reorder,
// copy and delete, one at a time or for every ticked row.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useMemo, useState } from 'react';
import Icon from '@/components/shop/Icon';
import type { Product } from '@/lib/shop/types';
import { call, message } from './call';
import Confirm from './Confirm';

export type Row = Pick<Product, 'id' | 'name' | 'line' | 'cat' | 'price' | 'live' | 'featured' | 'photo'> & { by?: string };
type Props = { rows: Row[]; cats: { id: string; name: string }[]; canUndo: boolean };
const STEP = 50;

function Price({ row, save }: { row: Row; save: (n: number) => void }) {
  const [v, setV] = useState(String(row.price));
  const commit = (): void => {
    const n = Math.round(Number(v));
    if (!Number.isFinite(n) || n < 1) setV(String(row.price));
    else if (n !== row.price) save(n);
  };
  return (
    <label className="rupee">
      <span aria-hidden="true">₹</span>
      <input
        inputMode="numeric"
        aria-label={`Price of ${row.name}`}
        value={v}
        maxLength={7}
        onChange={(e) => setV(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') setV(String(row.price));
        }}
      />
    </label>
  );
}

export default function ProductTable({ rows, cats, canUndo }: Props) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [show, setShow] = useState<'all' | 'live' | 'hidden' | 'featured'>('all');
  const [limit, setLimit] = useState(STEP);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [percent, setPercent] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [doomed, setDoomed] = useState<Row[]>([]);
  const find = useDeferredValue(q);

  const names = useMemo(() => new Map(cats.map((c) => [c.id, c.name])), [cats]);
  const list = useMemo(() => {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (cat && r.cat !== cat) return false;
      if ((show === 'live' && !r.live) || (show === 'hidden' && r.live) || (show === 'featured' && !r.featured)) return false;
      const hay = `${r.name} ${r.line} ${r.by ?? ''} ${names.get(r.cat) ?? ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [rows, find, cat, show, names]);
  const seen = list.slice(0, limit);
  const picked = rows.filter((r) => ticked.has(r.id));
  const live = rows.filter((r) => r.live).length;
  const filtered = Boolean(find || cat || show !== 'all');

  const run = async (job: () => Promise<unknown>, done: string): Promise<void> => {
    setBusy(true);
    try {
      await job();
      setNote({ text: done });
      router.refresh();
    } catch (e) {
      setNote({ text: message(e), bad: true });
    } finally {
      setBusy(false);
    }
  };
  const change = (l: Row[], action: string, done: string, value?: number): Promise<void> =>
    run(() => call('PATCH', 'products', { ids: l.map((r) => r.id), action, value }), done);
  /** Swap places with the row above or below, as the list is filtered now. */
  const shift = (r: Row, by: -1 | 1): void => {
    const other = list[list.indexOf(r) + by];
    if (other) void change([r], 'move', `${r.name} moved ${by < 0 ? 'up' : 'down'}`, rows.indexOf(other));
  };
  const tick = (ids: string[], on: boolean): void =>
    setTicked((t) => {
      const n = new Set(t);
      for (const id of ids)
        if (on) n.add(id);
        else n.delete(id);
      return n;
    });
  const count = (l: Row[]): string => (l.length === 1 ? l[0].name : `${l.length} products`);

  return (
    <main className="panel">
      <div className="ahead">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Products</h1>
          <p>{`${rows.length} in the catalog, ${live} showing in the shop, ${rows.length - live} hidden`}</p>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={!canUndo || busy} onClick={() => void run(() => call('POST', 'undo'), 'Last change undone')}>
            <Icon name="undo" />
            Undo last change
          </button>
          <Link className="btn hot" href="/admin/products/new">
            <Icon name="plus" />
            Add product
          </Link>
        </div>
      </div>

      <div className="abar2">
        <label className="find">
          <Icon name="search" />
          <input type="search" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Every category</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="seg" role="group" aria-label="Show">
          {(
            [
              ['all', 'All'],
              ['live', 'In shop'],
              ['hidden', 'Hidden'],
              ['featured', 'Featured'],
            ] as const
          ).map(([k, n]) => (
            <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}>
              {n}
            </button>
          ))}
        </div>
      </div>

      {picked.length ? (
        <div className="bulk" role="group" aria-label="Change ticked products">
          <b>{`${picked.length} ticked`}</b>
          <button type="button" disabled={busy} onClick={() => void change(picked, 'show', `${count(picked)} now in the shop`)}>
            Show
          </button>
          <button type="button" disabled={busy} onClick={() => void change(picked, 'hide', `${count(picked)} hidden`)}>
            Hide
          </button>
          <button type="button" disabled={busy} onClick={() => void change(picked, 'feature', `${count(picked)} featured`)}>
            Feature
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(percent);
              if (!percent || !Number.isFinite(n)) return;
              void change(picked, 'percent', `Prices ${n < 0 ? 'down' : 'up'} ${Math.abs(n)}% for ${count(picked)}`, n);
              setPercent('');
            }}
          >
            <label>
              Price
              <input
                inputMode="decimal"
                placeholder="+10 or -10"
                value={percent}
                maxLength={6}
                onChange={(e) => setPercent(e.target.value.replace(/[^\d.+-]/g, ''))}
              />
              %
            </label>
            <button type="submit" disabled={busy || !percent}>
              Apply
            </button>
          </form>
          <button type="button" className="danger" disabled={busy} onClick={() => setDoomed(picked)}>
            Delete
          </button>
          <button type="button" className="quiet" onClick={() => setTicked(new Set())}>
            Clear
          </button>
        </div>
      ) : null}

      <div className="rows" aria-busy={busy}>
        <div className="arow head">
          <input
            type="checkbox"
            aria-label="Tick every product in this list"
            checked={list.length > 0 && list.every((r) => ticked.has(r.id))}
            onChange={(e) =>
              tick(
                list.map((r) => r.id),
                e.target.checked,
              )
            }
          />
          <span className="wide">Product</span>
          <span>Category</span>
          <span>Price</span>
          <span>In shop</span>
          <span>Featured</span>
          <span>Order and more</span>
        </div>
        {seen.map((r) => (
          <div className={r.live ? 'arow' : 'arow off'} key={r.id}>
            <input type="checkbox" aria-label={`Tick ${r.name}`} checked={ticked.has(r.id)} onChange={(e) => tick([r.id], e.target.checked)} />
            <Link className="what" href={`/admin/products/${r.id}`}>
              <img src={r.photo} alt="" loading="lazy" width={56} height={67} />
              <span>
                <b>{r.name}</b>
                <small>{r.by ? `Design by ${r.by}` : r.line}</small>
              </span>
            </Link>
            <span className="cat">{names.get(r.cat)}</span>
            <Price key={r.price} row={r} save={(n) => void change([r], 'price', `${r.name} is now ₹${n.toLocaleString('en-IN')}`, n)} />
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={r.live}
              aria-label={`Show ${r.name} in the shop`}
              disabled={busy}
              onClick={() => void change([r], r.live ? 'hide' : 'show', r.live ? `${r.name} hidden` : `${r.name} now in the shop`)}
            />
            <button
              type="button"
              className="ico star"
              aria-pressed={r.featured}
              aria-label={`Feature ${r.name}`}
              title="Show in the 3D Printing section"
              disabled={busy}
              onClick={() => void change([r], r.featured ? 'unfeature' : 'feature', r.featured ? `${r.name} no longer featured` : `${r.name} featured`)}
            >
              <Icon name="star" />
            </button>
            <span className="acts">
              <button
                type="button"
                className="ico"
                aria-label={`Move ${r.name} up`}
                title="Move up"
                disabled={busy || list[0] === r}
                onClick={() => shift(r, -1)}
              >
                <Icon name="up" />
              </button>
              <button
                type="button"
                className="ico"
                aria-label={`Move ${r.name} down`}
                title="Move down"
                disabled={busy || list.at(-1) === r}
                onClick={() => shift(r, 1)}
              >
                <Icon name="down" />
              </button>
              <Link className="ico" aria-label={`Copy ${r.name}`} title="Make a copy" href={`/admin/products/new?from=${r.id}`}>
                <Icon name="copy" />
              </Link>
              <button type="button" className="ico danger" aria-label={`Delete ${r.name}`} title="Delete" disabled={busy} onClick={() => setDoomed([r])}>
                <Icon name="bin" />
              </button>
            </span>
          </div>
        ))}
        {list.length ? null : <p className="none">{filtered ? 'Nothing matches that.' : 'The catalog is empty. Add your first product.'}</p>}
      </div>
      {list.length > limit ? (
        <div className="more">
          <p>{`Showing ${seen.length} of ${list.length}`}</p>
          <button type="button" className="btn" onClick={() => setLimit(limit + STEP)}>
            Show more
          </button>
        </div>
      ) : null}

      {doomed.length ? (
        <Confirm
          title={`Delete ${count(doomed)}?`}
          text="It leaves the shop straight away. You can bring it back with Undo last change."
          yes="Delete"
          onNo={() => setDoomed([])}
          onYes={() => {
            const l = doomed;
            setDoomed([]);
            tick(
              l.map((r) => r.id),
              false,
            );
            void change(l, 'delete', `${count(l)} deleted`);
          }}
        />
      ) : null}
      <p className={`toast${note.text ? ' on' : ''}${note.bad ? ' bad' : ''}`} role="status" key={note.text} onAnimationEnd={() => setNote({ text: '' })}>
        {note.text}
      </p>
    </main>
  );
}
