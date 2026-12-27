// Procedural SVG scenes (city skylines, crowd, street, flow diagram, India map).
// Each uses its own fixed seed so the server render and the browser match.
import { Fragment } from 'react';
import { CITIES, LEFT, SITES } from '@/lib/content/billboards';
import { IN } from '@/lib/content/indiaMap';
import { seeded } from '@/lib/rng';

type R = { x: number; y: number; w: number; h: number };

/** Hero skyline: back row, front row with gradient, then lit windows. */
export function SkylineContent() {
  const rnd = seeded(11);
  const back: R[] = [];
  const front: R[] = [];
  const win: { x: number; y: number; fill: string; o: string }[] = [];
  let x = 0;
  while (x < 1440) {
    const w = 30 + rnd() * 70;
    const h = 40 + rnd() * 110;
    back.push({ x: x | 0, y: (190 - h) | 0, w: w | 0, h: (h + 30) | 0 });
    x += w + 2;
  }
  x = 0;
  while (x < 1440) {
    const w = 24 + rnd() * 60;
    const h = 20 + rnd() * 80 + (rnd() < 0.08 ? 90 : 0);
    front.push({ x: x | 0, y: (220 - h) | 0, w: w | 0, h: h | 0 });
    for (let wy = 220 - h + 8; wy < 214; wy += 9)
      for (let wx = x + 5; wx < x + w - 5; wx += 8)
        if (rnd() < 0.12) {
          const fill = rnd() < 0.3 ? '#ff9b6e' : '#f6d7a8';
          win.push({ x: wx | 0, y: wy | 0, fill, o: (0.3 + rnd() * 0.6).toFixed(2) });
        }
    x += w + 1;
  }
  return (
    <>
      <defs>
        <linearGradient id="skg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#160d0d" />
          <stop offset="1" stopColor="#0b0b0d" />
        </linearGradient>
      </defs>
      {back.map((r, i) => (
        <rect key={`b${i}`} x={r.x} y={r.y} width={r.w} height={r.h} fill="#130c0d" />
      ))}
      {front.map((r, i) => (
        <rect key={`f${i}`} x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#skg)" />
      ))}
      {win.map((r, i) => (
        <rect key={`w${i}`} className="win" x={r.x} y={r.y} width="3" height="4" fill={r.fill} opacity={r.o} />
      ))}
    </>
  );
}

/** Crowd silhouette under the drone-show sky. */
export function CrowdContent() {
  const rnd = seeded(9);
  let d = 'M0 70 ';
  for (let x = 0; x <= 800; x += 10) {
    const h = 8 + rnd() * 16;
    d += `L${x} ${(70 - h).toFixed(0)} Q${x + 5} ${(61 - h).toFixed(0)} ${x + 10} ${(70 - h).toFixed(0)} `;
  }
  d += 'L800 70Z';
  return <path d={d} fill="#050506" />;
}

/** Billboard street: sun, two rows of buildings with windows, poles, road, traffic. */
export function StreetContent() {
  const rnd = seeded(21);
  const back: R[] = [];
  const front: { r: R; wins: { x: number; y: number; o: string }[] }[] = [];
  let x = 0;
  while (x < 800) {
    const w = 30 + rnd() * 60;
    const h = 60 + rnd() * 170;
    back.push({ x: x | 0, y: (380 - h) | 0, w: w | 0, h: h | 0 });
    x += w + 3;
  }
  x = 0;
  while (x < 800) {
    const w = 24 + rnd() * 50;
    const h = 30 + rnd() * 110;
    const wins: { x: number; y: number; o: string }[] = [];
    for (let wy = 390 - h + 8; wy < 384; wy += 10)
      for (let wx = x + 5; wx < x + w - 5; wx += 9) if (rnd() < 0.18) wins.push({ x: wx | 0, y: wy | 0, o: (0.4 + rnd() * 0.5).toFixed(2) });
    front.push({ r: { x: x | 0, y: (390 - h) | 0, w: w | 0, h: h | 0 }, wins });
    x += w + 2;
  }
  return (
    <>
      <defs>
        <linearGradient id="sv1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1014" />
          <stop offset="1" stopColor="#140a0c" />
        </linearGradient>
      </defs>
      <circle className="sun" cx="610" cy="330" r="60" fill="#ffd9b8" opacity=".8" />
      {back.map((r, i) => (
        <rect key={`b${i}`} x={r.x} y={r.y} width={r.w} height={r.h} fill="#2a1214" opacity=".75" />
      ))}
      {front.map(({ r, wins }, i) => (
        <Fragment key={`f${i}`}>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#sv1)" />
          {wins.map((w, j) => (
            <rect key={j} className="w" x={w.x} y={w.y} width="3" height="5" fill="#ffcf9c" opacity={w.o} />
          ))}
        </Fragment>
      ))}
      <rect x="330" y="180" width="14" height="220" fill="#0d0d10" />
      <rect x="456" y="180" width="14" height="220" fill="#0d0d10" />
      <rect x="0" y="390" width="800" height="110" fill="#0b0b0d" />
      <path d="M0 440 L800 430" stroke="#fff" strokeOpacity=".12" strokeDasharray="30 30" />
      <g strokeLinecap="round" fill="none">
        <path d="M-60 455 L860 442" stroke="#ffe2cf" strokeWidth="3" strokeDasharray="70 160">
          <animate attributeName="stroke-dashoffset" from="230" to="0" dur="1.3s" repeatCount="indefinite" />
        </path>
        <path d="M-60 462 L860 450" stroke="#fff" strokeWidth="2" strokeOpacity=".6" strokeDasharray="40 200">
          <animate attributeName="stroke-dashoffset" from="240" to="0" dur="1.7s" repeatCount="indefinite" />
        </path>
        <path d="M860 476 L-60 486" stroke="#ff3b1f" strokeWidth="3" strokeDasharray="50 150">
          <animate attributeName="stroke-dashoffset" from="0" to="200" dur="1.2s" repeatCount="indefinite" />
        </path>
        <path d="M860 482 L-60 494" stroke="#ff6a45" strokeWidth="2" strokeOpacity=".7" strokeDasharray="30 220">
          <animate attributeName="stroke-dashoffset" from="0" to="250" dur="1.6s" repeatCount="indefinite" />
        </path>
      </g>
    </>
  );
}

/** AI section: customer → agent → CRM / calendar / WhatsApp, with moving dots. */
export function FlowContent() {
  const nodes: [number, number, string][] = [
    [60, 130, 'Customer'],
    [210, 130, 'Agent'],
    [360, 50, 'Your data'],
    [360, 130, 'Calendar'],
    [360, 210, 'WhatsApp'],
  ];
  const links = [
    [0, 1],
    [1, 2],
    [1, 3],
    [1, 4],
  ];
  return (
    <>
      {links.map(([a, b], i) => {
        const [x1, y1] = nodes[a];
        const [x2, y2] = nodes[b];
        return (
          <Fragment key={`l${i}`}>
            <path d={`M${x1 + 30} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2 - 30} ${y2}`} id={`fl${i}`} stroke="#34343b" fill="none" strokeWidth="1.5" />
            <circle r="4" fill="#ff4d2e">
              <animateMotion dur={`${(1.8 + i * 0.25).toFixed(2)}s`} repeatCount="indefinite" begin={i ? '.6s' : '0s'}>
                <mpath href={`#fl${i}`} />
              </animateMotion>
            </circle>
          </Fragment>
        );
      })}
      {nodes.map(([x, y, l], i) => (
        <Fragment key={`n${i}`}>
          <rect className="fnode" id={`fn${i}`} x={x - 30} y={y - 22} width="60" height="44" rx="12" fill={i === 1 ? '#ff4d2e' : '#1b1b1f'} stroke={i === 1 ? '#ff4d2e' : '#34343b'} />
          <text x={x} y={y + 40} fontSize="12" fill="#a19b91" textAnchor="middle" fontFamily="Manrope,sans-serif">
            {l}
          </text>
          <circle cx={x} cy={y} r={i === 1 ? 7 : 4} fill={i === 1 ? '#140804' : '#f2ede3'} />
        </Fragment>
      ))}
    </>
  );
}

const sitesIn = (c: string) => SITES.filter((s) => s[4] === c).length;

/** Billboard map: dotted India, "coming soon" cities and pulsing pins for live cities. */
export function IndiaMapContent() {
  return (
    <>
      <defs>
        <pattern id="mdots" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#3c3c44" />
        </pattern>
        <radialGradient id="mglow">
          <stop offset="0" stopColor="#ff4d2e" stopOpacity=".45" />
          <stop offset="1" stopColor="#ff4d2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path id="land" d={IN.d} fill="#16161a" stroke="#55525a" strokeWidth="1.4" strokeLinejoin="round" />
      <path d={IN.d} fill="url(#mdots)" />
      {Object.entries(IN.c)
        .filter(([c]) => !CITIES.includes(c))
        .map(([c, [x, y]]) => (
          <g key={c} className="soon">
            <circle cx={x} cy={y} r="4" fill="#5a565e" />
            <text x={LEFT[c] ? x - 10 : x + 10} y={y + 5} textAnchor={LEFT[c] ? 'end' : 'start'}>
              {c}
            </text>
          </g>
        ))}
      {CITIES.map((c, i) => {
        const [x, y] = IN.c[c];
        const n = sitesIn(c);
        const begin = `${(i * 0.4).toFixed(1)}s`;
        return (
          <g key={c} className="pin" data-city={c} tabIndex={0} role="button" aria-label={`${c}: ${n} sites`}>
            <circle cx={x} cy={y} r="46" fill="url(#mglow)" pointerEvents="none" />
            <circle cx={x} cy={y} r="8" fill="none" stroke="#ff4d2e" strokeWidth="2" pointerEvents="none">
              <animate attributeName="r" values="8;34" dur="2.2s" begin={begin} repeatCount="indefinite" />
              <animate attributeName="opacity" values=".9;0" dur="2.2s" begin={begin} repeatCount="indefinite" />
            </circle>
            <circle cx={x} cy={y} r="13" fill="transparent" />
            <circle className="core" cx={x} cy={y} r="7.5" fill="#ff4d2e" stroke="#f2ede3" strokeWidth="2.5" />
            <text x={LEFT[c] ? x - 16 : x + 16} y={y + 6} textAnchor={LEFT[c] ? 'end' : 'start'}>
              {`${c} · ${n}`}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** Small India map in the bento grid. */
export function BentoMapContent() {
  return (
    <>
      <path d={IN.d} fill="#1d1d22" stroke="#4a4750" strokeWidth="2" />
      {CITIES.map((c, i) => {
        const [x, y] = IN.c[c];
        return (
          <Fragment key={c}>
            <circle cx={x} cy={y} r="10" fill="none" stroke="#ff4d2e" strokeWidth="3">
              <animate attributeName="r" values="10;42" dur="2s" begin={`${i * 0.35}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0" dur="2s" begin={`${i * 0.35}s`} repeatCount="indefinite" />
            </circle>
            <circle cx={x} cy={y} r="10" fill="#ff4d2e" />
          </Fragment>
        );
      })}
    </>
  );
}
