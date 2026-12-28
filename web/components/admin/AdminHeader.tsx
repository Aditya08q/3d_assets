'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { call } from './call';

const LINKS = [
  ['categories', 'Categories'],
  ['gifts', 'Gift pages'],
  ['reviews', 'Reviews'],
  ['visitors', 'Visitors'],
  ['details', 'Shop details'],
] as const;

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
        {LINKS.map(([to, name]) => (
          <Link key={to} href={`/admin/${to}`} aria-current={here(path === `/admin/${to}`)}>
            {name}
          </Link>
        ))}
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
