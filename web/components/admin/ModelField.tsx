'use client';

import { useRef, useState } from 'react';
import Icon from '@/components/shop/Icon';
import type { ModelRef } from '@/lib/shop/types';
import { call, message } from './call';

const MAX = 60 * 1024 * 1024;
const UNITS = [
  ['Millimetres', 1],
  ['Centimetres', 10],
  ['Inches', 25.4],
] as const;

type Props = { value?: ModelRef; onChange: (m: ModelRef | undefined) => void };
export default function ModelField({ value, onChange }: Props) {
  const soup = useRef<number[] | null>(null);
  const [unit, setUnit] = useState(0);
  const [zUp, setZUp] = useState(true);
  const [name, setName] = useState('');
  const [state, setState] = useState('');
  const [bad, setBad] = useState(false);

  const send = async (u: number, z: boolean): Promise<void> => {
    if (!soup.current) return;
    setBad(false);
    setState('Preparing the 3D view…');
    try {
      const { pack } = await import('@/lib/shop/engine/pack');
      const { url } = await call<{ url: string }>('POST', 'media?kind=model', pack(soup.current, UNITS[u][1], z));
      onChange({ kind: 'mesh', src: url });
      setState('Ready. Turn it in the preview.');
    } catch (e) {
      setBad(true);
      setState(message(e));
    }
  };
  const pick = async (f: File | undefined): Promise<void> => {
    if (!f) return;
    setBad(false);
    setState('Reading the file…');
    try {
      if (!/\.(stl|obj)$/i.test(f.name)) throw new Error('Use an STL or OBJ file.');
      if (f.size > MAX) throw new Error('That file is over 60 MB.');
      const { parse } = await import('@/lib/studio/printViewer');
      soup.current = parse(f.name, await f.arrayBuffer());
      setName(f.name);
      await send(unit, zUp);
    } catch (e) {
      soup.current = null;
      setBad(true);
      setState(message(e));
    }
  };
  const what =
    name ||
    (value?.kind === 'studio'
      ? 'Made by our own 3D engine, so names and poses redraw live'
      : value
        ? '3D model added'
        : 'No 3D model yet. The shop shows the photo on its own.');
  return (
    <div className="modelf">
      <label
        className="file"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void pick(e.dataTransfer.files[0]);
        }}
      >
        <Icon name="upload" />
        {value ? 'Replace with an STL or OBJ' : 'Choose an STL or OBJ'}
        <input type="file" accept=".stl,.obj" onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
      <p>{what}</p>
      {name ? (
        <div className="two">
          <label>
            Units in the file
            <select
              value={unit}
              onChange={(e) => {
                setUnit(Number(e.target.value));
                void send(Number(e.target.value), zUp);
              }}
            >
              {UNITS.map(([n], i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={!zUp}
              onChange={(e) => {
                setZUp(!e.target.checked);
                void send(unit, !e.target.checked);
              }}
            />
            Lying on its side? Stand it up
          </label>
        </div>
      ) : null}
      {value ? (
        <button
          type="button"
          className="link"
          onClick={() => {
            soup.current = null;
            setName('');
            setState('');
            onChange(undefined);
          }}
        >
          Remove the 3D model
        </button>
      ) : null}
      <p className={bad ? 'bad' : ''} role="status">
        {state}
      </p>
      <p className="hint2">Only a light copy for viewing is saved. Keep your own print file safe.</p>
    </div>
  );
}
