// Billboards: rotating demo creatives, the week-by-week site planner, the India
// map (filter + tooltip), and "preview your ad" on the street scene.
import { AD_COLOURS, SITES } from '@/lib/content/billboards';
import { byId, children, closestFrom, h, input, qsa, setKids } from './dom';
import { RM } from './env';
import { SND } from './sound';

function rotateAds(): void {
  let ai = 0;
  if (RM) return;
  setInterval(() => {
    const a = qsa('.ad', byId('frame'));
    a[ai].style.zIndex = '0';
    ai = (ai + 1) % a.length;
    a[ai].classList.remove('on');
    a[ai].style.zIndex = '1';
    void a[ai].offsetWidth;
    a[ai].classList.add('on');
    setTimeout(
      () =>
        a.forEach((x, i) => {
          if (i !== ai) x.classList.remove('on');
        }),
      1150,
    );
  }, 3800);
}

/** Next eight Mondays. Rendered in the browser: the dates depend on today. */
function weeks(): Date[] {
  const now = new Date();
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((8 - now.getDay()) % 7 || 7));
  return Array.from({ length: 8 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(d.getDate() + i * 7);
    return d;
  });
}

const booked = (s: number, w: number): boolean => (s * 7 + w * 3) % 5 === 0 || (s + w) % 7 === 3;

function planner(): void {
  const WEEKS = weeks();
  byId('wkl').textContent = `Weeks starting ${WEEKS[0].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
  const maxF = Math.max(...SITES.map((s) => s[2]));
  setKids(
    byId('sites'),
    ...SITES.map(([n, t, f, p, c], s) => {
      const row = h(
        'div',
        { className: 'site' },
        h(
          'div',
          null,
          h('b', null, n),
          h('small', null, `${c} · ${t} · ${(f / 1000).toFixed(0)}k daily views · ₹${p} lakh/week`),
          h('div', { className: 'bar' }, h('i', { style: { width: `${(f / maxF) * 100}%` } })),
        ),
        h(
          'div',
          { className: 'wk' },
          ...WEEKS.map((d, w) => {
            const b = h('button', { attrs: { type: 'button', 'data-k': `${s}-${w}` } }, String(d.getDate()));
            if (booked(s, w)) {
              b.className = 'x';
              b.disabled = true;
              b.setAttribute('aria-label', 'Booked');
            } else b.setAttribute('aria-label', `${n}, week of ${d.toLocaleDateString()}`);
            return b;
          }),
        ),
      );
      row.dataset.city = c;
      return row;
    }),
  );
  const sel = new Set<string>();
  byId('sites').addEventListener('click', (e) => {
    const b = closestFrom<HTMLButtonElement>(e, 'button');
    if (!b || b.disabled) return;
    const k = b.dataset.k ?? '';
    if (sel.has(k)) sel.delete(k);
    else sel.add(k);
    b.classList.toggle('sel');
    let cost = 0;
    let imp = 0;
    sel.forEach((key) => {
      const s = SITES[+key.split('-')[0]];
      cost += s[3];
      imp += s[2] * 7;
    });
    byId('bsum').textContent = sel.size ? `${sel.size} week${sel.size > 1 ? 's' : ''} · ₹${cost.toFixed(2)} lakh` : 'No weeks yet';
    byId('bimp').textContent = sel.size ? `About ${(imp / 1e6).toFixed(1)} million estimated views` : 'Tap free weeks to plan a campaign';
  });
}

function map(): void {
  let city = '';
  const setCity = (c: string): void => {
    city = city === c ? '' : c;
    qsa('.pin').forEach((p) => p.classList.toggle('on', p.dataset.city === city));
    qsa('#sites .site').forEach((r) => r.classList.toggle('off', !!city && r.dataset.city !== city));
    const list = SITES.filter((s) => !city || s[4] === city);
    byId('mapsel').textContent = `${city || 'All cities'} · ${list.length} sites · ${(list.reduce((a, s) => a + s[2], 0) / 1e6).toFixed(2)}M daily views`;
    byId('mapall').hidden = !city;
    SND.blip(900, 0.12, 0.06, 'triangle', 1400);
  };
  setCity('');
  const m = byId('map');
  m.addEventListener('click', (e) => {
    const g = closestFrom(e, '.pin');
    if (g) setCity(g.dataset.city ?? '');
  });
  m.addEventListener('keydown', (e) => {
    const g = closestFrom(e, '.pin');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      setCity(g.dataset.city ?? '');
    }
  });
  byId('mapall').onclick = () => setCity(city);
  const tip = byId('tip');
  const mw = tip.parentElement;
  m.addEventListener('pointerover', (e) => {
    const g = closestFrom(e, '.pin');
    const core = g?.querySelector('.core');
    if (!g || !core || !mw) {
      tip.classList.remove('v');
      return;
    }
    const c = g.dataset.city ?? '';
    const L = SITES.filter((s) => s[4] === c);
    const r = core.getBoundingClientRect();
    const b = mw.getBoundingClientRect();
    setKids(tip, h('b', null, c), h('br'), `${L.length} sites · ${(L.reduce((a, s) => a + s[2], 0) / 1000).toFixed(0)}k daily views`, h('br'), `From ₹${Math.min(...L.map((s) => s[3]))} lakh/week`);
    tip.style.left = r.left + r.width / 2 - b.left + 'px';
    tip.style.top = r.top - b.top + 'px';
    tip.classList.add('v');
  });
  m.addEventListener('pointerleave', () => tip.classList.remove('v'));
}

function preview(): void {
  const st = byId('street');
  const ua = byId('frame').querySelector<HTMLElement>('.uad');
  if (!ua) return;
  let ci = 0;
  let url: string | null = null;
  let mode = '';
  const show = (): void => {
    ua.classList.remove('on');
    void ua.offsetWidth;
    ua.classList.add('on');
    byId('adreset').hidden = false;
    SND.whoosh(0.5, 0.18);
  };
  const txt = (): void => {
    const [b, f] = AD_COLOURS[ci];
    ua.className = 'uad';
    ua.style.backgroundImage = '';
    ua.style.background = b;
    ua.style.color = f;
    setKids(ua, h('b', null, input('adtxt').value || 'Your headline here'), h('small', null, 'yourbrand.in'));
  };
  input('adtxt').addEventListener('input', () => {
    const fresh = mode !== 'txt';
    mode = 'txt';
    txt();
    if (fresh) show();
    else ua.classList.add('on');
    byId('bbcap').textContent = 'Your headline · 40×20 ft hoarding';
  });
  const sw = byId('adsw');
  sw.addEventListener('click', (e) => {
    const b = closestFrom(e, 'button');
    if (!b) return;
    ci = +(b.dataset.i ?? 0);
    children(sw).forEach((x) => x.classList.toggle('on', x === b));
    if (mode !== 'img') {
      mode = 'txt';
      txt();
      show();
    }
  });
  input('adup').addEventListener('change', (e) => {
    const f = e.target instanceof HTMLInputElement ? e.target.files?.[0] : undefined;
    if (!f || !/^image\//.test(f.type)) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(f);
    mode = 'img';
    ua.className = 'uad img';
    ua.style.background = '';
    ua.style.backgroundImage = `url("${url}")`;
    ua.style.backgroundSize = 'cover';
    ua.style.backgroundPosition = 'center';
    ua.replaceChildren();
    show();
    byId('bbcap').textContent = 'Your ad · 40×20 ft hoarding';
  });
  byId('adreset').onclick = () => {
    mode = '';
    ua.classList.remove('on');
    byId('adreset').hidden = true;
    input('adtxt').value = '';
    input('adup').value = '';
    byId('bbcap').textContent = 'Sample ads · 40×20 ft hoarding';
  };
  const tod = byId('tod');
  tod.addEventListener('click', (e) => {
    const b = closestFrom(e, 'button');
    if (!b) return;
    const t = b.dataset.t;
    st.classList.toggle('day', t === 'day');
    st.classList.toggle('night', t === 'night');
    children(tod).forEach((x) => x.classList.toggle('on', x === b));
    SND.blip(700, 0.1, 0.05, 'sine', 1100);
  });
}

export function initBillboards(): void {
  rotateAds();
  planner();
  map();
}

export function initAdPreview(): void {
  preview();
}
