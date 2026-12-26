import Link from 'next/link';
import type { CSSProperties } from 'react';
import { inr, isFrom, lowest } from '@/lib/shop/price';
import type { Card } from '@/lib/shop/query';
import AddButton from './AddButton';
import { pie } from './swatch';

export default function ProductCard({ product: p, big = false }: { product: Card; big?: boolean }) {
  const wide = big && p.wide;
  const tag = p.askPhoto ? 'Your photo' : (p.tag ?? (p.fields ? 'Your name' : ''));
  return (
    <article className={wide ? 'card big' : 'card'}>
      <div className="shot" style={{ '--c': p.bg } as CSSProperties}>
        <img src={wide || p.photo} alt={`${p.name}, ${p.line.toLowerCase()}`} loading="lazy" width={800} height={960} />
        {p.photo2 ? <img className="two" src={p.photo2} alt="" loading="lazy" width={800} height={960} /> : null}
        {tag ? <span className="tag">{tag}</span> : null}
        <AddButton product={p} />
      </div>
      <h3>
        <Link href={`/shop/${p.id}`}>{p.name}</Link>
      </h3>
      <p>{p.line}</p>
      {p.by ? <p className="by">{`Design by ${p.by}`}</p> : null}
      <div className="meta">
        <span>{(isFrom(p) ? 'From ' : '') + inr(lowest(p))}</span>
        <span className="sw" role="img" aria-label={`${p.ways.length} ${p.ways.length === 1 ? 'colour' : 'colours'}`}>
          {p.ways.slice(0, 5).map((w, i) => (
            <i key={i} style={{ background: pie(w.c.slice(0, 2)) }} />
          ))}
        </span>
      </div>
    </article>
  );
}
