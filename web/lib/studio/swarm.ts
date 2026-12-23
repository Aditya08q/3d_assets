// The 2D drone swarm on the drone-show "sky" canvas.
import { DPR, RM } from './env';
import { ctx2d, sample, SH, SHAPES, sprite, SW, type Point, type ShapeKey } from './shapes';

type Drone = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; c: number; ph: number; s: number };

export class Swarm {
  private readonly x: CanvasRenderingContext2D;
  private readonly cache: Partial<Record<ShapeKey, Point[]>> = {};
  private mouse: Point = [-1e4, -1e4];
  private readonly sp: HTMLCanvasElement[];
  private readonly p: Drone[];
  private k: ShapeKey | null = null;
  private w = 0;
  private h = 0;
  private vis = true;

  constructor(cv: HTMLCanvasElement, private readonly n: number) {
    this.x = ctx2d(cv);
    this.sp = [sprite('rgba(242,237,227,1)', 24), sprite('rgba(255,77,46,1)', 24), sprite('rgba(255,177,153,1)', 24)];
    this.p = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * 600,
      y: 500 + Math.random() * 100,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      c: i % 9 == 0 ? 1 : i % 13 == 0 ? 2 : 0,
      ph: Math.random() * 6.3,
      s: 0.5 + Math.random() * 0.5,
    }));
    new ResizeObserver(() => {
      const b = cv.getBoundingClientRect();
      this.w = b.width;
      this.h = b.height;
      cv.width = b.width * DPR;
      cv.height = b.height * DPR;
      this.x.setTransform(DPR, 0, 0, DPR, 0, 0);
      this.apply();
    }).observe(cv);
    const host = cv.parentElement;
    if (host) {
      host.addEventListener('pointermove', (e) => {
        const b = cv.getBoundingClientRect();
        this.mouse = [e.clientX - b.left, e.clientY - b.top];
      });
      host.addEventListener('pointerleave', () => (this.mouse = [-1e4, -1e4]));
      host.addEventListener('pointerdown', (e) => {
        const b = cv.getBoundingClientRect();
        const X = e.clientX - b.left;
        const Y = e.clientY - b.top;
        this.p.forEach((p) => {
          const dx = p.x - X;
          const dy = p.y - Y;
          const d = Math.sqrt(dx * dx + dy * dy) + 1;
          const f = Math.min(40, 2400 / d);
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        });
      });
    }
    new IntersectionObserver(([e]) => (this.vis = e.isIntersecting)).observe(cv);
  }

  set(k: ShapeKey): void {
    this.k = k;
    if (!this.cache[k]) this.cache[k] = sample(SHAPES[k], this.n);
    this.apply();
    if (!RM)
      this.p.forEach((p) => {
        p.vx += (Math.random() - 0.5) * 16;
        p.vy += (Math.random() - 0.5) * 16;
      });
  }

  private apply(): void {
    if (!this.k || !this.w) return;
    const pts = this.cache[this.k];
    if (!pts) return;
    const sc = Math.min(this.w / SW, (this.h - 90) / SH) * 0.85;
    const ox = (this.w - SW * sc) / 2;
    const oy = (this.h - 90 - SH * sc) / 2 + 20;
    pts.forEach(([a, b], i) => {
      const p = this.p[i];
      p.tx = ox + a * sc;
      p.ty = oy + b * sc;
      if (RM) {
        p.x = p.tx;
        p.y = p.ty;
      }
    });
  }

  frame(t: number): void {
    if (!this.vis || !this.w) return;
    const x = this.x;
    const [mx, my] = this.mouse;
    x.clearRect(0, 0, this.w, this.h);
    for (const p of this.p) {
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      p.vx = (p.vx + dx * 0.04) * 0.85;
      p.vy = (p.vy + dy * 0.04) * 0.85;
      const ex = p.x - mx;
      const ey = p.y - my;
      const d2 = ex * ex + ey * ey;
      if (d2 < 12100) {
        const f = ((12100 - d2) / 12100) * 4.5;
        const d = Math.sqrt(d2 + 1);
        p.vx += (ex / d) * f;
        p.vy += (ey / d) * f;
      }
      p.x += p.vx;
      p.y += p.vy + Math.sin(t / 900 + p.ph) * 0.12;
      x.globalAlpha = 0.55 + 0.45 * Math.sin(t / 400 + p.ph);
      const s = 8 * p.s;
      x.drawImage(this.sp[p.c], p.x - s, p.y - s, s * 2, s * 2);
    }
    x.globalAlpha = 1;
  }
}
