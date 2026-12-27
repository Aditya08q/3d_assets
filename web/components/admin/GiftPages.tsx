'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '@/components/shop/Icon';
import type { Occasion } from '@/lib/shop/types';
import { call, message } from './call';

type Item = { id: string; name: string };
type Draft = Occasion & { key: string };

const keyed = (l: Occasion[]): Draft[] => l.map((o) => ({ ...o, key: o.id }));

export default function GiftPages({ occasions, products }: { occasions: Occasion[]; products: Item[] }) {
  const router = useRouter();
  const [list, setList] = useState(() => keyed(occasions));
  // After a save the server sends the pages back with addresses for new ones.
  useEffect(() => setList(keyed(occasions)), [occasions]);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [busy, setBusy] = useState(false);
  const names = new Map(products.map((p) => [p.id, p.name]));
  const set = (i: number, c: Partial<Draft>): void => setList((l) => l.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const move = (i: number, by: number): void =>
    setList((l) => {
      const n = [...l];
      [n[i], n[i + by]] = [n[i + by], n[i]];
      return n;
    });
  return (
    <main className="panel narrow">
      <div className="ahead">
        <div>
          <span className="eyebrow">Shop</span>
          <h1>Gift pages</h1>
          <p>Each festival or occasion has its own page with the products you pick. Switch a page off when its season is over, and on again next year.</p>
        </div>
      </div>
      <form
        className="form2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await call('PUT', 'occasions', { occasions: list.map(({ id, name, line, live, items }) => ({ id, name, line, live, items: items.filter((x) => names.has(x)) })) });
            setNote({ text: 'Saved' });
            router.refresh();
          } catch (x) {
            setNote({ text: message(x), bad: true });
          } finally {
            setBusy(false);
          }
        }}
      >
        {list.map((o, i) => (
          <fieldset key={o.key}>
            <legend>{o.name || 'New gift page'}</legend>
            <div className="two">
              <label>
                Name
                <input value={o.name} required maxLength={40} onChange={(e) => set(i, { name: e.target.value })} />
              </label>
              <label className="check">
                <input type="checkbox" checked={o.live} onChange={(e) => set(i, { live: e.target.checked })} />
                Show in the shop
              </label>
            </div>
            <label>
              Line under the name
              <input value={o.line} maxLength={200} onChange={(e) => set(i, { line: e.target.value })} />
            </label>
            <ul className="picks">
              {o.items
                .filter((x) => names.has(x))
                .map((x) => (
                  <li key={x}>
                    {names.get(x)}
                    <button type="button" className="ico" aria-label={`Take ${names.get(x)} off this page`} onClick={() => set(i, { items: o.items.filter((y) => y !== x) })}>
                      <Icon name="close" />
                    </button>
                  </li>
                ))}
            </ul>
            <label>
              Add a product
              <select value="" onChange={(e) => e.target.value && set(i, { items: [...o.items, e.target.value] })}>
                <option value="">Pick a product</option>
                {products
                  .filter((p) => !o.items.includes(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <span className="acts">
              <button type="button" className="ico" aria-label={`Move ${o.name} up`} disabled={!i} onClick={() => move(i, -1)}>
                <Icon name="up" />
              </button>
              <button type="button" className="ico" aria-label={`Move ${o.name} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                <Icon name="down" />
              </button>
              <button type="button" className="ico danger" aria-label={`Remove ${o.name}`} onClick={() => setList((l) => l.filter((_, j) => j !== i))}>
                <Icon name="bin" />
              </button>
            </span>
          </fieldset>
        ))}
        <button type="button" className="btn" onClick={() => setList((l) => [...l, { id: '', key: String(Date.now()), name: '', line: '', live: true, items: [] }])}>
          <Icon name="plus" />
          Add gift page
        </button>
        <div className="savebar">
          <button type="submit" className="btn hot" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <p className={note.bad ? 'bad' : ''} role="status">
            {note.text}
          </p>
        </div>
      </form>
    </main>
  );
}
