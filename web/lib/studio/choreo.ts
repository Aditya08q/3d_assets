// Scroll choreography (GSAP + ScrollTrigger): headline entrance, parallax,
// word-by-word statement, counters, reveals and the India outline draw-in.
// Reduced motion: everything is simply shown.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { qsa } from './dom';
import { RM } from './env';

export function choreo(): void {
  if (RM) {
    qsa('.wd').forEach((w) => (w.style.opacity = '1'));
    return;
  }
  gsap.from('#h1 .ln>span', { yPercent: 110, duration: 1.3, stagger: 0.1, ease: 'expo.out' });
  gsap.from('.hfade', { y: 30, opacity: 0, duration: 1, stagger: 0.12, delay: 0.45, ease: 'power3.out' });
  gsap.from('#hud', { opacity: 0, duration: 1, delay: 0.8 });
  gsap.to('.hero .in', { yPercent: -16, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('#skyline', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.wd', { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '#statement', start: 'top 80%', end: 'bottom 50%', scrub: true } });
  qsa('.cnt').forEach((el) => {
    const n = +(el.dataset.n ?? 0);
    const o = { v: 0 };
    gsap.to(o, { v: n, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' }, onUpdate: () => {
        el.textContent = String(Math.round(o.v));
      } });
  });
  qsa('.rv').forEach((el) => gsap.from(el, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  gsap.from('.contact h2', { yPercent: 30, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 75%' } });
  const land = document.getElementById('land');
  if (land instanceof SVGPathElement) {
    const L = land.getTotalLength();
    gsap.fromTo(land, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', scrollTrigger: { trigger: '#mapp', start: 'top 85%' } });
  }
  addEventListener('load', () => ScrollTrigger.refresh());
}
