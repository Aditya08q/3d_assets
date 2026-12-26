'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { fresh, inr, priceOf } from '@/lib/shop/price';
import type { Product } from '@/lib/shop/types';
import { useCart } from './Cart';
import Colours from './Colours';
import { useStage } from './useStage';

/** "Type a name. See it made.": live 3D for the products that carry a name. */
export default function NamePreview({ products }: { products: Product[] }) {
  const cart = useCart();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [id, setId] = useState(products[0].id);
  const [name, setName] = useState('Ananya');
  const [more, setMore] = useState<Record<string, string>>({});
  const [way, setWay] = useState<Record<string, number>>({});
  const p = products.find((x) => x.id === id) ?? products[0];
  const fields = p.fields ?? [];
  const choice = { ...fresh(p), way: way[p.id] ?? 0, text: fields.map((f, i) => (i ? (more[p.id] ?? f.sample) : name).slice(0, f.max)) };
  const { touched, state } = useStage(canvas, p, choice, { pad: 1.28 });
  return (
    <section className="yours" id="yours">
      <div
        className={touched ? 'set touched' : 'set'}
        style={{
          background: `radial-gradient(110% 90% at 40% 30%,color-mix(in srgb,${p.bg},#fff 10%),color-mix(in srgb,${p.bg},#0b0b0d 30%) 55%,color-mix(in srgb,${p.bg},#0b0b0d 78%))`,
        }}
      >
        <canvas ref={canvas} aria-label="Live 3D preview of your name" hidden={state === 'failed'} />
        {state === 'failed' ? <img src={p.photo} alt={p.name} /> : <p className="hint">Drag to turn</p>}
      </div>
      <div className="form">
        <span className="eyebrow">Live preview</span>
        <h2>Type a name. See it made.</h2>
        <p>This is the real model we would print, rebuilt as you type.</p>
        <div className="seg" role="group" aria-label="Product">
          {products.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === p.id} onClick={() => setId(x.id)}>
              {x.name}
            </button>
          ))}
        </div>
        <div className="fields">
          {fields.map((f, i) => (
            <label key={`${p.id}${i}`}>
              {f.label}
              <input
                value={choice.text[i]}
                maxLength={f.max}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => (i ? setMore((m) => ({ ...m, [p.id]: e.target.value })) : setName(e.target.value))}
              />
            </label>
          ))}
        </div>
        <Colours ways={p.ways} value={choice.way} onPick={(i) => setWay((w) => ({ ...w, [p.id]: i }))} />
        <div className="buy">
          <strong>{inr(priceOf(p, choice))}</strong>
          <button type="button" className="btn hot" onClick={() => cart.add(p, choice)}>
            Add to cart
          </button>
          <Link className="btn" href={`/shop/${p.id}`}>
            All options
          </Link>
        </div>
      </div>
    </section>
  );
}
