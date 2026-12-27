'use client';

import Link from 'next/link';
import { type CSSProperties, useRef, useState } from 'react';
import type { Lum } from '@/lib/shop/engine/view';
import { FONTS } from '@/lib/shop/line';
import { fresh, inr, priceOf } from '@/lib/shop/price';
import type { Choice, Product } from '@/lib/shop/types';
import { upload } from '@/lib/orders/upload';
import { useCart } from './Cart';
import Colours from './Colours';
import Icon from './Icon';
import { useStage } from './useStage';

const cm = (mm: number): string => (mm / 10).toFixed(1).replace(/\.0$/, '');

type Props = { product: Product; samplePrices: boolean; delivery: string; /** The score, linking to the reviews. */ rating?: React.ReactNode; /** WhatsApp button. */ ask?: React.ReactNode };

export default function ProductView({ product: p, samplePrices, delivery, rating, ask }: Props) {
  const cart = useCart();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [choice, setChoice] = useState<Choice>(() => ({ ...fresh(p), ...(p.fonts ? { font: 'script' } : {}) }));
  const [want3d, setWant3d] = useState(true);
  const [on, setOn] = useState(true);
  const [lum, setLum] = useState<{ read: Lum } | null>(null);
  const [photoNote, setPhotoNote] = useState('Clear, well-lit photos with a plain background work best.');
  const [photo, setPhoto] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState('');
  const { stage, state, touched, size } = useStage(canvas, p, choice, { pad: 1.42, lum: lum?.read });

  const set = (change: Partial<Choice>): void => setChoice((c) => ({ ...c, ...change }));
  const each = priceOf(p, choice);
  const hasLight = Boolean(p.lamp || p.glow);
  const is3d = want3d && state !== 'failed';
  const scale = p.sizes?.[choice.size]?.len ?? 1;
  const dims = p.dims ?? (size ? `${size.map((v) => cm(v * scale)).join(' × ')} cm (width, depth, height)` : 'Loading…');

  const pickPhoto = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    try {
      const { readPhoto } = await import('@/lib/shop/engine/view');
      const read = await readPhoto(f);
      setLum({ read });
      setPhoto(f);
      setFailed('');
      set({ photo: f.name.slice(0, 80), file: undefined });
      setPhotoNote('Here is your photo as a lamp. Turn the light off to see the carved surface.');
    } catch {
      setPhotoNote('That file could not be opened as a picture. Try a JPG or PNG.');
    }
  };

  /** The photo is sent now, so that it is with us when the order arrives. */
  const add = async (without = false): Promise<void> => {
    if (!photo || choice.file || without || !cart.takesOrders) {
      cart.add(p, choice);
      return setFailed('');
    }
    setSending(true);
    setFailed('');
    try {
      const { id } = await upload('photo', photo);
      set({ file: id });
      cart.add(p, { ...choice, file: id });
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'Your photo was not sent. Try again.');
    } finally {
      setSending(false);
    }
  };

  const gallery = ['gal', is3d && 'is3d', state === 'ready' && 'ready', touched && 'touched', hasLight && on && 'dark'].filter(Boolean).join(' ');
  return (
    <div className="pp">
      <div className={gallery} style={{ '--c': p.bg } as CSSProperties}>
        <canvas ref={canvas} aria-label="Live 3D model. Drag to turn." />
        <img src={p.photo} alt={p.name} width={800} height={960} />
        <Link className="back" href="/shop#shop">
          <Icon name="back" />
          Shop
        </Link>
        {p.model && state !== 'failed' ? (
          <div className="dock">
            <button type="button" aria-pressed={want3d} onClick={() => setWant3d(true)}>
              3D
            </button>
            <button type="button" aria-pressed={!want3d} onClick={() => setWant3d(false)}>
              Photo
            </button>
            {want3d && hasLight ? (
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setOn(!on);
                  stage.current?.light(!on);
                }}
              >
                {on ? 'Light on' : 'Light off'}
              </button>
            ) : null}
            {want3d ? (
              <>
                <button type="button" className="z" aria-label="Zoom out" onClick={() => stage.current?.setZoom(stage.current.zoom / 1.25)}>
                  −
                </button>
                <button type="button" className="z" aria-label="Zoom in" onClick={() => stage.current?.setZoom(stage.current.zoom * 1.25)}>
                  +
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="info">
        <div>
          <h1>{p.name}</h1>
          <p className="lead">{p.line}</p>
        </div>
        <p className="cost">
          <span>{inr(each)}</span>
          {samplePrices ? <small>sample price</small> : null}
        </p>
        {rating}
        {p.askPhoto ? (
          <fieldset>
            <legend>Your photo</legend>
            <label className="file">
              <Icon name="upload" />
              Choose a photo
              <input type="file" accept="image/*" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
            </label>
            <p className="note" role="status">
              {photoNote}
            </p>
            <p className="note">
              {'It is sent to us when you add this to your cart, and deleted after two days if you do not order. '}
              <a href="/privacy" target="_blank">
                Privacy
              </a>
            </p>
          </fieldset>
        ) : null}
        {p.fields ? (
          <div className="fields">
            {p.fields.map((f, i) => (
              <label key={i}>
                {f.label}
                <input
                  value={choice.text[i]}
                  maxLength={f.max}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => set({ text: choice.text.map((t, j) => (j === i ? e.target.value : t)) })}
                />
              </label>
            ))}
          </div>
        ) : null}
        {p.fonts ? (
          <fieldset>
            <legend>Lettering</legend>
            <div className="seg">
              {FONTS.map(([k, n]) => (
                <button key={k} type="button" aria-pressed={choice.font === k} onClick={() => set({ font: k })}>
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        <fieldset>
          <legend>Colour</legend>
          <Colours ways={p.ways} value={choice.way} onPick={(way) => set({ way })} />
        </fieldset>
        {p.poses ? (
          <fieldset>
            <legend>Pose</legend>
            <div className="seg">
              {p.poses.map((n, i) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={(choice.pose ?? 0) === i}
                  onClick={() => {
                    setWant3d(true);
                    set({ pose: i });
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        {p.sizes ? (
          <fieldset>
            <legend>Size</legend>
            <div className="sizes">
              {p.sizes.map((s, i) => (
                <button key={i} type="button" aria-pressed={choice.size === i} onClick={() => set({ size: i })}>
                  {s.name}
                  <small>{inr(priceOf(p, { ...choice, size: i }))}</small>
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        <div className="go">
          <div className="qty">
            <button type="button" aria-label="One fewer" onClick={() => set({ qty: Math.max(1, choice.qty - 1) })}>
              −
            </button>
            <output>{choice.qty}</output>
            <button type="button" aria-label="One more" onClick={() => set({ qty: Math.min(99, choice.qty + 1) })}>
              +
            </button>
          </div>
          <button type="button" className="btn hot" disabled={sending} onClick={() => void add()}>
            {sending ? 'Sending your photo…' : `Add to cart, ${inr(each * choice.qty)}`}
          </button>
        </div>
        {failed ? (
          <div role="alert" className="failed">
            <p>{failed}</p>
            <button type="button" className="rm" onClick={() => void add(true)}>
              Add without the photo, and send it to us later
            </button>
          </div>
        ) : null}
        <p className="ship">{delivery}</p>
        {ask}
        <p>{p.about}</p>
        <dl>
          {p.dims || (p.model && state !== 'failed') ? (
            <div>
              <dt>Dimensions</dt>
              <dd>{dims}</dd>
            </div>
          ) : null}
          <div>
            <dt>Material</dt>
            <dd>{p.mat}</dd>
          </div>
          {p.care ? (
            <div>
              <dt>Good to know</dt>
              <dd>{p.care}</dd>
            </div>
          ) : null}
          <div>
            <dt>Surface</dt>
            <dd>Fine layer lines are part of how it is made. You can feel them, and they are not a fault.</dd>
          </div>
          {p.credit ? (
            <div>
              <dt>Designer</dt>
              <dd>
                <a href={p.credit.url} target="_blank" rel="noopener noreferrer">{`${p.credit.title} by ${p.credit.by}`}</a>
                {', '}
                <a href={p.credit.licenceUrl} target="_blank" rel="noopener noreferrer">
                  {p.credit.licence}
                </a>
                {`. ${p.credit.note}`}
                {p.credit.base ? (
                  <>
                    {p.credit.note ? ' ' : ''}
                    <a href={p.credit.base.url} target="_blank" rel="noopener noreferrer">
                      {p.credit.base.name}
                    </a>
                    .
                  </>
                ) : null}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>
    </div>
  );
}
