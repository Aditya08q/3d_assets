// Full-screen menu (with service previews) and the dusk/night lighting toggle.
import { SERVICE_IDS } from '@/lib/content/services';
import { MENU } from '@/lib/content/services';
import { byId, children, closestFrom, qsa } from './dom';
import type { Hero } from './hero3d';
import { lenis } from './scroll';
import { SND } from './sound';

export function initMenu(): void {
  const pv = (i: number): number => (SERVICE_IDS as readonly string[]).indexOf(MENU[i][0]);
  const prevs = children(byId('mprev'));
  const menu = byId('menu');
  const mb = byId('mbtn');
  const H = document.documentElement;
  let open = false;
  const show = (i: number): void => {
    const k = pv(i);
    prevs.forEach((d, j) => d.classList.toggle('on', j === k + 1));
  };
  const set = (v: boolean): void => {
    open = v;
    menu.classList.toggle('open', v);
    H.classList.toggle('mopen', v);
    mb.setAttribute('aria-expanded', String(v));
    menu.setAttribute('aria-hidden', String(!v));
    const label = mb.querySelector('span');
    if (label) label.textContent = v ? 'Close' : 'Menu';
    qsa('.mi', menu).forEach((a) => (a.tabIndex = v ? 0 : -1));
    if (lenis) {
      if (v) lenis.stop();
      else lenis.start();
    }
    SND.whoosh(0.7, 0.22);
    if (v) {
      show(0);
      setTimeout(() => menu.querySelector<HTMLElement>('.mi')?.focus({ preventScroll: true }), 400);
    } else mb.focus({ preventScroll: true });
  };
  mb.addEventListener('click', () => set(!open));
  const onItem = (e: Event): void => {
    const a = closestFrom(e, '.mi');
    if (a) show(+(a.dataset.i ?? 0));
  };
  menu.addEventListener('pointerover', onItem);
  menu.addEventListener('focusin', onItem);
  menu.addEventListener(
    'click',
    (e) => {
      if (closestFrom(e, '.mi')) set(false);
    },
    true,
  );
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) set(false);
  });
}

export function initDusk(hero: Hero): void {
  const H = document.documentElement;
  const b = byId('dn');
  const apply = (d: boolean, snd: boolean): void => {
    H.classList.toggle('dusk', d);
    b.setAttribute('aria-pressed', String(d));
    b.setAttribute('aria-label', d ? 'Switch to night lighting' : 'Switch to dusk lighting');
    hero.dusk(d);
    if (snd) SND.whoosh(1.2, 0.2);
    try {
      localStorage.setItem('mark-light', d ? 'dusk' : 'night');
    } catch {
      /* storage blocked */
    }
  };
  let d0 = false;
  try {
    d0 = localStorage.getItem('mark-light') === 'dusk';
  } catch {
    /* storage blocked */
  }
  apply(d0, false);
  b.addEventListener('click', () => apply(!H.classList.contains('dusk'), true));
}
