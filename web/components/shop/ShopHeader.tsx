'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useCart } from './Cart';
import Icon from './Icon';

type Cat = { id: string; name: string };

/** Filters as you type. Without JavaScript the form still searches on Enter. */
function Search() {
  const router = useRouter();
  const path = usePathname();
  const now = useSearchParams().get('q') ?? '';
  const [text, setText] = useState(now);
  const timer = useRef(0);
  useEffect(() => {
    if (!now) setText('');
  }, [now]);
  const go = (q: string): void => {
    const to = q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop';
    if (path === '/shop') router.replace(to, { scroll: false });
    else router.push(`${to}#shop`);
  };
  return (
    <form
      className="find"
      action="/shop"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        go(text);
      }}
    >
      <Icon name="search" />
      <input
        name="q"
        type="search"
        placeholder="Search"
        aria-label="Search products"
        autoComplete="off"
        maxLength={80}
        value={text}
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => go(v), 260);
        }}
      />
    </form>
  );
}

export default function ShopHeader({ cats }: { cats: Cat[] }) {
  const cart = useCart();
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = (): void => setSolid(scrollY > 30);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return (
    <header className={solid ? 'top s' : 'top'}>
      <div className="brand">
        <a className="logo" href="/" aria-label="Mark, main site">
          <i />
          Mark
        </a>
        <Link href="/shop">Shop</Link>
      </div>
      <nav aria-label="Categories">
        {cats.slice(0, 7).map((c) => (
          <Link key={c.id} href={`/shop?cat=${c.id}#shop`}>
            {c.name}
          </Link>
        ))}
      </nav>
      <div className="tools">
        <Suspense>
          <Search />
        </Suspense>
        <button type="button" className="bag" aria-label="Open cart" onClick={cart.open}>
          <Icon name="bag" />
          {cart.count ? <b>{cart.count}</b> : null}
        </button>
      </div>
    </header>
  );
}
