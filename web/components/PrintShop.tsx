// The shop inside the 3D Printing section: products marked "Feature" in the admin
// panel, read from the same catalog as /shop.
import type { CSSProperties } from 'react';
import { inr, isFrom, lowest } from '@/lib/shop/price';
import { categories, featured } from '@/lib/shop/query';
import { read } from '@/lib/shop/server/store';

export default async function PrintShop() {
  // If the database is away, the rest of the main site still shows.
  const catalog = await read().catch(() => null);
  if (!catalog) return null;
  const cards = featured(catalog, 12);
  const cats = categories(catalog);
  if (!cats.length) return null;
  const total = cats.reduce((n, c) => n + c.count, 0);
  return (
    <div className="pshop rv" id="printshop">
      <div className="pshead">
        <h3>{'Ready to order'}</h3>
        <p>{'Lamps, planters, name gifts and figures from our shop. Pick a colour, add a name, and we print it for you.'}</p>
      </div>
      {cards.length ? (
        <div className="psrail" data-lenis-prevent-touch="" tabIndex={0} role="group" aria-label="Products from the shop">
          {cards.map((p) => (
            <a key={p.id} className="pscard" href={`/shop/${p.id}`} style={{ '--c': p.bg } as CSSProperties}>
              <img src={p.photo} alt="" loading="lazy" width={800} height={960} />
              <b>{p.name}</b>
              <small>{(isFrom(p) ? 'From ' : '') + inr(lowest(p))}</small>
            </a>
          ))}
          <a className="psall" href="/shop#shop">
            <b>{`See all ${total}`}</b>
            <span>{'Open the shop'}</span>
          </a>
        </div>
      ) : null}
      <div className="pscats">
        {cats.map((c) => (
          <a key={c.id} href={`/shop?cat=${c.id}#shop`}>
            {c.name}
          </a>
        ))}
      </div>
    </div>
  );
}
