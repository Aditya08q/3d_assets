// English ⇄ Hindi toggle. Swaps every visible text node (and placeholders) for its
// translation, keeps the English original to switch back, and follows text that
// changes later (planners, quotes) with a MutationObserver. Choice is remembered.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { H1_HI, HI, RU, STH } from '@/lib/content/hindi';
import { byId, h, qsa } from './dom';
import { RM } from './env';
import { SND } from './sound';

const unit = (t: string): string => t.replace(/ lakh\b/g, ' लाख').replace(/ crore\b/g, ' करोड़');

function one(k: string): string | null {
  if (HI[k]) return HI[k];
  for (const [r, v] of RU)
    if (r.test(k))
      return unit(
        k.replace(r, (...m: string[]) =>
          v.replace(/\$(\d)/g, (_, i: string) => {
            const x = m[+i] || '';
            const bare = x.replace(/^, /, '');
            return HI[x] || (HI[bare] && ', ' + HI[bare]) || x;
          }),
        ),
      );
  return null;
}

function tr(t: string): string | null {
  const k = t.trim().replace(/\s+/g, ' ');
  if (!k) return null;
  const hit = one(k);
  if (hit) return hit;
  if (k.includes(' · ')) {
    const P = k.split(' · ');
    const o = P.map((x) => one(x) || x);
    if (o.some((x, i) => x !== P[i])) return o.join(' · ');
  }
  return null;
}

export function initI18n(): void {
  const ORIG = new WeakMap<Text, string>();
  const LAST = new WeakMap<Text, string>();
  const PH = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();
  let on = false;
  const skip = (n: Text): boolean => {
    const e = n.parentElement;
    return !e || !!e.closest('script,style,#msgs,#statement,#h1,#lang,textarea,.uad');
  };
  const doNode = (n: Text): void => {
    if (skip(n)) return;
    let o = ORIG.get(n);
    if (o == null || (LAST.has(n) && n.nodeValue !== LAST.get(n))) {
      o = n.nodeValue ?? '';
      ORIG.set(n, o);
    }
    if (on) {
      const t = tr(o);
      if (t) {
        const v = o.replace(o.trim(), t);
        if (n.nodeValue !== v) n.nodeValue = v;
        LAST.set(n, v);
      }
    } else if (n.nodeValue !== o) {
      n.nodeValue = o;
      LAST.set(n, o);
    }
  };
  const walk = (root: Node): void => {
    if (root instanceof Text) {
      doNode(root);
      return;
    }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = w.nextNode())) doNode(n as Text);
    if (root instanceof Element)
      qsa<HTMLInputElement | HTMLTextAreaElement>('[placeholder]', root).forEach((e) => {
        if (!PH.has(e)) PH.set(e, e.placeholder);
        const en = PH.get(e) ?? '';
        const t = on && HI[en];
        e.placeholder = t || en;
      });
  };
  const mo = new MutationObserver((ms) => {
    if (!on) return;
    for (const m of ms) {
      if (m.type === 'characterData') {
        const n = m.target as Text;
        if (LAST.get(n) !== n.nodeValue) {
          ORIG.set(n, n.nodeValue ?? '');
          LAST.delete(n);
          doNode(n);
        }
      } else
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1 || n.nodeType === 3) walk(n);
        });
    }
  });

  // The statement and headline are split into per-word/per-letter spans for
  // animation, so they swap as whole blocks instead of node by node.
  const st = byId('statement');
  const stEn = document.createDocumentFragment();
  const stHi = h('span');
  STH.split(' ').forEach((w, i) => {
    if (i) stHi.append(' ');
    stHi.append(h('span', { className: 'wd', attrs: { style: 'opacity:1' } }, w));
  });
  const H1 = qsa('#h1 .ln>span').map((sp, i) => [sp, document.createDocumentFragment(), h('span', null, H1_HI[i] || '')] as const);

  const apply = (v: boolean): void => {
    on = v;
    document.documentElement.lang = v ? 'hi' : 'en';
    try {
      localStorage.setItem('mark-lang', v ? 'hi' : 'en');
    } catch {
      /* storage blocked */
    }
    if (v) {
      mo.observe(document.body, { subtree: true, childList: true, characterData: true });
      if (!stEn.childNodes.length) {
        while (st.firstChild) stEn.appendChild(st.firstChild);
        st.appendChild(stHi);
      }
      H1.forEach(([sp, f, hi]) => {
        if (!f.childNodes.length) {
          while (sp.firstChild) f.appendChild(sp.firstChild);
          sp.appendChild(hi);
        }
      });
    } else {
      mo.disconnect();
      if (stEn.childNodes.length) {
        st.textContent = '';
        st.appendChild(stEn);
      }
      H1.forEach(([sp, f]) => {
        if (f.childNodes.length) {
          sp.textContent = '';
          sp.appendChild(f);
        }
      });
    }
    walk(document.body);
    const b = byId('lang');
    b.textContent = v ? 'EN' : 'हि';
    b.setAttribute('aria-pressed', String(v));
    b.setAttribute('aria-label', v ? 'View in English' : 'हिन्दी में देखें');
    b.lang = v ? 'en' : 'hi';
    setTimeout(() => ScrollTrigger.refresh(), 60);
  };
  byId('lang').addEventListener('click', () => {
    const v = !on;
    SND.blip(v ? 660 : 880, 0.12, 0.05, 'triangle', v ? 990 : 1320);
    if (RM) {
      apply(v);
      return;
    }
    document.body.classList.remove('lfade');
    void document.body.offsetWidth;
    document.body.classList.add('lfade');
    setTimeout(() => apply(v), 250);
  });
  let saved: string | null = null;
  try {
    saved = localStorage.getItem('mark-lang');
  } catch {
    /* storage blocked */
  }
  if (saved === 'hi') apply(true);
}
