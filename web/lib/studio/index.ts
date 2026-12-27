// Site behaviour, wired onto the React-rendered markup once after hydration
// (components/StudioRuntime). Each feature lives in its own typed module; this
// file only decides the order they start in, which matters: later features
// read state set up by earlier ones (e.g. the story steers the hero swarm).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { NotSent, send } from '@/lib/orders/send';
import { initAdPreview, initBillboards } from './billboards';
import { initChat } from './chat';
import { attach, attached, forgetUpload, sendAttached, tooBig } from './brief';
import { choreo } from './choreo';
import { byId, h, input, qsa, setKids } from './dom';
import { DroneSky } from './drones';
import { RM } from './env';
import { HeroCarousel, type Hero } from './hero3d';
import { initI18n } from './i18n';
import { runLoader } from './loader';
import { initDusk, initMenu } from './menu';
import { initNav, initPointer } from './pointer';
import { initPrinter } from './printer';
import { initQuote } from './quote';
import { initRouter, route, routeInitialHash } from './router';
import { initScroll, lenis } from './scroll';
import { initSound } from './sound';
import { initFloatingPreviews, initGlow, initStory } from './story';

gsap.registerPlugin(ScrollTrigger);

function initContact(): void {
  qsa('[data-p]').forEach((a) =>
    a.addEventListener('click', () => {
      byId<HTMLSelectElement>('csvc').value = a.dataset.p ?? '';
    }),
  );
  const form = byId<HTMLFormElement>('cform');
  let busy = false;
  const say = (text: string): void => setKids(byId('cdone'), h('div', { className: 'done' }, text));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    say(attached() ? 'Sending your file…' : 'Sending…');
    sendAttached()
      .then((files) =>
        send({
          files,
          kind: 'enquiry',
          name: input('cname').value,
          email: input('cemail').value,
          service: byId<HTMLSelectElement>('csvc').value,
          timeline: byId<HTMLSelectElement>('ctime').value,
          message: byId<HTMLTextAreaElement>('cmsg').value.slice(0, 3800) + tooBig(),
          website: input('cweb').value,
        }),
      )
      .then(({ ref }) => {
        say(`Got it, thank you. Your reference is ${ref}.`);
        form.reset();
        attach();
      })
      .catch((x: unknown) => {
        if (x instanceof NotSent && x.field === 'File') forgetUpload();
        say(x instanceof Error ? x.message : 'Something went wrong. Try again.');
      })
      .finally(() => (busy = false));
  });
}

/** Phones: tilting the device steers the hero drone (asks permission on iOS). */
function initPhoneTilt(hero: Hero): void {
  if (RM || !matchMedia('(pointer:coarse)').matches || !('DeviceOrientationEvent' in window)) return;
  let on = false;
  let b0: number | null = null;
  let gx = 0;
  let gy = 0;
  let sx = 0;
  let sy = 0;
  const onTilt = (e: DeviceOrientationEvent): void => {
    if (e.gamma == null || e.beta == null) return;
    if (b0 == null) b0 = e.beta;
    gx = Math.max(-1, Math.min(1, e.gamma / 28));
    gy = Math.max(-1, Math.min(1, -(e.beta - b0) / 22));
    if (!on) {
      on = true;
      const f = (): void => {
        sx += (gx - sx) * 0.12;
        sy += (gy - sy) * 0.12;
        hero.tilt(sx, sy);
        requestAnimationFrame(f);
      };
      f();
    }
  };
  const start = (): void => addEventListener('deviceorientation', onTilt);
  const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (typeof DOE.requestPermission === 'function') {
    const request = DOE.requestPermission.bind(DOE);
    const ask = (): void => {
      request()
        .then((r) => {
          if (r === 'granted') start();
        })
        .catch(() => {});
      removeEventListener('touchend', ask);
    };
    addEventListener('touchend', ask, { once: true });
  } else start();
}

export function initStudio(): void {
  const hero = new HeroCarousel();
  const sky = new DroneSky();
  initChat();
  initBillboards();
  const printer = initPrinter();
  initAdPreview();
  initQuote((id) => void route(id));
  initPhoneTilt(hero.scene);
  initI18n();
  initContact();
  initNav();
  const cursor = initPointer();
  if (RM) qsa<SVGSVGElement>('svg').forEach((s) => s.pauseAnimations?.());
  initSound();
  initScroll();
  initRouter();
  initStory(hero);
  initFloatingPreviews();
  initGlow();
  initMenu();
  initDusk(hero.scene);

  const loop = (t: number): void => {
    cursor(t);
    hero.scene.frame(t);
    sky.swarm.frame(t);
    printer.frame(t);
    requestAnimationFrame(loop);
  };
  const boot = (): void => {
    document.body.classList.remove('lock');
    lenis?.start();
    routeInitialHash();
    const l = document.getElementById('loader');
    if (l) {
      l.classList.add('out');
      setTimeout(() => l.remove(), 1100);
    }
    choreo();
    hero.show(0);
    hero.auto();
    sky.set('wedding');
    sky.cycle();
  };
  requestAnimationFrame(loop);
  runLoader(boot);
}

