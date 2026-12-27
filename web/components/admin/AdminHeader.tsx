'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { call } from './call';

export default function AdminHeader() {
  const path = usePathname();
  const here = (on: boolean): 'page' | undefined => (on ? 'page' : undefined);
  return (
    <header className="top s abar">
      <div className="brand">
        <a className="logo" href="/" aria-label="Mark, main site">
          <i />
          Mark
        </a>
        <Link href="/admin">Admin</Link>
      </div>
      <nav aria-label="Admin">
        <Link href="/admin" aria-current={here(path === '/admin' || path.startsWith('/admin/products'))}>
          Products
        </Link>
        <Link href="/admin/orders" aria-current={here(path === '/admin/orders')}>
          Orders
        </Link>
        <Link href="/admin/categories" aria-current={here(path === '/admin/categories')}>
          Categories and notice
        </Link>
      </nav>
      <div className="tools">
        <a className="btn" href="/shop" target="_blank" rel="noopener">
          View shop
        </a>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            await call('DELETE', 'session').catch(() => undefined);
            location.assign('/admin/login');
          }}
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
