'use client';

import { useRouter } from 'next/navigation';
import { fresh } from '@/lib/shop/price';
import type { Card } from '@/lib/shop/query';
import { useCart } from './Cart';
import Icon from './Icon';

/** Adds a product as it is, or opens it when there is something to personalise first. */
export default function AddButton({ product: p }: { product: Card }) {
  const router = useRouter();
  const cart = useCart();
  const ask = Boolean(p.fields || p.askPhoto);
  return (
    <button
      type="button"
      className="add"
      aria-label={`${ask ? 'Personalise' : 'Add to cart:'} ${p.name}`}
      onClick={() => (ask ? router.push(`/shop/${p.id}`) : cart.add(p, fresh(p)))}
    >
      <Icon name={ask ? 'pencil' : 'plus'} />
    </button>
  );
}
