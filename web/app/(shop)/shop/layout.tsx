import { connection } from 'next/server';
import { CartProvider } from '@/components/shop/Cart';
import ShopFooter from '@/components/shop/ShopFooter';
import ShopHeader from '@/components/shop/ShopHeader';
import { categories } from '@/lib/shop/query';
import { hasDatabase } from '@/lib/server/mode';
import { read } from '@/lib/shop/server/store';

export default async function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const catalog = await read();
  const cats = categories(catalog).map(({ id, name }) => ({ id, name }));
  return (
    <CartProvider samplePrices={catalog.settings.samplePrices} open={hasDatabase()}>
      {catalog.settings.notice ? <p className="notice">{catalog.settings.notice}</p> : null}
      <ShopHeader cats={cats} />
      {children}
      <ShopFooter catalog={catalog} cats={cats} />
    </CartProvider>
  );
}
