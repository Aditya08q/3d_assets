import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="lost">
      <h1>That product isn’t in the catalog</h1>
      <p>It may have been deleted.</p>
      <Link className="btn hot" href="/admin">
        All products
      </Link>
    </main>
  );
}
