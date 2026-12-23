// Formations the drone swarms fly into. Each shape is drawn on a small offscreen
// canvas, then sampled into points: the hero 3D swarm, the drone-show sky and the
// loader all share these.

export const SW = 400;
export const SH = 260;

export type Point = [number, number];
type Draw = (x: CanvasRenderingContext2D) => void;

function ctx2d(c: HTMLCanvasElement, opts?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  const x = c.getContext('2d', opts);
  if (!x) throw new Error('2D canvas unavailable');
  return x;
}

/** n points spread over the opaque pixels of a drawing. */
export function sample(draw: Draw, n: number, step = 2): Point[] {
  const c = document.createElement('canvas');
  c.width = SW;
  c.height = SH;
  const x = ctx2d(c, { willReadFrequently: true });
  x.fillStyle = '#fff';
  x.strokeStyle = '#fff';
  x.lineCap = 'round';
  x.lineJoin = 'round';
  draw(x);
  const d = x.getImageData(0, 0, SW, SH).data;
  const pts: Point[] = [];
  for (let y = 0; y < SH; y += step) for (let X = 0; X < SW; X += step) if (d[(y * SW + X) * 4 + 3] > 128) pts.push([X, y]);
  for (let i = pts.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  const out: Point[] = [];
  for (let i = 0; i < n; i++) out.push(pts.length ? pts[i % pts.length] : [SW / 2, SH / 2]);
  return out;
}

const starP = (x: CanvasRenderingContext2D, cx: number, cy: number, R: number, r: number, k = 5): void => {
  x.beginPath();
  for (let i = 0; i < k * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / k;
    const q = i % 2 ? r : R;
    x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  }
  x.closePath();
};

export const SHAPES = {
  word: (x) => {
    x.font = '800 80px Syne, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('MARK', 200, 132);
  },
  chat: (x) => {
    x.beginPath();
    x.roundRect(80, 30, 240, 150, 44);
    x.fill();
    x.beginPath();
    x.moveTo(130, 170);
    x.lineTo(110, 235);
    x.lineTo(190, 175);
    x.fill();
    x.globalCompositeOperation = 'destination-out';
    [150, 200, 250].forEach((c) => {
      x.beginPath();
      x.arc(c, 105, 17, 0, 7);
      x.fill();
    });
    x.beginPath();
    x.roundRect(98, 48, 204, 114, 30);
    x.lineWidth = 6;
    x.stroke();
  },
  star: (x) => {
    starP(x, 200, 130, 120, 50);
    x.fill();
    x.globalCompositeOperation = 'destination-out';
    starP(x, 200, 130, 92, 36);
    x.fill();
    x.globalCompositeOperation = 'source-over';
    [
      [60, 40],
      [340, 60],
      [330, 220],
      [70, 210],
    ].forEach(([a, b]) => {
      starP(x, a, b, 16, 6, 4);
      x.fill();
    });
  },
  board: (x) => {
    x.lineWidth = 12;
    x.strokeRect(50, 24, 300, 150);
    x.lineWidth = 10;
    x.beginPath();
    [
      [150, 174, 150, 250],
      [250, 174, 250, 250],
      [90, 250, 310, 250],
    ].forEach(([a, b, c, d]) => {
      x.moveTo(a, b);
      x.lineTo(c, d);
    });
    x.stroke();
    x.font = '800 62px Syne, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('SALE', 200, 100);
  },
  heart: (x) => {
    x.beginPath();
    for (let t = 0; t < 7; t += 0.02) {
      const X = 16 * Math.sin(t) ** 3;
      const Y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      x.lineTo(200 + X * 7.2, 120 - Y * 7.2);
    }
    x.fill();
    x.globalCompositeOperation = 'destination-out';
    x.font = '700 40px Syne, sans-serif';
    x.textAlign = 'center';
    x.fillText('A + R', 200, 128);
  },
  launch: (x) => {
    x.font = '800 56px Syne, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('LAUNCH', 200, 100);
    x.font = '700 40px Syne, sans-serif';
    x.fillText('2027', 200, 185);
  },
  burst: (x) => {
    x.lineWidth = 5;
    [
      [130, 110, 70],
      [280, 90, 60],
      [210, 190, 50],
    ].forEach(([cx, cy, r]) => {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        x.beginPath();
        x.moveTo(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25);
        x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        x.stroke();
      }
    });
  },
  flag: (x) => {
    x.font = '800 46px Syne, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('JAI HIND', 200, 78);
    x.beginPath();
    x.arc(200, 180, 52, 0, 7);
    x.lineWidth = 6;
    x.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      x.beginPath();
      x.moveTo(200, 180);
      x.lineTo(200 + Math.cos(a) * 52, 180 + Math.sin(a) * 52);
      x.lineWidth = 2;
      x.stroke();
    }
  },
} satisfies Record<string, Draw>;

export type ShapeKey = keyof typeof SHAPES;

/** A soft glowing dot, used as the point sprite for every swarm. */
export function sprite(col: string, s: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = s * 2;
  const x = ctx2d(c);
  const a = (v: string): string => col.replace(/[\d.]+\)$/, v + ')');
  let g = x.createRadialGradient(s, s, 0, s, s, s);
  g.addColorStop(0, a('.22'));
  g.addColorStop(0.45, a('.06'));
  g.addColorStop(1, a('0'));
  x.fillStyle = g;
  x.fillRect(0, 0, s * 2, s * 2);
  x.fillStyle = col;
  x.beginPath();
  x.arc(s, s, s * 0.3, 0, 7);
  x.fill();
  g = x.createRadialGradient(s, s, 0, s, s, s * 0.3);
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(0.5, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.beginPath();
  x.arc(s, s, s * 0.3, 0, 7);
  x.fill();
  return c;
}

export { ctx2d };
