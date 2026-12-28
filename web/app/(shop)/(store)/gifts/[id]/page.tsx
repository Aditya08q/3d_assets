import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/shop/ProductCard';
import { inr } from '@/lib/shop/price';
import { toCard } from '@/lib/shop/query';
import { page } from '@/lib/shop/server/seo';
import { read } from '@/lib/shop/server/store';
import type { Product } from '@/lib/shop/types';

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  const c = await read();
  const o = c.occasions.find((x) => x.id === id && x.live);
  const live = new Map(c.items.filter((p) => p.live).map((p) => [p.id, p]));
  return o ? { o, gift: c.settings.gift, others: c.occasions.filter((x) => x.live && x.id !== id), items: o.items.flatMap((i): Product[] => {
    const p = live.get(i);
    return p ? [p] : [];
  }) } : null;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const got = await load((await params).id);
  return got ? page(`/gifts/${got.o.id}`, `${got.o.name} gifts`, got.o.line, got.items[0]?.photo) : { title: 'Not found' };
}

export default async function Gifts({ params }: Props) {
  const got = await load((await params).id);
  if (!got) notFound();
  const { o, items, gift, others } = got;
  return (
    <main className="gifts">
      <span className="eyebrow">Gifts</span>
      <h1>{o.name}</h1>
      <p>{o.line}</p>
      {gift.on ? <p>{`Add gift wrap and a card with your message in the cart${gift.price ? `, for ${inr(gift.price)}` : ' for free'}.`}</p> : null}
      <div className="grid">
        {items.map((p) => (
          <ProductCard key={p.id} product={toCard(p)} />
        ))}
      </div>
      {items.length ? null : <p className="none">Nothing here right now.</p>}
      <nav className="chips" aria-label="Other occasions">
        {others.map((x) => (
          <Link key={x.id} href={`/gifts/${x.id}`}>
            {x.name}
          </Link>
        ))}
        <Link href="/shop#shop">Everything</Link>
      </nav>
    </main>
  );
}
