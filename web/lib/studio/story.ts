// The pinned scroll story (four steps that also steer the hero swarm), the
// floating service previews that follow the pointer, and the background glow.
import { byId, children, qsa } from './dom';
import { FINE, RM } from './env';
import type { HeroCarousel } from './hero3d';
import { lenis } from './scroll';
import { SND } from './sound';

export function initStory(hero: HeroCarousel): void {
  const st = byId('story');
  const steps = qsa('.sstep');
  const dots = children(byId('sdots'));
  let si = -1;
  let inS = false;
  const go = (i: number): void => {
    if (i === si) return;
    si = i;
    steps.forEach((x, j) => x.classList.toggle('on', j === i));
    dots.forEach((x, j) => x.classList.toggle('on', j === i));
    hero.show(i + 1);
    if (inS) SND.whoosh(0.6, 0.18);
  };
  const onS = (): void => {
    if (st.hidden) return;
    const r = st.getBoundingClientRect();
    const p = -r.top / Math.max(1, r.height - innerHeight);
    if (p >= -0.02 && r.bottom > 0) {
      if (!inS) {
        inS = true;
        hero.stop();
      }
      go(Math.max(0, Math.min(3, Math.floor(p * 4))));
    } else if (inS && p < 0) {
      inS = false;
      si = -1;
      hero.show(0);
      hero.auto();
    } else if (inS) inS = false;
  };
  addEventListener('scroll', onS, { passive: true });
  go(0);
  si = -1;
  // Settle on the nearest step when scrolling stops.
  let snapT: ReturnType<typeof setTimeout> | undefined;
  const snap = (): void => {
    if (!lenis || st.hidden || document.documentElement.classList.contains('mopen')) return;
    const r = st.getBoundingClientRect();
    const span = r.height - innerHeight;
    const p = -r.top / span;
    if (p < 0.04 || p > 0.96) return;
    const i = Math.max(0, Math.min(3, Math.floor(p * 4)));
    const target = Math.round(scrollY + r.top + (span * (i + 0.5)) / 4);
    if (Math.abs(target - scrollY) > 6) lenis.scrollTo(target, { duration: 0.9, easing: (t) => 1 - Math.pow(1 - t, 3) });
  };
  lenis?.on('scroll', () => {
    clearTimeout(snapT);
    snapT = setTimeout(snap, 170);
  });
}

export function initFloatingPreviews(): void {
  const fl = byId('float');
  const kids = children(fl);
  let on = false;
  let fx = 0;
  let fy = 0;
  let ftx = 0;
  let fty = 0;
  let sc = 0;
  qsa('.srow').forEach((r) => {
    r.addEventListener('pointerenter', () => {
      on = true;
      kids.forEach((k, i) => k.classList.toggle('on', i === +(r.dataset.i ?? -1)));
    });
    r.addEventListener('pointerleave', () => (on = false));
  });
  addEventListener(
    'pointermove',
    (e) => {
      ftx = e.clientX;
      fty = e.clientY;
    },
    { passive: true },
  );
  const lt = byId<SVGElement>('liqt');
  const ld = byId<SVGElement>('liqd');
  let amp = 0;
  let fil = false;
  qsa('.srow').forEach((r) => r.addEventListener('pointerenter', () => (amp = 46)));
  const frame = (t = 0): void => {
    const dx = ftx - fx;
    const dy = fty - fy;
    fx += dx * 0.12;
    fy += dy * 0.12;
    sc += ((on ? 1 : 0) - sc) * 0.14;
    amp += (Math.min(70, Math.hypot(dx, dy) * 0.5) - amp) * 0.08;
    if (amp > 0.6 && sc > 0.02 && !RM) {
      if (!fil) {
        fl.style.filter = 'url(#liq)';
        fil = true;
      }
      ld.setAttribute('scale', amp.toFixed(1));
      lt.setAttribute('baseFrequency', `${(0.011 + 0.004 * Math.sin(t / 700)).toFixed(4)} ${(0.028 + 0.008 * Math.cos(t / 900)).toFixed(4)}`);
    } else if (fil) {
      fl.style.filter = '';
      fil = false;
    }
    fl.style.transform = `translate(${fx}px,${fy}px) rotate(${Math.max(-12, Math.min(12, dx * 0.05)).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    requestAnimationFrame(frame);
  };
  frame();
}

export function initGlow(): void {
  const gl = byId('glow');
  if (!FINE) return;
  let gx = innerWidth / 2;
  let gy = innerHeight / 2;
  let gtx = gx;
  let gty = gy;
  addEventListener(
    'pointermove',
    (e) => {
      gtx = e.clientX;
      gty = e.clientY;
      gl.classList.add('v');
    },
    { passive: true },
  );
  const frame = (): void => {
    gx += (gtx - gx) * 0.07;
    gy += (gty - gy) * 0.07;
    gl.style.transform = `translate(${gx}px,${gy}px)`;
    requestAnimationFrame(frame);
  };
  frame();
}
