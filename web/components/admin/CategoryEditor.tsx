'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '@/components/shop/Icon';
import type { Category, Settings } from '@/lib/shop/types';
import { call, message } from './call';

type Cat = Category & { products: { id: string; name: string }[]; key?: number };

export default function CategoryEditor({ cats: start, settings: s0 }: { cats: Cat[]; settings: Settings }) {
  const router = useRouter();
  const [cats, setCats] = useState(start);
  const [settings, setSettings] = useState(s0);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: '' });
  const [busy, setBusy] = useState(false);
  // After a save the server sends the list back with ids for new categories.
  useEffect(() => setCats(start), [start]);
  const set = (i: number, c: Partial<Cat>): void => setCats((l) => l.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const move = (i: number, by: number): void =>
    setCats((l) => {
      const n = [...l];
      [n[i], n[i + by]] = [n[i + by], n[i]];
      return n;
    });
  return (
    <main className="panel narrow">
      <div className="ahead">
        <div>
          <span className="eyebrow">Shop</span>
          <h1>Categories and notice</h1>
          <p>Categories appear in this order in the menu and on the shop page. Empty ones stay out of sight.</p>
        </div>
      </div>
      <form
        className="form2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await call('PUT', 'categories', { cats: cats.map(({ id, name, cover }) => ({ id, name, cover })), settings });
            setNote({ text: 'Saved' });
            router.refresh();
          } catch (x) {
            setNote({ text: message(x), bad: true });
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset>
          <legend>Categories</legend>
          <div className="catlist">
            {cats.map((c, i) => (
              <div className="catrow" key={c.id || c.key}>
                <label>
                  Name
                  <input value={c.name} required maxLength={40} onChange={(e) => set(i, { name: e.target.value })} />
                </label>
                <label>
                  Cover photo
                  <select value={c.cover} disabled={!c.products.length} onChange={(e) => set(i, { cover: e.target.value })}>
                    <option value="">First product</option>
                    {c.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="count">{`${c.products.length} ${c.products.length === 1 ? 'product' : 'products'}`}</span>
                <span className="acts">
                  <button type="button" className="ico" aria-label={`Move ${c.name} up`} disabled={!i} onClick={() => move(i, -1)}>
                    <Icon name="up" />
                  </button>
                  <button type="button" className="ico" aria-label={`Move ${c.name} down`} disabled={i === cats.length - 1} onClick={() => move(i, 1)}>
                    <Icon name="down" />
                  </button>
                  <button
                    type="button"
                    className="ico danger"
                    aria-label={`Remove ${c.name}`}
                    title={c.products.length ? 'Move or delete its products first' : 'Remove'}
                    disabled={c.products.length > 0 || cats.length === 1}
                    onClick={() => setCats((l) => l.filter((_, j) => j !== i))}
                  >
                    <Icon name="bin" />
                  </button>
                </span>
              </div>
            ))}
          </div>
          <button type="button" className="btn" onClick={() => setCats((l) => [...l, { id: '', name: '', cover: '', products: [], key: Date.now() }])}>
            <Icon name="plus" />
            Add category
          </button>
        </fieldset>
        <fieldset>
          <legend>Notice at the top of the shop</legend>
          <label>
            Text
            <input
              value={settings.notice}
              maxLength={160}
              placeholder="Leave empty to hide it"
              onChange={(e) => setSettings({ ...settings, notice: e.target.value })}
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={settings.samplePrices} onChange={(e) => setSettings({ ...settings, samplePrices: e.target.checked })} />
            Mark prices as samples
          </label>
        </fieldset>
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
