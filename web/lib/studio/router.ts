// In-page routing: the home page plus four service "pages" (sections shown one at
// a time), with a curtain transition between them. Hash links drive it.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SERVICE_IDS, SERVICE_NAMES, type ServiceId } from '@/lib/content/services';
import { byId, closestFrom, qsa } from './dom';
import { RM } from './env';
import { glide, jump } from './scroll';
import { SND } from './sound';

type View = ServiceId | 'home';
const isService = (id: string): id is ServiceId => (SERVICE_IDS as readonly string[]).includes(id);

let view: View = 'home';
let moving = false;

function showView(v: View): void {
  view = v;
  qsa('.vh').forEach((e) => (e.hidden = v !== 'home'));
  SERVICE_IDS.forEach((id) => (byId(id).hidden = id !== v));
  qsa('nav .links a').forEach((a) => a.classList.toggle('here', a.getAttribute('href') === '#' + v));
  ScrollTrigger.refresh();
  dispatchEvent(new Event('resize'));
}

function curtain(label: string, mid: () => void): Promise<void> {
  return new Promise((res) => {
    if (RM) {
      mid();
      res();
      return;
    }
    moving = true;
    byId('curt').textContent = label;
    SND.whoosh(1.1, 0.32);
    gsap
      .timeline({
        onComplete: () => {
          moving = false;
          res();
        },
      })
      .set(['#c1', '#c2'], { yPercent: 101 })
      .to('#c2', { yPercent: 0, duration: 0.55, ease: 'expo.inOut' })
      .to('#c1', { yPercent: 0, duration: 0.6, ease: 'expo.inOut' }, '-=.42')
      .from('#curt', { yPercent: 60, opacity: 0, duration: 0.5, ease: 'expo.out' }, '-=.25')
      .add(mid)
      .to('#c1', { yPercent: -101, duration: 0.7, ease: 'expo.inOut' }, '+=.25')
      .to('#c2', { yPercent: -101, duration: 0.7, ease: 'expo.inOut' }, '-=.6')
      .set(['#c1', '#c2'], { yPercent: 101 });
  });
}

/** Go to a view or to any element id, switching view (with the curtain) if needed. */
export async function route(id: string, anim = true): Promise<void> {
  if (moving) return;
  if (!id || id === 'top') id = 'home';
  let v: View = isService(id) ? id : 'home';
  let target: HTMLElement | null = null;
  if (id !== 'home' && !isService(id)) {
    target = document.getElementById(id);
    if (!target) return;
    const vs = target.closest('.vs');
    v = vs && isService(vs.id) ? vs.id : target.closest('.vh') ? 'home' : view;
  }
  if (v !== view) {
    const to = v;
    if (anim)
      await curtain(SERVICE_NAMES[to], () => {
        showView(to);
        jump(0);
      });
    else {
      showView(to);
      jump(0);
    }
  } else if (!target && anim) glide(0);
  const t = target;
  if (t) setTimeout(() => glide(t), v !== view || !anim ? 50 : 0);
}

export function initRouter(): void {
  document.addEventListener('click', (e) => {
    const a = closestFrom<HTMLAnchorElement>(e, 'a[href^="#"]');
    if (!a) return;
    const id = (a.getAttribute('href') ?? '#').slice(1);
    e.preventDefault();
    if (isService(id) || id === 'top') {
      if (location.hash !== '#' + id) location.hash = id;
      else void route(id);
    } else void route(id);
  });
  addEventListener('hashchange', () => void route(location.hash.slice(1)));
  const h = location.hash.slice(1);
  if (isService(h)) showView(h);
}

/** After the loader: honour a deep link to an element (e.g. #contact). */
export function routeInitialHash(): void {
  const h = location.hash.slice(1);
  if (h && !isService(h) && document.getElementById(h)) setTimeout(() => void route(h, false), 300);
}
