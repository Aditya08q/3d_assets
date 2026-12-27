import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="lost">
      <h1>That product isn’t here</h1>
      <p>It may have been taken off the shelf, or the link has a typo.</p>
      <Link className="btn hot" href="/shop#shop">
        See everything we make
      </Link>
    </main>
  );
}
