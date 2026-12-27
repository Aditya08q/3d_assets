'use client';

// The cart. It lives in this browser tab only (sessionStorage), because lines can
// hold names the customer typed. Products and prices are always read fresh from
// the catalog, so a changed price or a removed product shows up at once.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Sent } from '@/lib/orders/send';
import { describe } from '@/lib/shop/line';
import { inr, priceOf } from '@/lib/shop/price';
import { type Offer, type Rules, sums } from '@/lib/shop/total';
import { countStep } from '@/components/Visits';
import type { Card } from '@/lib/shop/query';
import type { CartLine, Choice } from '@/lib/shop/types';
import Checkout from './Checkout';
import Extras, { Totals } from './Extras';
import Icon from './Icon';

const KEY = 'mark-cart';
const MAX_QTY = 99;
type Cart = { count: number; /** The site can take orders and files. */ takesOrders: boolean; add: (p: Card, c: Choice) => void; open: () => void };
const Context = createContext<Cart | null>(null);

export function useCart(): Cart {
  const c = useContext(Context);
  if (!c) throw new Error('useCart needs a CartProvider');
  return c;
}

const same = (a: CartLine, b: CartLine): boolean => {
  const key = ({ id, way, size, text, font, pose, photo, file }: CartLine): string => JSON.stringify([id, way, size, text, font ?? '', pose ?? 0, photo ?? '', file ?? '']);
  return key(a) === key(b);
};
const isLine = (v: unknown): v is CartLine => {
  const l = v as Partial<CartLine> | null;
  return (
    typeof l?.id === 'string' &&
    Number.isInteger(l.way) &&
    Number.isInteger(l.size) &&
    Number.isInteger(l.qty) &&
    Array.isArray(l.text) &&
    l.text.every((t) => typeof t === 'string')
  );
};
function load(): CartLine[] {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(isLine) : [];
  } catch {
    return [];
  }
}

/** open: the site can take orders (it has a database). */
export function CartProvider({ children, samplePrices, open: takesOrders, rules: r0 }: Readonly<{ children: React.ReactNode; samplePrices: boolean; open: boolean; rules: Rules }>) {
  const [rules, setRules] = useState(r0);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [wrap, setWrap] = useState(false);
  const [giftNote, setGiftNote] = useState('');
  const [lines, setLines] = useState<CartLine[]>([]);
  const [known, setKnown] = useState<Record<string, Card>>({});
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [paying, setPaying] = useState(false);
  const [placed, setPlaced] = useState('');
  const [toast, setToast] = useState({ text: '', n: 0 });
  const box = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const path = usePathname();

  /** Current details of what is in the cart. Lines whose product is gone are dropped. */
  const refresh = useCallback(async (now: CartLine[]) => {
    if (!now.length) return;
    const ids = [...new Set(now.map((l) => l.id))];
    try {
      const r = await fetch(`/api/shop/products?ids=${encodeURIComponent(ids.join(','))}`);
      if (!r.ok) return;
      const { items, rules: now } = (await r.json()) as { items: Card[]; rules: Rules };
      setRules(now);
      const map = Object.fromEntries(items.map((p) => [p.id, p]));
      setKnown((k) => ({ ...k, ...map }));
      setLines((l) => l.filter((x) => !ids.includes(x.id) || map[x.id]?.ways[x.way]));
    } catch {
      /* offline: keep what we have */
    }
  }, []);

  useEffect(() => {
    const saved = load();
    setLines(saved);
    setReady(true);
    void refresh(saved);
  }, [refresh]);
  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* storage blocked: the cart lasts until the page closes */
    }
  }, [lines, ready]);
  useEffect(() => {
    if (!toast.text) return;
    const t = setTimeout(() => setToast((x) => ({ ...x, text: '' })), 2200);
    return () => clearTimeout(t);
  }, [toast]);
  // Closing the cart goes back to its first step and forgets the last receipt.
  useEffect(() => {
    if (shown) return;
    setPaying(false);
    setPlaced('');
  }, [shown]);
  useEffect(() => {
    if (shown) box.current?.showModal();
    else box.current?.close();
  }, [shown]);
  useEffect(() => setShown(false), [path]);

  const add = useCallback((p: Card, c: Choice) => {
    const line: CartLine = { ...c, id: p.id, text: (p.fields ?? []).map((f, i) => c.text[i]?.trim() || (i ? '' : f.sample)) };
    setKnown((k) => ({ ...k, [p.id]: p }));
    setLines((l) => {
      const i = l.findIndex((x) => same(x, line));
      return i < 0 ? [...l, line] : l.map((x, j) => (j === i ? { ...x, qty: Math.min(MAX_QTY, x.qty + line.qty) } : x));
    });
    countStep('cart');
    setToast((x) => ({ text: `${p.name} added to your cart`, n: x.n + 1 }));
  }, []);
  const open = useCallback(() => {
    setShown(true);
    setLines((l) => {
      void refresh(l);
      return l;
    });
  }, [refresh]);
  const change = (i: number, by: number): void =>
    setLines((l) => l.flatMap((x, j) => (j !== i ? [x] : x.qty + by < 1 ? [] : [{ ...x, qty: Math.min(MAX_QTY, x.qty + by) }])));

  const count = lines.reduce((n, l) => n + l.qty, 0);
  const cart = useMemo(() => ({ count, takesOrders, add, open }), [count, takesOrders, add, open]);
  const rows = lines.flatMap((l, i) => (known[l.id] ? [{ l, i, p: known[l.id] }] : []));
  const sum = sums(
    rows.reduce((n, { l, p }) => n + priceOf(p, l) * l.qty, 0),
    rules,
    { offer: offer ?? undefined, wrap },
  );

  const sent = ({ ref, pay, track }: Sent): void => {
    setLines([]);
    setPaying(false);
    const next = pay ?? track;
    if (!next) return setPlaced(ref);
    // Leaving straight away, so the emptied cart is saved here and not by the effect.
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* storage blocked: nothing was saved */
    }
    location.assign(next);
  };

  return (
    <Context.Provider value={cart}>
      {children}
      <dialog className="cart" ref={box} aria-label="Cart" onClose={() => setShown(false)} onClick={(e) => e.target === e.currentTarget && setShown(false)}>
        <div className="sheet">
          <header>
            <h2>{placed ? 'Order received' : paying ? 'Your details' : 'Your cart'}</h2>
            <button type="button" className="x" aria-label="Close cart" onClick={() => setShown(false)}>
              <Icon name="close" />
            </button>
          </header>
          {paying && rows.length ? (
            <Checkout
              lines={rows.map((r) => r.l)}
              sum={sum}
              extras={{ coupon: offer && sum.discount ? offer.code : '', wrap: sum.wrap > 0 || (wrap && rules.gift.on), giftNote }}
              samplePrices={samplePrices}
              onBack={() => setPaying(false)}
              onChanged={() => void refresh(lines)}
              onSent={sent}
              onCoupon={() => setOffer(null)}
            />
          ) : (
            <>
              <div className="lines">
                {rows.map(({ l, i, p }) => (
                  <div className="li" key={i}>
                    <img src={p.photo} alt="" />
                    <div>
                      <b>{p.name}</b>
                      <small>{describe(p, l)}</small>
                      <div className="qty">
                        <button type="button" aria-label="One fewer" onClick={() => change(i, -1)}>
                          −
                        </button>
                        <output>{l.qty}</output>
                        <button type="button" aria-label="One more" onClick={() => change(i, 1)}>
                          +
                        </button>
                      </div>
                    </div>
                    <div>
                      <strong>{inr(priceOf(p, l) * l.qty)}</strong>
                      <button type="button" className="rm" onClick={() => change(i, -l.qty)}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
                {placed ? (
                  <div className="empty">
                    <p>{`Thank you. Your reference is ${placed}.`}</p>
                  </div>
                ) : null}
                {rows.length || placed ? null : (
                  <div className="empty">
                    <p>Your cart is empty.</p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setShown(false);
                        router.push('/shop#shop');
                      }}
                    >
                      Browse the range
                    </button>
                  </div>
                )}
              </div>
              {rows.length ? (
                <div className="sum">
                  <Extras rules={rules} items={sum.items} offer={offer} onOffer={setOffer} wrap={wrap} onWrap={setWrap} giftNote={giftNote} onGiftNote={setGiftNote} />
                  <Totals sum={sum} rules={rules} />
                  <button
                    type="button"
                    className={takesOrders ? 'btn hot' : 'btn'}
                    disabled={!takesOrders}
                    onClick={() => {
                      countStep('checkout');
                      setPaying(true);
                    }}
                  >
                    Checkout
                  </button>
                  <p>{`${takesOrders ? '' : 'Checkout is not switched on yet. '}${samplePrices ? 'Prices are samples. ' : ''}`}</p>
                </div>
              ) : null}
            </>
          )}
        </div>
      </dialog>
      <p className={toast.text ? 'toast on' : 'toast'} role="status" key={toast.n}>
        {toast.text}
      </p>
    </Context.Provider>
  );
}
