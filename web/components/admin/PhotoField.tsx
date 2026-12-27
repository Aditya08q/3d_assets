'use client';

import { useState } from 'react';
import Icon from '@/components/shop/Icon';
import { call, message } from './call';

const W = 800;
const H = 960;

/** Crops to the shop's 5:6 shape and re-encodes, which also strips location data from phone photos. */
async function prepare(file: Blob): Promise<Blob> {
  const im = await createImageBitmap(file).catch(() => {
    throw new Error('That file could not be opened as a picture. Try a JPG or PNG.');
  });
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  if (!x) throw new Error('This browser could not prepare the picture.');
  const k = Math.max(W / im.width, H / im.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
  im.close();
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.86));
  if (!b) throw new Error('This browser could not prepare the picture.');
  return b;
}
export async function sendPhoto(file: Blob): Promise<string> {
  const { url } = await call<{ url: string }>('POST', 'media?kind=photo', await prepare(file));
  return url;
}

type Props = { label: string; hint: string; value?: string; optional?: boolean; onChange: (url: string | undefined) => void };
export default function PhotoField({ label, hint, value, optional, onChange }: Props) {
  const [state, setState] = useState('');
  const [bad, setBad] = useState(false);
  const pick = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    setBad(false);
    setState('Uploading…');
    try {
      onChange(await sendPhoto(f));
      setState('');
    } catch (e) {
      setBad(true);
      setState(message(e));
    }
  };
  return (
    <div className="photo">
      <label
        className={value ? 'drop has' : 'drop'}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void pick(e.dataTransfer.files[0]);
        }}
      >
        {value ? <img src={value} alt="" /> : <Icon name="camera" />}
        <span>{value ? 'Replace' : 'Choose a photo'}</span>
        <input type="file" accept="image/*" aria-label={label} onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
      <div>
        <b>{label}</b>
        <p>{hint}</p>
        {value && optional ? (
          <button type="button" className="link" onClick={() => onChange(undefined)}>
            Remove
          </button>
        ) : null}
        <p className={bad ? 'bad' : ''} role="status">
          {state}
        </p>
      </div>
    </div>
  );
}
