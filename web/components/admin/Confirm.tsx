'use client';

import { useEffect, useRef } from 'react';

type Props = { title: string; text: string; yes: string; onYes: () => void; onNo: () => void };
export default function Confirm({ title, text, yes, onYes, onNo }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => box.current?.showModal(), []);
  return (
    <dialog className="ask2" ref={box} onClose={onNo} aria-labelledby="ask2t">
      <h2 id="ask2t">{title}</h2>
      <p>{text}</p>
      <div className="row">
        <button type="button" className="btn hot" onClick={onYes}>
          {yes}
        </button>
        <button type="button" className="btn" autoFocus onClick={onNo}>
          Keep
        </button>
      </div>
    </dialog>
  );
}
