'use client';

// One bar per day. Hover, touch or the arrow keys show a day's numbers, and the
// same numbers are in a table underneath.
import { useState } from 'react';

type Day = { day: string; visits: number; pages: number; orders: number };
const H = 200;
const label = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const show = (d: string): string => label.format(new Date(`${d}T00:00:00Z`));

/** The next round number, for the top line of the scale. */
function top(max: number): number {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((v) => v >= max) ?? max;
}

export default function DayBars({ days }: { days: Day[] }) {
  const [on, setOn] = useState<number | null>(null);
  const max = top(Math.max(...days.map((d) => d.visits)));
  const now = on === null ? null : days[on];
  const every = Math.ceil(days.length / 7);
  return (
    <>
      <div
        className="bars"
        tabIndex={0}
        role="group"
        aria-label="Visits each day. Use the left and right arrow keys to read each day."
        style={{ height: H }}
        onPointerLeave={() => setOn(null)}
        onBlur={() => setOn(null)}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!by) return;
          e.preventDefault();
          setOn((i) => Math.max(0, Math.min(days.length - 1, (i ?? (by > 0 ? -1 : days.length)) + by)));
        }}
      >
        {[1, 0.5].map((k) => (
          <span key={k} className="gridline" style={{ bottom: `${k * 100}%` }}>
            {max * k}
          </span>
        ))}
        {days.map((d, i) => (
          <div key={d.day} className={i === on ? 'col on' : 'col'} onPointerEnter={() => setOn(i)}>
            <i style={{ height: `${(d.visits / max) * 100}%` }} />
          </div>
        ))}
        {now && on !== null ? (
          <p className="tip" role="status" style={{ left: `${((on + 0.5) / days.length) * 100}%`, transform: `translateX(${on > days.length / 2 ? '-105%' : '5%'})` }}>
            <b>{`${now.visits} ${now.visits === 1 ? 'visit' : 'visits'}`}</b>
            {`${show(now.day)}: ${now.pages} ${now.pages === 1 ? 'page' : 'pages'}, ${now.orders} ${now.orders === 1 ? 'order' : 'orders'}`}
          </p>
        ) : null}
      </div>
      <div className="axis" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.day}>{(days.length - 1 - i) % every ? '' : show(d.day)}</span>
        ))}
      </div>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Visits</th>
              <th>Pages</th>
              <th>Orders</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.day}>
                <td>{show(d.day)}</td>
                <td>{d.visits}</td>
                <td>{d.pages}</td>
                <td>{d.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
