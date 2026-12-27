// Quote builder: pick a service, answer three questions, get a price range that
// can be sent straight into the contact form.
import { gsap } from 'gsap';
import { QB, QKEYS, type QKey } from '@/lib/content/quote';
import { byId, children, closestFrom, h, input, qsa, setKids } from './dom';
import { RM } from './env';
import { SND } from './sound';

/** ₹ amount in Indian units: "₹1.2 lakh", "₹3 crore", "₹45,000". */
export const L = (n: number): string =>
  n >= 1e7
    ? '₹' + (n / 1e7).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '') + ' crore'
    : n >= 1e5
      ? '₹' + (n / 1e5).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '') + ' lakh'
      : '₹' + (Math.round(n / 100) * 100).toLocaleString('en-IN');

const isQKey = (k: string | undefined): k is QKey => !!k && (QKEYS as string[]).includes(k);

export function initQuote(route: (id: string) => void): void {
  let svc: QKey = 'ai';
  let st = 0;
  const ans: Partial<Record<QKey, number[] | null>> = {};
  const answers = (): number[] => {
    let a = ans[svc];
    if (!a) a = ans[svc] = QB[svc].q.map(() => 0);
    return a;
  };
  const calc = (): [number, number] => {
    const S = QB[svc];
    const a = answers();
    const first = S.q[0][1][a[0]];
    let lo = first[1];
    let hi = first[2] ?? first[1];
    for (let i = 1; i < S.q.length; i++) {
      const m = S.q[i][1][a[i]][1];
      lo *= m;
      hi *= m;
    }
    return [lo, hi];
  };
  const num = (el: HTMLElement, v: number): void => {
    const o = { v: +(el.dataset.v || 0) };
    el.dataset.v = String(v);
    if (!RM) gsap.to(o, { v, duration: 0.7, ease: 'power3.out', onUpdate: () => {
          el.textContent = L(o.v);
        } });
    else el.textContent = L(v);
  };
  const render = (): void => {
    const S = QB[svc];
    const a = answers();
    children(byId('qsteps')).forEach((x, i) => x.classList.toggle('on', i <= st));
    const next = byId('qnext');
    if (st < 3) {
      const [q, o] = S.q[st];
      setKids(
        byId('qstep'),
        h(
          'div',
          { className: 'step on' },
          h('div', { className: 'qn' }, `Question ${st + 1} of 3`),
          h('h3', null, q),
          h(
            'div',
            { className: 'opts' },
            ...o.map((x, i) => {
              const r = h('input', { attrs: { type: 'radio', name: 'qo', value: String(i) } });
              if (a[st] === i) r.setAttribute('checked', '');
              return h('label', null, r, h('span', null, x[0]));
            }),
          ),
        ),
      );
      next.textContent = st === 2 ? 'See my estimate' : 'Next';
    } else
      setKids(
        byId('qstep'),
        h(
          'div',
          { className: 'step on qdone' },
          h('div', { className: 'qn' }, 'Your estimate'),
          h('h3', null, `${S.n}, ready to send.`),
          h('p', null, "We'll reply within one working day with a fixed quote and next steps."),
          h(
            'div',
            { className: 'ctas' },
            h('button', { className: 'btn p', attrs: { type: 'button', id: 'qsend' } }, 'Send this to us'),
            h('button', { className: 'btn', attrs: { type: 'button', id: 'qre' } }, 'Start over'),
          ),
        ),
      );
    next.hidden = st === 3;
    byId('qback').style.visibility = st ? 'visible' : 'hidden';
    const [lo, hi] = calc();
    num(byId('qlo'), lo);
    num(byId('qhi'), hi);
    byId('qbar').style.width = Math.min(100, Math.max(6, (hi / S.max) * 100)) + '%';
    byId('qmon').textContent = S.mon ? `Plus ${L(S.mon[0])} to ${L(S.mon[1])} a month for hosting and support` : S.x || '';
    setKids(
      byId('qsum'),
      ...S.q.map(([q, o], i) => h('li', null, h('span', null, q), o[a[i]][0])),
      h('li', null, h('span', null, 'Timeline'), S.t),
    );
  };

  const tabs = byId('qtabs');
  tabs.addEventListener('click', (e) => {
    const b = closestFrom(e, 'button');
    if (!b || !isQKey(b.dataset.k)) return;
    svc = b.dataset.k;
    st = 0;
    children(tabs).forEach((x) => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-selected', String(x === b));
    });
    render();
    SND.blip(760, 0.1, 0.05, 'triangle', 1100);
  });
  const step = byId('qstep');
  step.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.name === 'qo') {
      answers()[st] = +e.target.value;
      render();
    }
  });
  byId('qnext').onclick = () => {
    st = Math.min(3, st + 1);
    render();
  };
  byId('qback').onclick = () => {
    st = Math.max(0, st - 1);
    render();
  };
  step.addEventListener('click', (e) => {
    if (closestFrom(e, '#qre')) {
      ans[svc] = null;
      st = 0;
      render();
    }
    if (closestFrom(e, '#qsend')) {
      const S = QB[svc];
      const a = answers();
      const [lo, hi] = calc();
      byId<HTMLSelectElement>('csvc').value = S.n;
      byId<HTMLTextAreaElement>('cmsg').value = `Estimate from the quote builder: ${L(lo)} to ${L(hi)}.\n` + S.q.map(([q, o], i) => `${q} ${o[a[i]][0]}`).join('\n');
      route('contact');
      setTimeout(() => input('cname').focus({ preventScroll: true }), 1200);
    }
  });
  qsa('[data-q]').forEach((a) =>
    a.addEventListener('click', () => {
      const b = tabs.querySelector<HTMLElement>(`[data-k="${a.dataset.q}"]`);
      if (b) b.click();
    }),
  );
  render();
}
