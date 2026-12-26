'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';
import type { Lum } from '@/lib/shop/engine/view';
import type { Stage } from '@/lib/shop/engine/stage';
import type { Choice, Product } from '@/lib/shop/types';

export type StageState = 'loading' | 'ready' | 'failed';
type Wanted = Pick<Product, 'id' | 'model' | 'fields' | 'ways' | 'view' | 'silk' | 'lamp' | 'glow' | 'wall' | 'flatlay' | 'askPhoto'>;

/**
 * Keeps one 3D view in step with a product and the customer's choices. The engine
 * is downloaded the first time the canvas comes near the screen.
 */
export function useStage(
  canvas: RefObject<HTMLCanvasElement | null>,
  product: Wanted,
  choice: Choice,
  options: { lum?: Lum; pad?: number; keepPixels?: boolean } = {},
): { stage: RefObject<Stage | null>; state: StageState; touched: boolean; size: [number, number, number] | null } {
  const stage = useRef<Stage | null>(null);
  const drawn = useRef('');
  const [near, setNear] = useState(false);
  const [state, setState] = useState<StageState>('loading');
  const [touched, setTouched] = useState(false);
  const [size, setSize] = useState<[number, number, number] | null>(null);
  const { lum, pad, keepPixels } = options;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '400px' });
    io.observe(c);
    return () => io.disconnect();
  }, [canvas]);
  useEffect(
    () => () => {
      stage.current?.dispose();
      stage.current = null;
      drawn.current = '';
    },
    [],
  );

  // A new shape: another product, text, font, pose or photo. Typing waits a moment.
  const identity = JSON.stringify([product.id, product.model, product.view, product.wall]);
  const shape = JSON.stringify([identity, choice.text, choice.font, choice.pose]);
  const latest = useRef({ product, choice });
  latest.current = { product, choice };
  useEffect(() => {
    if (!near || !product.model) return;
    let live = true;
    const again = drawn.current === identity;
    const timer = setTimeout(
      async () => {
        try {
          const engine = await import('@/lib/shop/engine/view');
          const { product: p, choice: c } = latest.current;
          const parts = await engine.partsOf(p, c, lum);
          if (!live || !canvas.current || !parts.length) return;
          stage.current ??= new engine.Stage(canvas.current, { pad, keep: keepPixels, onTouch: () => setTouched(true) });
          stage.current.show(p, p.ways[c.way] ?? p.ways[0], parts, again);
          drawn.current = identity;
          const { x, y, z } = stage.current.size;
          setSize([x, z, y]);
          setState('ready');
        } catch (e) {
          console.warn('3D view:', e);
          if (live) setState('failed');
        }
      },
      again ? 110 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // latest.current carries the rest; shape and identity say when to redraw.
    // eslint has no React rules in this repo, so this list is checked by hand.
  }, [near, shape, identity, lum, pad, keepPixels, canvas, product.model]);

  const colours = product.ways[choice.way]?.c.join();
  useEffect(() => {
    const w = latest.current.product.ways[latest.current.choice.way];
    if (w && drawn.current) stage.current?.paint(w);
  }, [colours]);

  return { stage, state: product.model ? state : 'failed', touched, size };
}
