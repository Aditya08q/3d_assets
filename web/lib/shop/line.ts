// One line of an order in words, the same in the cart, the order and the admin panel.
import type { CartLine, Product } from './types';

export const FONTS = [
  ['script', 'Script'],
  ['round', 'Rounded'],
  ['serif', 'Classic'],
  ['block', 'Bold'],
] as const;

export function describe(p: Pick<Product, 'ways' | 'poses' | 'sizes'>, l: Omit<CartLine, 'id' | 'qty'>): string {
  const pose = p.poses?.[l.pose ?? 0];
  const font = FONTS.find(([k]) => k === l.font)?.[1];
  return [p.ways[l.way]?.name, pose && `${pose} pose`, p.sizes?.[l.size]?.name, ...l.text.map((t) => t && `“${t}”`), font && `${font} lettering`, l.photo && `Photo: ${l.photo}`]
    .filter(Boolean)
    .join(', ');
}
