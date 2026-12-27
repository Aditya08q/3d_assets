import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/shop/ProductCard';
import ProductView from '@/components/shop/ProductView';
import Data from '@/components/shop/Data';
import Stars from '@/components/shop/Stars';
import WhatsApp from '@/components/shop/WhatsApp';
import { reviewsOf } from '@/lib/orders/reviews';
import { testMode } from '@/lib/server/mode';
import { inr } from '@/lib/shop/price';
import { making, travelling } from '@/lib/shop/total';
import { toCard } from '@/lib/shop/query';
import { page, productData } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';

const month = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = (await read()).items.find((x) => x.id === id && x.live);
  return p ? page(`/shop/${p.id}`, p.name, `${p.line}. ${p.about}`.slice(0, 160), p.photo) : { title: 'Not found' };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const catalog = await read();
  const live = catalog.items.filter((p) => p.live);
  const product = live.find((p) => p.id === id);
  if (!product) notFound();
  const { settings: s } = catalog;
  const d = s.delivery;
  const { list, score } = await reviewsOf(id);
  const words = `${score.stars.toFixed(1)} out of 5 stars from ${score.count} ${score.count === 1 ? 'review' : 'reviews'}`;
  const others = live.filter((p) => p.id !== id);
  const also = [...others.filter((p) => p.cat === product.cat), ...others.filter((p) => p.cat !== product.cat)].slice(0, 4);
  return (
    <main id="product">
      <Data value={productData(product, s, score)} />
      <ProductView
        key={id}
        product={product}
        samplePrices={s.samplePrices}
        delivery={`${d.fee ? `Delivery ${inr(d.fee)}${d.freeFrom ? `, free from ${inr(d.freeFrom)}` : ''}` : 'Free delivery'}. Printed in ${making(d)}, then ${travelling(d)} with the courier.`}
        rating={
          score.count ? (
            <a className="score" href="#reviews">
              <Stars value={score.stars} label={words} />
              {`${score.stars.toFixed(1)} (${score.count})`}
            </a>
          ) : null
        }
        ask={<WhatsApp number={s.business.whatsapp} text={`Hello, I have a question about ${product.name}.`} />}
      />
      <section className="reviews" id="reviews">
        <h2>Reviews</h2>
        {list.length ? (
          <>
            {testMode() ? <p className="draft">Test reviews. They never show on the live site.</p> : null}
            <p>{words}</p>
            <ul>
              {list.map((r) => (
                <li key={r.id}>
                  <Stars value={r.stars} />
                  {r.body ? <p className="pre">{r.body}</p> : null}
                  <small>{`${r.name}, ${month.format(new Date(r.created_at))}. Bought from this shop.`}</small>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>No reviews yet. Customers can write one from their order page after delivery.</p>
        )}
      </section>
      {also.length ? (
        <section className="also">
          <h2>Goes well with</h2>
          <div className="grid">
            {also.map((p) => (
              <ProductCard key={p.id} product={toCard(p)} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
