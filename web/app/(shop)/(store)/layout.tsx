// Every page a shopper sees: one cart, one header and one footer around them all.
import { connection } from 'next/server';
import { CartProvider } from '@/components/shop/Cart';
import ShopFooter from '@/components/shop/ShopFooter';
import ShopHeader from '@/components/shop/ShopHeader';
import WhatsApp from '@/components/shop/WhatsApp';
import { categories } from '@/lib/shop/query';
import { hasDatabase } from '@/lib/server/mode';
import { read } from '@/lib/shop/server/store';

export default async function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const catalog = await read();
  const { samplePrices, notice, delivery, gift, business } = catalog.settings;
  const cats = categories(catalog).map(({ id, name }) => ({ id, name }));
  return (
    <CartProvider samplePrices={samplePrices} open={hasDatabase()} rules={{ delivery, gift }}>
      {notice ? <p className="notice">{notice}</p> : null}
      <ShopHeader cats={cats} />
      {children}
      <ShopFooter catalog={catalog} cats={cats} />
      <WhatsApp float number={business.whatsapp} text="Hello, I have a question about your print shop." />
    </CartProvider>
  );
}
