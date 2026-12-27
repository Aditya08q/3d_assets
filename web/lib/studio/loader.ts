// Intro loader: drones assemble the MARK wordmark while a counter runs to 100,
// then the page unlocks. Reduced motion skips straight to the page.
import { byId } from './dom';
import { DPR, RM } from './env';
import { ctx2d, sample, SHAPES, sprite } from './shapes';

type Flyer = { sx: number; sy: number; tx: number; ty: number; d: number; c: number; ph: number };

export function runLoader(boot: () => void): void {
  const fontsP = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
  if (RM) {
    void fontsP.then(boot);
    return;
  }
  const lc = byId<HTMLCanvasElement>('lcv');
  const x = ctx2d(lc);
  const W = innerWidth;
  const H = innerHeight;
  lc.width = W * DPR;
  lc.height = H * DPR;
  x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const N = W < 700 ? 520 : 950;
  const spr = [sprite('rgba(242,237,227,1)', 24), sprite('rgba(255,77,46,1)', 24)];
  let P: Flyer[] | null = null;
  let done = false;
  const t0 = performance.now();
  const ease = (t: number): number => 1 - Math.pow(1 - t, 3);
  void Promise.race([fontsP, new Promise((r) => setTimeout(r, 700))]).then(() => {
    const pts = sample(SHAPES.word, N, 2);
    const sc = Math.min(W / 400, H / 260) * 0.8;
    const ox = (W - 400 * sc) / 2;
    const oy = (H - 260 * sc) / 2 - H * 0.03;
    P = pts.map(([a, b], i) => {
      const g = Math.random() * 6.283;
      const r = Math.max(W, H) * (0.6 + Math.random() * 0.5);
      return { sx: W / 2 + Math.cos(g) * r, sy: H / 2 + Math.sin(g) * r, tx: ox + a * sc, ty: oy + b * sc, d: Math.random() * 0.4, c: i % 8 ? 0 : 1, ph: Math.random() * 6.3 };
    });
  });
  const tick = (now: number): void => {
    const T = (now - t0) / 2000;
    const n = Math.min(100, Math.round(T * 100));
    byId('lnum').textContent = String(n);
    byId('lbar').style.transform = `scaleX(${n / 100})`;
    x.clearRect(0, 0, W, H);
    if (P) {
      for (const p of P) {
        const k = ease(Math.max(0, Math.min(1, (T - p.d) / 0.6)));
        const X = p.sx + (p.tx - p.sx) * k;
        const Y = p.sy + (p.ty - p.sy) * k + Math.sin(now / 300 + p.ph) * (1 - k) * 8;
        x.globalAlpha = 0.3 + 0.7 * k;
        x.drawImage(spr[p.c], X - 7, Y - 7, 14, 14);
      }
      x.globalAlpha = 1;
    }
    if (T >= 0.85) byId('lmsg').textContent = 'Formation locked';
    if (T >= 1.12 && !done) {
      done = true;
      void fontsP.then(boot);
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(() => {
    if (document.body.classList.contains('lock')) boot();
  }, 5000);
}
