import type { Metadata } from 'next';
import { connection } from 'next/server';
import './admin.css';

export const metadata: Metadata = { title: 'Shop admin', robots: { index: false, follow: false } };

export default async function AdminRoot({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  return children;
}
