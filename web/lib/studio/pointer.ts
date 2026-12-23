// Nav bar hide-on-scroll, plus the pointer effects for precise pointers: custom
// cursor with labels, spark trail, headline letters that react to the cursor,
// magnetic buttons, spotlight + tilt cards and the billboard street parallax.
import { byId, closestFrom, qsa } from './dom';
import { DPR, FINE } from './env';
import { ctx2d } from './shapes';

type Spark = { x: number; y: number; vx: number; vy: number; l: number; c: string };

export function initNav(): void {
  let lastY = 0;
  addEventListener(
    'scroll',
    () => {
      if ((window as Window & { __nolock?: boolean }).__nolock) return;
      const y = scrollY;
      const nav = byId('nav');
      nav.classList.toggle('s', y > 40);
      nav.classList.toggle('h', y > innerHeight && y > lastY + 2);
      lastY = y;
    },
    { passive: true },
  );
}

/** Sets up the cursor and returns its per-frame update (called from the main loop). */
export function initPointer(): (t: number) => void {
  const curEl = byId('cur');
  const dotEl = byId('dot');
  const curL = byId('curl');
  let cx = 0;
  let cy = 0;
  let tx = -100;
  let ty = -100;
  const spk = byId<HTMLCanvasElement>('sparks');
  const sx = ctx2d(spk);
  const SP: Spark[] = [];
  let sw = 0;
  let sh = 0;
  new ResizeObserver(() => {
    sw = innerWidth;
    sh = innerHeight;
    spk.width = sw * DPR;
    spk.height = sh * DPR;
    sx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }).observe(document.documentElement);
  const chs = qsa('#h1 .ch');

  if (FINE) {
    document.documentElement.classList.add('cn');
    addEventListener('pointermove', (e) => {
      const dx = e.clientX - tx;
      const dy = e.clientY - ty;
      tx = e.clientX;
      ty = e.clientY;
      curEl.classList.add('v');
      dotEl.classList.add('v');
      dotEl.style.transform = `translate(${tx}px,${ty}px)`;
      const sp = Math.hypot(dx, dy);
      if (sp < 200 && !closestFrom(e, 'input,textarea,select')) {
        const n = Math.min(4, (sp / 7) | 0);
        for (let i = 0; i < n; i++)
          SP.push({
            x: tx - (dx * i) / n,
            y: ty - (dy * i) / n,
            vx: (Math.random() - 0.5) * 1.6 - dx * 0.04,
            vy: (Math.random() - 0.5) * 1.6 - dy * 0.04,
            l: 1,
            c: Math.random() < 0.65 ? '255,77,46' : '242,237,227',
          });
      }
      if (scrollY < innerHeight)
        for (const c of chs) {
          const r = c.getBoundingClientRect();
          const d = Math.hypot(r.left + r.width / 2 - tx, r.top + r.height / 2 - ty);
          const k = Math.max(0, 1 - d / 240);
          c.style.transform = k ? `translateY(${(-k * 22).toFixed(1)}px) rotate(${(((r.left + r.width / 2 - tx) / 240) * k * -8).toFixed(1)}deg)` : '';
          c.style.fontWeight = String(Math.round(800 - k * 380));
          c.style.color = k > 0.35 ? `color-mix(in srgb,var(--acc) ${Math.round(((k - 0.35) / 0.65) * 100)}%,var(--ink))` : '';
        }
    });
    byId('top').addEventListener('pointerleave', () =>
      chs.forEach((c) => {
        c.style.transform = '';
        c.style.fontWeight = '';
        c.style.color = '';
      }),
    );
    addEventListener('pointerdown', () => curEl.classList.add('down'));
    addEventListener('pointerup', () => curEl.classList.remove('down'));
    document.addEventListener('pointerover', (e) => {
      const lab = closestFrom(e, '[data-cur]');
      const lk = closestFrom(e, 'a,button,label,summary');
      const L = lk && !closestFrom(e, '.panel-s') ? '' : lab ? (lab.dataset.cur ?? '') : '';
      curL.textContent = L;
      curEl.classList.toggle('big', !!L);
      curEl.classList.toggle('link', !L && !!lk);
    });
    qsa('.mag').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.3}px,${(e.clientY - r.top - r.height / 2) * 0.4}px)`;
      });
      b.addEventListener('pointerleave', () => (b.style.transform = ''));
    });
    qsa('.btile,.panel,.panel-s .tx,.tier,.proc>div,.formats>div,.mats button').forEach((el) => {
      el.classList.add('spot');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', e.clientX - r.left + 'px');
        el.style.setProperty('--my', e.clientY - r.top + 'px');
        el.classList.add('lit');
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mx', '-600px');
        el.classList.remove('lit');
      });
    });
    qsa('.tier,.proc>div,.formats>div,.btile').forEach((c) => c.classList.add('tilt'));
    qsa('.tilt').forEach((c) => {
      const art = c.querySelector<SVGElement>('.art svg');
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        const a = c.classList.contains('panel-s') ? 5 : 9;
        c.style.transform = `perspective(1100px) rotateY(${x * a}deg) rotateX(${-y * a}deg) translateZ(0)`;
        if (art) art.style.transform = `scale(1.08) translate(${-x * 22}px,${-y * 16}px)`;
      });
      c.addEventListener('pointerleave', () => {
        c.style.transform = '';
        if (art) art.style.transform = '';
      });
    });
    const st = byId('street');
    const ss = byId<SVGSVGElement>('streetsvg');
    const bbx = st.querySelector<HTMLElement>('.bb');
    st.addEventListener('pointermove', (e) => {
      const r = st.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ss.style.transform = `scale(1.06) translate(${-x * 18}px,${-y * 10}px)`;
      if (bbx) bbx.style.transform = `translateX(-50%) translate(${x * 26}px,${y * 14}px) rotateY(${x * 10}deg)`;
    });
    st.addEventListener('pointerleave', () => {
      ss.style.transform = '';
      if (bbx) bbx.style.transform = '';
    });
  }

  const sparks = (): void => {
    sx.clearRect(0, 0, sw, sh);
    for (let i = SP.length - 1; i >= 0; i--) {
      const p = SP[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.03;
      p.l -= 0.028;
      if (p.l <= 0) {
        SP.splice(i, 1);
        continue;
      }
      sx.fillStyle = `rgba(${p.c},${p.l.toFixed(2)})`;
      sx.beginPath();
      sx.arc(p.x, p.y, 2.2 * p.l + 0.4, 0, 7);
      sx.fill();
    }
    if (SP.length > 260) SP.splice(0, SP.length - 260);
  };

  return () => {
    if (!FINE) return;
    cx += (tx - cx) * 0.16;
    cy += (ty - cy) * 0.16;
    curEl.style.transform = `translate(${cx}px,${cy}px)`;
    sparks();
  };
}
