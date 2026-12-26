'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

/** Where each product sits in the wide and the tall hero photo, 0 to 1. */
const SPOTS: Record<string, [wide: [number, number] | null, tall: [number, number]]> = {
  bubble: [null, [0.113, 0.76]],
  ruffle: [
    [0.566, 0.48],
    [0.37, 0.7],
  ],
  lotus: [
    [0.676, 0.755],
    [0.52, 0.857],
  ],
  ribbed: [
    [0.756, 0.65],
    [0.652, 0.8],
  ],
  moon: [
    [0.9, 0.6],
    [0.873, 0.765],
  ],
};

type Pin = { id: string; name: string; price: string };
export default function HeroPins({ products }: { products: Pin[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<Record<string, [number, number]>>({});
  useEffect(() => {
    const hero = box.current?.parentElement;
    const im = hero?.querySelector('img');
    if (!hero || !im) return;
    const place = (): void => {
      const tall = matchMedia('(max-width:760px)').matches;
      const [W, H] = tall ? [1000, 1560] : [1760, 1000];
      const k = Math.max(im.clientWidth / W, im.clientHeight / H);
      const x0 = (im.clientWidth - W * k) * 0.62;
      const y0 = im.clientHeight - H * k + im.offsetTop;
      setAt(
        Object.fromEntries(
          Object.entries(SPOTS).flatMap(([id, [wide, high]]) => {
            const p = tall ? high : wide;
            return p ? [[id, [x0 + p[0] * W * k, y0 + p[1] * H * k]]] : [];
          }),
        ),
      );
    };
    const ro = new ResizeObserver(place);
    ro.observe(hero);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="pins" ref={box}>
      {products.map((p) =>
        at[p.id] ? (
          <Link key={p.id} className="pin" href={`/shop/${p.id}`} aria-label={`${p.name}, ${p.price}`} style={{ left: at[p.id][0], top: at[p.id][1] }}>
            <span>
              {p.name}
              <small>{p.price}</small>
            </span>
          </Link>
        ) : null,
      )}
    </div>
  );
}
