// Animated SVG illustrations for the four services. Each is drawn three times on
// the page (service list, floating preview, menu preview), so ids take a prefix
// to stay unique. Random detail uses a fixed seed: identical on server and client.
import { Fragment, type JSX } from 'react';
import { seeded } from '@/lib/rng';
import type { ServiceId } from '@/lib/content/services';

type P = { p?: string };

function ArtAI({ p = '' }: P) {
  const N: [number, number, string][] = [
    [80, 90, 'CRM'],
    [70, 300, 'Email'],
    [520, 80, 'Orders'],
    [540, 250, 'Calendar'],
    [470, 350, 'Payments'],
    [110, 200, 'WhatsApp'],
  ];
  return (
    <svg viewBox="0 0 600 400">
      <defs>
        <linearGradient id={`${p}a1`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b1510" />
          <stop offset="1" stopColor="#0d0d10" />
        </linearGradient>
        <radialGradient id={`${p}a2`}>
          <stop offset="0" stopColor="#ff4d2e" stopOpacity=".45" />
          <stop offset="1" stopColor="#ff4d2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="400" fill={`url(#${p}a1)`} />
      <circle cx="300" cy="200" r="230" fill={`url(#${p}a2)`} />
      {N.map(([x, y], i) => (
        <path key={i} id={`${p}ap${i}`} d={`M${x} ${y} Q${(x + 300) / 2} ${y < 200 ? y + 70 : y - 70} 300 200`} stroke="#4a2c25" strokeWidth="1.2" fill="none" />
      ))}
      {N.map(([x, y, l], i) => (
        <Fragment key={i}>
          <circle r="4" fill="#ff4d2e">
            <animateMotion dur={`${2.4 + i * 0.35}s`} repeatCount="indefinite">
              <mpath href={`#${p}ap${i}`} />
            </animateMotion>
          </circle>
          <circle cx={x} cy={y} r="24" fill="#17171b" stroke="#3a3a42" />
          <circle cx={x} cy={y} r="5" fill="#f2ede3" />
          <text x={x} y={y + 44} fill="#a19b91" fontSize="13" textAnchor="middle" fontFamily="Manrope,sans-serif">
            {l}
          </text>
        </Fragment>
      ))}
      <rect x="200" y="88" width="200" height="224" rx="24" fill="#141417" stroke="#3a3a42" />
      <path d="M200 112a24 24 0 0 1 24-24h152a24 24 0 0 1 24 24v22H200z" fill="#1d1d22" />
      <circle cx="228" cy="112" r="11" fill="#ff4d2e" />
      <rect x="246" y="104" width="74" height="7" rx="3.5" fill="#d9d3c9" />
      <rect x="246" y="116" width="44" height="5" rx="2.5" fill="#56534e" />
      <rect x="216" y="148" width="130" height="30" rx="12" fill="#26262b">
        <animate attributeName="width" values="0;130;130" keyTimes="0;.12;1" dur="6s" repeatCount="indefinite" />
      </rect>
      <rect x="268" y="188" width="116" height="26" rx="12" fill="#f2ede3" opacity="0">
        <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.3;.34;1" dur="6s" repeatCount="indefinite" />
      </rect>
      <rect x="216" y="224" width="150" height="46" rx="12" fill="#26262b" opacity="0">
        <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.58;.62;1" dur="6s" repeatCount="indefinite" />
      </rect>
      <g fill="#a19b91">
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={232 + i * 10} cy="288" r="3">
            <animate attributeName="opacity" values=".2;1;.2" dur="1s" begin={`${i * 0.2}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
    </svg>
  );
}

function ArtDR({ p = '' }: P) {
  const rnd = seeded(3);
  const stars = Array.from({ length: 110 }, () => ({
    cx: (rnd() * 600) | 0,
    cy: (rnd() * 260) | 0,
    r: (rnd() * 1.2 + 0.3).toFixed(1),
    o: (rnd() * 0.7 + 0.1).toFixed(2),
  }));
  const ring = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    return { cx: (300 + Math.cos(a) * 125).toFixed(1), cy: (160 + Math.sin(a) * 80).toFixed(1), fill: i % 5 ? '#f2ede3' : '#ff4d2e', dur: `${(1.4 + (i % 7) * 0.2).toFixed(1)}s` };
  });
  const heart = Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2;
    const X = 16 * Math.sin(t) ** 3;
    const Y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return { cx: (300 + X * 3.4).toFixed(1), cy: (158 - Y * 3.4).toFixed(1) };
  });
  let cr = 'M0 400 ';
  for (let x = 0; x <= 600; x += 12) {
    const h = rnd() * 14 + (x % 36 === 0 ? 10 : 0);
    cr += `L${x} ${(372 - h).toFixed(0)} Q${x + 6} ${(360 - h).toFixed(0)} ${x + 12} ${(372 - h).toFixed(0)} `;
  }
  cr += 'L600 400Z';
  return (
    <svg viewBox="0 0 600 400">
      <defs>
        <linearGradient id={`${p}d1`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06060a" />
          <stop offset=".7" stopColor="#15101a" />
          <stop offset="1" stopColor="#3f1a10" />
        </linearGradient>
        <radialGradient id={`${p}d2`}>
          <stop offset="0" stopColor="#ffb199" stopOpacity=".3" />
          <stop offset="1" stopColor="#ffb199" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="400" fill={`url(#${p}d1)`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill="#fff" opacity={s.o} />
      ))}
      <circle cx="520" cy="60" r="20" fill="#efe6d6" />
      <circle cx="300" cy="160" r="180" fill={`url(#${p}d2)`} />
      <g>
        {ring.map((d, i) => (
          <circle key={i} cx={d.cx} cy={d.cy} r="3" fill={d.fill}>
            <animate attributeName="opacity" values=".35;1;.35" dur={d.dur} repeatCount="indefinite" />
          </circle>
        ))}
        {heart.map((d, i) => (
          <circle key={`h${i}`} cx={d.cx} cy={d.cy} r="2.6" fill="#ffb199" />
        ))}
        <animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="5s" repeatCount="indefinite" />
      </g>
      <path d={cr} fill="#050506" />
    </svg>
  );
}

function ArtBB({ p = '' }: P) {
  const rnd = seeded(5);
  const sky: { x: number; y: number; w: number; h: number }[] = [];
  for (let x = 0; x < 600; ) {
    const w = 20 + rnd() * 50;
    const h = 40 + rnd() * 110;
    sky.push({ x: x | 0, y: (300 - h) | 0, w: w | 0, h: h | 0 });
    x += w + 2;
  }
  return (
    <svg viewBox="0 0 600 400">
      <defs>
        <linearGradient id={`${p}b1`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a0d12" />
          <stop offset=".45" stopColor="#6a2414" />
          <stop offset=".72" stopColor="#ff6b3d" />
          <stop offset="1" stopColor="#ffc09a" />
        </linearGradient>
      </defs>
      <rect width="600" height="400" fill={`url(#${p}b1)`} />
      <circle cx="440" cy="268" r="46" fill="#ffd9b8" opacity=".85" />
      {sky.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill="#1e0f10" opacity=".92" />
      ))}
      <rect x="0" y="300" width="600" height="100" fill="#0c0b0d" />
      <path d="M0 338 L600 330" stroke="#fff" strokeOpacity=".1" strokeDasharray="24 24" />
      <g strokeLinecap="round" fill="none">
        <path d="M-40 352 L640 344" stroke="#ffe2cf" strokeWidth="3" strokeDasharray="60 140">
          <animate attributeName="stroke-dashoffset" from="200" to="0" dur="1.4s" repeatCount="indefinite" />
        </path>
        <path d="M640 372 L-40 380" stroke="#ff3b1f" strokeWidth="3" strokeDasharray="40 120">
          <animate attributeName="stroke-dashoffset" from="0" to="160" dur="1.1s" repeatCount="indefinite" />
        </path>
      </g>
      <rect x="236" y="200" width="10" height="110" fill="#111" />
      <rect x="354" y="200" width="10" height="110" fill="#111" />
      <rect x="150" y="70" width="300" height="136" rx="4" fill="#111114" />
      <rect x="158" y="78" width="284" height="120" fill="#ff4d2e">
        <animate attributeName="fill" values="#ff4d2e;#f2ede3;#1d3b2f" dur="9s" repeatCount="indefinite" calcMode="discrete" />
      </rect>
      <text x="178" y="132" fontFamily="Syne,sans-serif" fontWeight="800" fontSize="30" fill="#140804">
        YOUR BRAND
        <animate attributeName="fill" values="#140804;#0b0b0d;#f2ede3" dur="9s" repeatCount="indefinite" calcMode="discrete" />
      </text>
      <text x="178" y="162" fontFamily="Manrope,sans-serif" fontSize="15" fill="#140804" opacity=".8">
        Seen by the whole city
        <animate attributeName="fill" values="#140804;#0b0b0d;#f2ede3" dur="9s" repeatCount="indefinite" calcMode="discrete" />
      </text>
    </svg>
  );
}

function ArtPR({ p = '' }: P) {
  return (
    <svg viewBox="0 0 600 400">
      <defs>
        <linearGradient id={`${p}p1`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1a1f" />
          <stop offset="1" stopColor="#0b0b0d" />
        </linearGradient>
        <linearGradient id={`${p}p2`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c93a20" />
          <stop offset=".5" stopColor="#ff6a45" />
          <stop offset="1" stopColor="#b8321a" />
        </linearGradient>
        <clipPath id={`${p}pc`}>
          <rect x="200" y="300" width="200" height="0">
            <animate attributeName="y" values="300;160;160" keyTimes="0;.85;1" dur="7s" repeatCount="indefinite" />
            <animate attributeName="height" values="0;140;140" keyTimes="0;.85;1" dur="7s" repeatCount="indefinite" />
          </rect>
        </clipPath>
      </defs>
      <rect width="600" height="400" fill={`url(#${p}p1)`} />
      <rect x="120" y="40" width="16" height="290" fill="#2a2a30" />
      <rect x="464" y="40" width="16" height="290" fill="#2a2a30" />
      <rect x="110" y="30" width="380" height="18" rx="4" fill="#33333a" />
      <rect x="160" y="300" width="280" height="14" rx="3" fill="#2e2e34" />
      <rect x="130" y="314" width="340" height="40" rx="6" fill="#1d1d22" />
      <circle cx="440" cy="334" r="5" fill="#ff4d2e" />
      <rect x="150" y="328" width="80" height="12" rx="3" fill="#111" />
      <g clipPath={`url(#${p}pc)`}>
        <path d="M232 300 C232 228 262 190 300 160 C338 190 368 228 368 300Z" fill={`url(#${p}p2)`} />
        {Array.from({ length: 28 }, (_, i) => (
          <line key={i} x1="200" x2="400" y1={300 - i * 5} y2={300 - i * 5} stroke="#7a1d0c" strokeOpacity=".35" />
        ))}
      </g>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 140;0 0;0 0" keyTimes="0;.85;1" dur="7s" repeatCount="indefinite" />
        <rect x="136" y="148" width="328" height="10" fill="#3a3a42" />
        <g>
          <animateTransform attributeName="transform" type="translate" values="-60 0;60 0;-60 0" dur="1.2s" repeatCount="indefinite" />
          <rect x="282" y="130" width="36" height="34" rx="4" fill="#4a4a52" />
          <path d="M294 164 L306 164 L300 176Z" fill="#ff8a6a" />
          <circle cx="300" cy="179" r="3" fill="#ffd0bd">
            <animate attributeName="opacity" values="1;.3;1" dur=".4s" repeatCount="indefinite" />
          </circle>
        </g>
      </g>
    </svg>
  );
}

const ARTS: Record<ServiceId, (props: P) => JSX.Element> = { ai: ArtAI, drones: ArtDR, billboards: ArtBB, print: ArtPR };

export default function ServiceArt({ id, prefix = '' }: { id: ServiceId; prefix?: string }) {
  const Art = ARTS[id];
  return <Art p={prefix} />;
}
