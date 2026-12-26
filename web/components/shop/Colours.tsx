import type { Way } from '@/lib/shop/types';
import { pie } from './swatch';

export default function Colours({ ways, value, onPick }: { ways: Way[]; value: number; onPick: (i: number) => void }) {
  return (
    <div className="dots" role="group" aria-label="Colours">
      {ways.map((w, i) => (
        <button
          key={i}
          type="button"
          className="dot"
          aria-label={w.name}
          title={w.name}
          aria-pressed={i === value}
          style={{ background: pie(w.c) }}
          onClick={() => onPick(i)}
        />
      ))}
      <span className="dotname">{ways[value]?.name}</span>
    </div>
  );
}
