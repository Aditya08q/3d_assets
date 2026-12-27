import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/shop/ProductCard';
import ProductView from '@/components/shop/ProductView';
import { toCard } from '@/lib/shop/query';
import { read } from '@/lib/shop/server/store';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = (await read()).items.find((x) => x.id === id && x.live);
  return p ? { title: p.name, description: `${p.line}. ${p.about}`.slice(0, 160) } : { title: 'Not found' };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const catalog = await read();
  const live = catalog.items.filter((p) => p.live);
  const product = live.find((p) => p.id === id);
  if (!product) notFound();
  const others = live.filter((p) => p.id !== id);
  const also = [...others.filter((p) => p.cat === product.cat), ...others.filter((p) => p.cat !== product.cat)].slice(0, 4);
  return (
    <main id="product">
      <ProductView key={id} product={product} samplePrices={catalog.settings.samplePrices} />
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
