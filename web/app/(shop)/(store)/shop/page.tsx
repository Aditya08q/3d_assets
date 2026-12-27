import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import HeroPins from '@/components/shop/HeroPins';
import NamePreview from '@/components/shop/NamePreview';
import ProductCard from '@/components/shop/ProductCard';
import Range from '@/components/shop/Range';
import { inr } from '@/lib/shop/price';
import { categories, FOUND, readQuery, search, toCard } from '@/lib/shop/query';
import { page } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';

export const generateMetadata = (): Metadata => page('/shop', '3D print shop', '3D printed lamps, planters, name gifts, desk gear and toys, made to order in India.', '/shop-assets/img/hero.webp');

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ShopHome({ searchParams }: Props) {
  const params = await searchParams;
  const catalog = await read();
  const query = readQuery((k) => [params[k]].flat()[0]);
  const live = catalog.items.filter((p) => p.live);
  const cats = categories(catalog);
  const found = live.filter((p) => p.credit);
  const nameable = live.filter((p) => p.model?.kind === 'studio' && p.fields && !p.askPhoto).slice(0, 5);
  const gifts = catalog.occasions.flatMap((o) => {
    const cover = o.live && live.find((p) => p.id === o.items.find((i) => live.some((x) => x.id === i)));
    return cover ? [{ ...o, photo: cover.photo }] : [];
  });
  const words = cats.map((c) => c.name);
  return (
    <main id="home">
      <section className="hero" aria-label="Featured">
        <picture>
          <source media="(max-width:760px)" srcSet="/shop-assets/img/herom.webp" />
          <img
            src="/shop-assets/img/hero.webp"
            alt="A wooden shelf at dusk with a bubble vase, a glowing ruffle lamp, a lotus tealight, a ribbed planter and a moon lamp"
            width={1760}
            height={1000}
            fetchPriority="high"
          />
        </picture>
        <div className="say">
          <span className="eyebrow">3D printing shop</span>
          <h1>Made for you, layer by layer</h1>
          <p>Lamps, planters, name gifts and more. Pick a colour, add a name, and we 3D print it for you.</p>
          <div className="row">
            <a className="btn hot" href="#shop">
              Shop everything
            </a>
            {nameable.length ? (
              <a className="btn glass" href="#yours">
                Add a name
              </a>
            ) : null}
          </div>
        </div>
        <HeroPins products={live.map(({ id, name, price }) => ({ id, name, price: inr(price) }))} />
      </section>

      {words.length ? (
        <div className="mq" aria-hidden="true">
          <div>{[0, 1, 2, 3].flatMap((n) => words.map((w) => <span key={`${n}${w}`}>{w}</span>))}</div>
        </div>
      ) : null}

      {found.length ? (
        <section className="makers" id="makers">
          <span className="eyebrow">Ready-made designs</span>
          <h2>Great designs, ready to print</h2>
          <p>Models from designers around the world who allow their work to be printed and sold. Each one links back to the person who made it.</p>
          <div className="rail" tabIndex={0} role="group" aria-label="Ready-made designs">
            {found.slice(0, 12).map((p) => (
              <ProductCard key={p.id} product={toCard(p)} />
            ))}
            <Link className="ask" href={`/shop?cat=${FOUND}#shop`}>
              <b>{`See all ${found.length}`}</b>
              <span>Ready-made designs</span>
            </Link>
          </div>
        </section>
      ) : null}

      <section className="cats" aria-label="Shop by category">
        {cats.map((c) => (
          <Link key={c.id} href={`/shop?cat=${c.id}#shop`}>
            <img src={c.photo} alt="" loading="lazy" width={800} height={960} />
            <span>
              {c.name}
              <small>{`From ${inr(c.from)}`}</small>
            </span>
          </Link>
        ))}
      </section>

      {gifts.length ? (
        <section className="occasions">
          <h2>Shop by occasion</h2>
          <div className="cats" style={{ '--n': Math.min(6, gifts.length) } as CSSProperties}>
            {gifts.map((o) => (
              <Link key={o.id} href={`/gifts/${o.id}`}>
                <img src={o.photo} alt="" loading="lazy" width={800} height={960} />
                <span>{o.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {nameable.length ? <NamePreview products={nameable} /> : null}

      <Range
        key={JSON.stringify(query)}
        query={query}
        first={search(catalog, query)}
        cats={cats.map(({ id, name }) => ({ id, name }))}
        hasFound={found.length > 0}
      />

      <section className="custom" id="ask">
        <img src="/shop-assets/img/organizer.webp" alt="Desk organiser set in navy, orange, cream and teal" loading="lazy" width={800} height={960} />
        <div>
          <h2>Need something that isn’t here?</h2>
          <p>
            A broken knob, a bracket nobody stocks, fifty gifts with your company’s name. Upload your own file to see it print and get a price, or tell us what
            you need.
          </p>
          <ul>
            <li>
              <b>Spare parts</b>
              <span>Knobs, clips, caps, brackets</span>
            </li>
            <li>
              <b>Bulk gifts</b>
              <span>Weddings, offices, events</span>
            </li>
            <li>
              <b>Your own design</b>
              <span>STL, OBJ or a sketch</span>
            </li>
          </ul>
          <div className="row end">
            <a className="btn hot" href="/#print">
              Price my own file
            </a>
            <a className="btn" href="/#contact">
              Talk to us
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
