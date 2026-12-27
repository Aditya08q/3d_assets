import Link from 'next/link';
import type { Catalog } from '@/lib/shop/types';

export default function ShopFooter({ catalog, cats }: { catalog: Catalog; cats: { id: string; name: string }[] }) {
  const makers = new Map<string, string>();
  for (const { live, credit: c } of catalog.items) if (live && c && !makers.has(c.by)) makers.set(c.by, c.home ?? c.url);
  return (
    <footer>
      <div className="cols">
        <div>
          <a className="logo" href="/">
            <i />
            Mark
          </a>
          <p>3D printed to order in India.</p>
        </div>
        <div className="links">
          {cats.map((c) => (
            <Link key={c.id} href={`/shop?cat=${c.id}#shop`}>
              {c.name}
            </Link>
          ))}
          {catalog.occasions
            .filter((o) => o.live)
            .map((o) => (
              <Link key={o.id} href={`/gifts/${o.id}`}>
                {o.name}
              </Link>
            ))}
          <a href="/#print">Print your own file</a>
          <a href="/">Main site</a>
          <nav aria-label="Help">
            <Link href="/track">Track your order</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/shipping">Shipping</Link>
            <Link href="/refunds">Returns and refunds</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
      </div>
      <div className="wm" aria-hidden="true">
        Mark
      </div>
      <p className="fine">
        {makers.size ? 'Ready-made designs are used under licences that allow prints to be sold. Thank you to ' : null}
        {[...makers].map(([name, url], i) => (
          <span key={name}>
            {i ? (i === makers.size - 1 ? ' and ' : ', ') : ''}
            <a href={url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          </span>
        ))}
        {makers.size ? '. Each product page carries the full credit and licence. ' : null}
        Lettering uses Pacifico, Archivo Black, Abril Fatface, Fredoka and Baloo 2, under the Open Font License.
      </p>
    </footer>
  );
}
