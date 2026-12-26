'use client';

// Add or change one product. The right side shows the shop card and the live 3D
// view of exactly what is being saved. The server checks everything again.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import Icon from '@/components/shop/Icon';
import { pie } from '@/components/shop/swatch';
import { useStage } from '@/components/shop/useStage';
import { LICENCES } from '@/lib/shop/licences';
import { fresh, inr, isFrom, lowest } from '@/lib/shop/price';
import type { Category, Credit, Product } from '@/lib/shop/types';
import { call, message, Refused } from './call';
import ModelField from './ModelField';
import PhotoField, { sendPhoto } from './PhotoField';

type Draft = Omit<Product, 'photo'> & { photo?: string };
const BLANK = (cat: string): Draft => ({
  id: 'draft', // the server picks the real one from the name
  cat,
  name: '',
  line: '',
  price: 499,
  live: true,
  featured: false,
  bg: '#5c9fb5',
  ways: [{ name: 'Coral', c: ['#e4572e'] }],
  mat: 'Matte PLA, a plant-based plastic',
  about: '',
  care: '',
  view: [-30, 16],
  addedAt: '',
  updatedAt: '',
});
const CREDIT: Credit = { title: '', by: '', url: '', licence: LICENCES[1][0], licenceUrl: LICENCES[1][1], note: '' };
const SIZES = [
  { name: 'Small', k: 0.8, len: 0.8 },
  { name: 'Medium', k: 1, len: 1 },
  { name: 'Large', k: 1.6, len: 1.25 },
];

/** A list with one entry replaced, or removed when next is undefined. */
const at = <T,>(l: readonly T[], i: number, next?: T): T[] => l.flatMap((x, j) => (j !== i ? [x] : next === undefined ? [] : [next]));

function Num({
  value,
  onChange,
  ...rest
}: { value: number; onChange: (n: number) => void } & Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'>) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText((t) => (Number(t) === value ? t : String(value))), [value]);
  return (
    <input
      {...rest}
      type="number"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber)) onChange(e.target.valueAsNumber);
      }}
      onBlur={() => setText(String(value))}
    />
  );
}

export default function ProductEditor({ cats, start, id }: { cats: Category[]; start: Product | null; id?: string }) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => start ?? BLANK(cats[0].id));
  const [dirty, setDirty] = useState(!id && start !== null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string }>({ text: '' });
  const [way, setWay] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const set = (change: Partial<Draft>): void => {
    setD((x) => ({ ...x, ...change }));
    setDirty(true);
    setError({ text: '' });
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent): void => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const pick = Math.min(way, d.ways.length - 1);
  const choice = { ...fresh(d), way: pick };
  const { stage, state } = useStage(canvas, d, choice, { pad: 1.42, keepPixels: true });

  const save = async (): Promise<void> => {
    setBusy(true);
    setError({ text: '' });
    try {
      if (id) await call('PUT', `products/${id}`, { product: d, seen: start?.updatedAt });
      else await call('POST', 'products', { product: d });
      setDirty(false);
      router.push('/admin');
      router.refresh();
    } catch (e) {
      setError({ text: message(e), field: e instanceof Refused ? e.field : undefined });
      setBusy(false);
    }
  };
  const snap = async (): Promise<void> => {
    const [w, h] = [800, 960];
    try {
      const b = await stage.current?.photo(d.bg, w, h);
      if (b) set({ photo: await sendPhoto(b) });
    } catch (e) {
      setError({ text: message(e) });
    }
  };

  return (
    <main className="panel">
      <div className="ahead">
        <div>
          <Link className="link" href="/admin">
            ← All products
          </Link>
          <h1>{id ? start?.name : start ? 'Copy a product' : 'Add a product'}</h1>
        </div>
      </div>
      <div className="edit">
        <form
          className="form2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <fieldset>
            <legend>Basics</legend>
            <label>
              Name
              <input value={d.name} required maxLength={70} onChange={(e) => set({ name: e.target.value })} />
            </label>
            <label>
              Short line
              <input value={d.line} required maxLength={120} placeholder="A pleated shade on a fluted stem" onChange={(e) => set({ line: e.target.value })} />
            </label>
            <div className="two">
              <label>
                Price in ₹
                <Num value={d.price} min={1} max={1000000} step={1} required onChange={(price) => set({ price })} />
              </label>
              <label>
                Category
                <select value={d.cat} onChange={(e) => set({ cat: e.target.value })}>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Description
              <textarea value={d.about} required maxLength={1200} rows={4} onChange={(e) => set({ about: e.target.value })} />
            </label>
            <div className="two">
              <label>
                Material
                <input value={d.mat} required maxLength={120} onChange={(e) => set({ mat: e.target.value })} />
              </label>
              <label>
                Good to know <small>optional</small>
                <input value={d.care} maxLength={600} placeholder="Wipe with a dry cloth." onChange={(e) => set({ care: e.target.value })} />
              </label>
              <label>
                Dimensions <small>measured from the 3D model if empty</small>
                <input value={d.dims ?? ''} maxLength={160} onChange={(e) => set({ dims: e.target.value || undefined })} />
              </label>
              <label>
                Label on the card <small>optional</small>
                <input value={d.tag ?? ''} maxLength={20} placeholder="New" onChange={(e) => set({ tag: e.target.value || undefined })} />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>3D model</legend>
            <ModelField value={d.model} onChange={(model) => set({ model })} />
            {d.model ? (
              <div className="row">
                <button type="button" className="btn" disabled={state !== 'ready'} onClick={() => void snap()}>
                  <Icon name="camera" />
                  Use this view as the photo
                </button>
                <button type="button" className="btn" disabled={state !== 'ready'} onClick={() => stage.current && set({ view: stage.current.angles() })}>
                  Open at this angle
                </button>
                <label className="check">
                  <input type="checkbox" checked={Boolean(d.wall)} onChange={(e) => set({ wall: e.target.checked || undefined })} />
                  Hangs on a wall
                </label>
              </div>
            ) : null}
          </fieldset>

          <fieldset>
            <legend>Photos</legend>
            <div className="photos">
              <PhotoField
                label="Main photo"
                hint="Shown on the card. Cropped to a 5:6 portrait."
                value={d.photo}
                onChange={(photo) => set({ photo, wide: undefined })}
              />
              <PhotoField
                label="Second photo"
                hint="Appears when someone points at the card."
                optional
                value={d.photo2}
                onChange={(photo2) => set({ photo2 })}
              />
            </div>
            <label className="tint">
              Backdrop colour
              <input type="color" value={d.bg} onChange={(e) => set({ bg: e.target.value })} />
            </label>
          </fieldset>

          <fieldset>
            <legend>Colours</legend>
            {d.ways.map((w, i) => (
              <div className="line" key={i}>
                <label>
                  Name
                  <input
                    value={w.name}
                    required
                    maxLength={40}
                    onFocus={() => setWay(i)}
                    onChange={(e) => set({ ways: at(d.ways, i, { ...w, name: e.target.value }) })}
                  />
                </label>
                <span className="cols2">
                  {w.c.map((c, j) => (
                    <input
                      key={j}
                      type="color"
                      value={c}
                      aria-label={`${w.name || 'Colour'}, part ${j + 1}`}
                      onFocus={() => setWay(i)}
                      onChange={(e) => set({ ways: at(d.ways, i, { ...w, c: at(w.c, j, e.target.value) }) })}
                    />
                  ))}
                  {w.c.length > 1 ? (
                    <button
                      type="button"
                      className="ico"
                      aria-label="Remove the last part colour"
                      onClick={() => set({ ways: at(d.ways, i, { ...w, c: w.c.slice(0, -1) }) })}
                    >
                      −
                    </button>
                  ) : null}
                  {w.c.length < 6 ? (
                    <button
                      type="button"
                      className="ico"
                      aria-label="Add a colour for another part"
                      title="Another part colour"
                      onClick={() => set({ ways: at(d.ways, i, { ...w, c: [...w.c, '#f1ece2'] }) })}
                    >
                      +
                    </button>
                  ) : null}
                </span>
                <button
                  type="button"
                  className="ico danger"
                  aria-label={`Remove ${w.name || 'this colour'}`}
                  disabled={d.ways.length === 1}
                  onClick={() => set({ ways: at(d.ways, i) })}
                >
                  <Icon name="bin" />
                </button>
              </div>
            ))}
            {d.ways.length < 12 ? (
              <button type="button" className="btn" onClick={() => set({ ways: [...d.ways, { name: '', c: d.ways[0].c.map(() => '#2f7f86') }] })}>
                <Icon name="plus" />
                Add colour
              </button>
            ) : null}
          </fieldset>

          <fieldset>
            <legend>Sizes</legend>
            <label className="check">
              <input type="checkbox" checked={Boolean(d.sizes)} onChange={(e) => set({ sizes: e.target.checked ? SIZES : undefined })} />
              Comes in more than one size
            </label>
            {d.sizes?.map((s, i) => (
              <div className="line" key={i}>
                <label>
                  Name
                  <input value={s.name} required maxLength={30} onChange={(e) => set({ sizes: at(d.sizes ?? [], i, { ...s, name: e.target.value }) })} />
                </label>
                <label>
                  Price ×
                  <Num value={s.k} min={0.1} max={20} step={0.05} onChange={(k) => set({ sizes: at(d.sizes ?? [], i, { ...s, k }) })} />
                </label>
                <label>
                  Length ×
                  <Num value={s.len} min={0.1} max={10} step={0.05} onChange={(len) => set({ sizes: at(d.sizes ?? [], i, { ...s, len }) })} />
                </label>
                <button
                  type="button"
                  className="ico danger"
                  aria-label={`Remove ${s.name || 'this size'}`}
                  onClick={() => set({ sizes: d.sizes && d.sizes.length > 1 ? at(d.sizes, i) : undefined })}
                >
                  <Icon name="bin" />
                </button>
              </div>
            ))}
            {d.sizes && d.sizes.length < 6 ? (
              <button type="button" className="btn" onClick={() => set({ sizes: [...(d.sizes ?? []), { name: '', k: 2, len: 1.5 }] })}>
                <Icon name="plus" />
                Add size
              </button>
            ) : null}
          </fieldset>

          <fieldset>
            <legend>Personalisation</legend>
            <p className="hint2">
              Ask the customer for a name, a date or a message.
              {d.model?.kind === 'studio' ? ' This model redraws as they type.' : ' It is saved with the order and does not change the 3D view.'}
            </p>
            {d.fields?.map((f, i) => (
              <div className="line" key={i}>
                <label>
                  Question
                  <input
                    value={f.label}
                    required
                    maxLength={40}
                    placeholder="Name"
                    onChange={(e) => set({ fields: at(d.fields ?? [], i, { ...f, label: e.target.value }) })}
                  />
                </label>
                <label>
                  Example
                  <input
                    value={f.sample}
                    required
                    maxLength={40}
                    placeholder="Ananya"
                    onChange={(e) => set({ fields: at(d.fields ?? [], i, { ...f, sample: e.target.value }) })}
                  />
                </label>
                <label>
                  Most letters
                  <Num value={f.max} min={1} max={40} step={1} onChange={(max) => set({ fields: at(d.fields ?? [], i, { ...f, max }) })} />
                </label>
                <button
                  type="button"
                  className="ico danger"
                  aria-label={`Remove ${f.label || 'this question'}`}
                  onClick={() => set(d.fields && d.fields.length > 1 ? { fields: at(d.fields, i) } : { fields: undefined, extra: undefined })}
                >
                  <Icon name="bin" />
                </button>
              </div>
            ))}
            {(d.fields?.length ?? 0) < 2 ? (
              <button type="button" className="btn" onClick={() => set({ fields: [...(d.fields ?? []), { label: '', sample: '', max: 12 }] })}>
                <Icon name="plus" />
                Add a question
              </button>
            ) : null}
            {d.fields ? (
              <label className="check">
                <input type="checkbox" checked={Boolean(d.extra)} onChange={(e) => set({ extra: e.target.checked ? { free: 8, each: 20 } : undefined })} />
                Charge for long names
              </label>
            ) : null}
            {d.extra ? (
              <div className="two">
                <label>
                  Letters included
                  <Num value={d.extra.free} min={0} max={40} step={1} onChange={(free) => set({ extra: { free, each: d.extra?.each ?? 0 } })} />
                </label>
                <label>
                  ₹ for each extra letter
                  <Num value={d.extra.each} min={0} max={10000} step={1} onChange={(each) => set({ extra: { free: d.extra?.free ?? 0, each } })} />
                </label>
              </div>
            ) : null}
          </fieldset>

          <fieldset>
            <legend>Designer</legend>
            <label className="check">
              <input type="checkbox" checked={Boolean(d.credit)} onChange={(e) => set({ credit: e.target.checked ? CREDIT : undefined })} />
              Someone else designed this
            </label>
            {d.credit ? (
              <>
                <p className="hint2">You need a licence that lets you sell prints. “NonCommercial” (NC) ones do not. The credit shows on the product page.</p>
                <div className="two">
                  <label>
                    Name of the design
                    <input
                      value={d.credit.title}
                      required
                      maxLength={120}
                      onChange={(e) => d.credit && set({ credit: { ...d.credit, title: e.target.value } })}
                    />
                  </label>
                  <label>
                    Designer
                    <input value={d.credit.by} required maxLength={80} onChange={(e) => d.credit && set({ credit: { ...d.credit, by: e.target.value } })} />
                  </label>
                  <label>
                    Link to the design
                    <input
                      type="url"
                      value={d.credit.url}
                      required
                      maxLength={400}
                      placeholder="https://"
                      onChange={(e) => d.credit && set({ credit: { ...d.credit, url: e.target.value } })}
                    />
                  </label>
                  <label>
                    Licence
                    <select
                      value={d.credit.licence}
                      onChange={(e) => {
                        const l = LICENCES.find(([n]) => n === e.target.value);
                        if (l && d.credit) set({ credit: { ...d.credit, licence: l[0], licenceUrl: l[1] } });
                      }}
                    >
                      {LICENCES.map(([n]) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Link to the licence
                    <input
                      type="url"
                      value={d.credit.licenceUrl}
                      required
                      maxLength={400}
                      placeholder="https://"
                      onChange={(e) => d.credit && set({ credit: { ...d.credit, licenceUrl: e.target.value } })}
                    />
                  </label>
                  <label>
                    What you changed <small>optional</small>
                    <input
                      value={d.credit.note}
                      maxLength={300}
                      placeholder="Recoloured."
                      onChange={(e) => d.credit && set({ credit: { ...d.credit, note: e.target.value } })}
                    />
                  </label>
                </div>
              </>
            ) : null}
          </fieldset>

          <fieldset>
            <legend>Where it shows</legend>
            <label className="check">
              <input type="checkbox" checked={d.live} onChange={(e) => set({ live: e.target.checked })} />
              In the shop
            </label>
            <label className="check">
              <input type="checkbox" checked={d.featured} onChange={(e) => set({ featured: e.target.checked })} />
              Featured in the 3D Printing section of the main site
            </label>
          </fieldset>

          <div className="savebar">
            <button type="submit" className="btn hot" disabled={busy}>
              {busy ? 'Saving…' : id ? 'Save changes' : 'Add to catalog'}
            </button>
            <Link className="btn" href="/admin">
              Cancel
            </Link>
            <p className="bad" role="alert">
              {error.text}
            </p>
          </div>
        </form>

        <aside className="look">
          <div className={state === 'ready' && d.model ? 'set on' : 'set'} style={{ '--c': d.bg } as CSSProperties}>
            <canvas ref={canvas} aria-label="Live 3D preview. Drag to turn." />
            {d.model ? (
              state === 'ready' ? null : (
                <p>{state === 'failed' ? 'The 3D view could not start in this browser.' : 'Loading the 3D view…'}</p>
              )
            ) : (
              <p>Add an STL or OBJ to see it here</p>
            )}
          </div>
          <div className="dots" role="group" aria-label="Preview colour">
            {d.ways.map((w, i) => (
              <button
                key={i}
                type="button"
                className="dot"
                aria-label={w.name || `Colour ${i + 1}`}
                aria-pressed={i === pick}
                style={{ background: pie(w.c) }}
                onClick={() => setWay(i)}
              />
            ))}
          </div>
          <article className="card">
            <div className="shot" style={{ '--c': d.bg } as CSSProperties}>
              {d.photo ? <img src={d.photo} alt="" /> : null}
              {d.tag ? <span className="tag">{d.tag}</span> : null}
            </div>
            <h3>{d.name || 'Product name'}</h3>
            <p>{d.line || 'Short line'}</p>
            {d.credit?.by ? <p className="by">{`Design by ${d.credit.by}`}</p> : null}
            <div className="meta">
              <span>{(isFrom(d) ? 'From ' : '') + inr(lowest(d))}</span>
            </div>
          </article>
        </aside>
      </div>
    </main>
  );
}
