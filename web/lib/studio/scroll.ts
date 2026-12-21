// Smooth scrolling (Lenis, driven by GSAP's ticker so ScrollTrigger stays in
// sync). Stopped until the loader finishes. Off for reduced motion.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { RM } from './env';

export let lenis: Lenis | null = null;

export function initScroll(): void {
  if (RM) return;
  try {
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    l.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => l.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    l.stop();
    lenis = l;
  } catch {
    lenis = null;
  }
}

/** Jump without animation (used under the page-change curtain). */
export function jump(y: number | HTMLElement): void {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else scrollTo(0, typeof y === 'number' ? y : y.getBoundingClientRect().top + scrollY - 76);
}

/** Smooth scroll to a position or element (76px clears the nav bar). */
export function glide(y: number | HTMLElement): void {
  if (lenis) lenis.scrollTo(y, { offset: typeof y === 'number' ? 0 : -76, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else if (typeof y === 'number') scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  else y.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
}
