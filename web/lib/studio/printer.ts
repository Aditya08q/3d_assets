// 3D printing configurator: one Spec object holds every choice, the markup names
// the field each control sets (data-g / data-v buttons, data-f inputs), and
// render() draws the whole panel from the Spec. Prices, warnings and the spec
// sheet come from the pure rules in lib/content/printing.
import { gsap } from 'gsap';
import {
  BREAKS, FINISHES, LAYERS, MATS, MAX_QTY, PCOL, PRESETS, START, UNITS,
  canPrint, finishOk, isPainted, matOf, price, settle, sheet, warnings,
  type SampleModel, type Spec,
} from '@/lib/content/printing';
import { openBrief } from './brief';
import { byId, children, closestFrom, h, input, qsa, setKids } from './dom';
import { RM } from './env';
import { buildViewer, parse, sampleGeometry, volBB, type Model, type Viewer } from './printViewer';
import { glide } from './scroll';
import { SND } from './sound';

const inr = (n: number): string => '₹' + Math.round(n).toLocaleString('en-IN');
const STEPS = ['Part', 'Material', 'Quality', 'Finish', 'Order', 'Review'];
const LAST = STEPS.length - 1;
const PAINT = FINISHES.find((f) => f[0] === 'paint') ?? FINISHES[0];
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** One option of a button group is active: mark it for the eye and for screen readers. */
function pick(group: Element, on: (b: HTMLElement) => boolean): void {
  children(group).forEach((b) => {
    b.classList.toggle('on', on(b));
    b.setAttribute('aria-pressed', String(on(b)));
  });
}
const setText = (id: string, t: string): void => {
  const el = byId(id);
  if (el.textContent !== t) el.textContent = t;
};

export function initPrinter(): Viewer {
  const s: Spec = { ...START };
  let step = 0;
  let scale = 1;
  let unit = 0;
  let uploaded = false;
  let model: Model = { name: 'Sample part', vol: 59218, bb: [80, 80, 20] };
  const box = byId('pquote');
  const up = byId('upmsg');
  const upl = input('upl');
  const dims = [input('dx'), input('dy'), input('dz')];

  let v3: Viewer = {
    load(P, name) {
      model = { name, ...volBB(P) };
    },
    look() {},
    replay() {},
    frame() {},
  };
  try {
    v3 = buildViewer((m) => (model = m));
  } catch (e) {
    console.warn(e);
  }

  // ---- draw everything from the spec ----
  const mm = (): number[] => model.bb.map((v) => v * scale * UNITS[unit][1]);
  const sizeText = (): string => mm().map((v) => (v < 10 ? v.toFixed(1) : v.toFixed(0))).join(' × ') + ' mm';
  const cm3 = (): number => (model.vol * (scale * UNITS[unit][1]) ** 3) / 1000;

  function render(notes: string[] = []): void {
    const mat = matOf(s.mat);
    const idea = s.src === 'idea';
    const p = price(s, cm3());
    const painted = isPainted(s);

    qsa('[data-g]', box).forEach((g) => pick(g, (b) => b.dataset.v === String(s[g.dataset.g as keyof Spec])));
    qsa('[data-if]', box).forEach((e) => {
      const on: Record<string, boolean> = {
        idea, model: !idea, fdm: mat.kind === 'fdm', solid: mat.kind !== 'fdm', painted,
        inserts: s.inserts > 0, text: s.textStyle !== 'none', many: s.qty > 1, deliver: s.ship === 'deliver', custom: s.colour === 'Custom',
      };
      e.hidden = !on[e.dataset.if ?? ''];
    });

    // Part
    byId('pbox').classList.toggle('idea', idea);
    const size = mm();
    dims.forEach((d, i) => {
      if (document.activeElement !== d) d.value = size[i].toFixed(size[i] < 10 ? 1 : 0);
    });
    if (document.activeElement !== byId('scl')) input('scl').value = String(clamp(scale * 100, 25, 300));
    setText('sclv', Math.round(scale * 100) + '%');
    const big = Math.max(...size);
    const odd = big < 5 ? 'That is very small.' : big > 1000 ? 'That is over a metre long.' : '';
    byId('sizemsg').hidden = !odd;
    setText('sizemsg', odd && `${odd} ${uploaded ? 'Check the units in your file.' : 'Try a different size.'}`);
    setKids(byId('vmeta'), h('b', null, model.name), `${sizeText()} · ${cm3().toFixed(1)} cm³`);

    // Material and colour
    setText('matgood', mat.good);
    setText('matavoid', mat.avoid);
    setText('matsoft', `About ${mat.soft} °C`);
    (['strength', 'heat', 'flex', 'detail'] as const).forEach((k) => {
      const r = byId('r-' + k);
      r.setAttribute('aria-label', `${mat[k]} / 5`);
      children(r).forEach((d, i) => d.classList.toggle('on', i < mat[k]));
    });
    const warn = warnings(s);
    byId('usemsg').hidden = !warn.length;
    setKids(
      byId('usemsg'),
      ...warn.flatMap((w) => {
        const to = w.to && matOf(w.to);
        return [h('span', null, w.text), to && h('button', { attrs: { type: 'button', 'data-to': to.id } }, h('span', null, 'Switch to'), ' ', h('span', null, to.name))];
      }),
    );
    children(byId('pcol')).forEach((b) => {
      const c = b.dataset.v ?? '';
      if (c === 'Natural') b.style.background = mat.hex;
      const printable = canPrint(mat, c);
      b.hidden = !printable && !finishOk(PAINT, s.mat);
      b.classList.toggle('paint', c !== 'Custom' && !painted && !printable && !b.hidden);
    });
    byId('dothint').hidden = !byId('pcol').querySelector('.paint');
    setText('pcoln', s.colour === 'Custom' ? s.custom || 'Custom colour' : s.colour);

    // Quality and finish
    children(byId('layers')).forEach((b, i) => {
      const v = LAYERS[mat.kind][i];
      b.hidden = v === null;
      const t = b.querySelector('em');
      if (t && t.textContent !== `${v} mm`) t.textContent = `${v} mm`;
    });
    setText('infv', `${s.infill}%`);
    children(byId('fins')).forEach((b, i) => (b.hidden = !finishOk(FINISHES[i], s.mat)));
    if (notes.length) {
      byId('pnote').hidden = false;
      setKids(byId('pnote'), ...notes.map((n) => h('span', null, n)));
    } else byId('pnote').hidden = true;

    // Order
    qsa<HTMLInputElement>('[data-n]', box).forEach((i) => {
      const v = String(s[i.dataset.n as 'qty']);
      if (document.activeElement !== i) i.value = v;
      const [less, more] = [i.previousElementSibling, i.nextElementSibling] as HTMLButtonElement[];
      less.disabled = +v <= +i.min;
      more.disabled = +v >= +i.max;
    });
    pick(byId('brk'), (b) => p.off > 0 && BREAKS.find(([n]) => s.qty >= n)?.[0] === +(b.dataset.q ?? 0));
    const soon = !!s.date && workdays(s.date) < p.days && !idea;
    byId('datemsg').hidden = !soon;
    setText('datemsg', soon ? (s.speed === 'fast' ? 'That date is sooner than this print usually takes. We will confirm if we can make it.' : 'That date is sooner than this print usually takes. Try Express.') : '');

    // Review
    setKids(
      byId('psheet'),
      ...sheet(s, { name: model.name, size: sizeText() }).map((g) =>
        h(
          'section',
          null,
          h('div', { className: 'shh' }, h('b', null, g.title), h('button', { attrs: { type: 'button', 'data-step': String(g.step), 'aria-label': `Edit: ${g.title}` } }, 'Edit')),
          h('dl', null, ...g.rows.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
        ),
      ),
    );
    const row = (t: string, v: string): HTMLElement => h('div', null, h('dt', null, t), h('dd', null, v));
    const sub = p.each * s.qty;
    const extra = s.trial && s.qty > 1 ? p.each : 0;
    const before = sub * (1 - p.off) + extra;
    setKids(
      byId('pbreak'),
      ...p.rows.map(([t, v]) => row(t, inr(v))),
      row('Price per part', inr(p.each)),
      s.qty > 1 && row(`${s.qty} parts`, inr(sub)),
      p.off > 0 && row(`${Math.round(p.off * 100)}% volume discount`, '−' + inr(sub * p.off)),
      extra > 0 && row('Test piece first', inr(extra)),
      s.speed === 'fast' && row('Express', inr(p.total - before)),
      row('Total', inr(p.total)),
    );
    byId('pbreakd').hidden = idea;

    // Steps and price bar
    children(byId('psteps')).forEach((b, i) => {
      b.classList.toggle('on', i === step);
      if (i === step) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    qsa('.pstep', box).forEach((e, i) => (e.hidden = i !== step));
    byId('pback').hidden = step === 0;
    byId('pbar').classList.toggle('last', step === LAST);
    setText('pask', step === LAST ? 'Request this print' : 'Next');
    byId('qlines').replaceChildren(
      ...(idea
        ? [h('span', null, 'We price it after reading your idea')]
        : [h('span', null, `${inr(p.total / s.qty)} per part`, ' · ', `${s.qty} part${s.qty > 1 ? 's' : ''}`), h('span', null, `About ${p.days} working days`)]),
    );
    total(idea ? null : p.total);

    const hex = s.colour === 'Custom' ? s.custom || mat.hex : s.colour === 'Natural' ? mat.hex : (PCOL.find(([n]) => n === s.colour)?.[1] ?? mat.hex);
    const shine = painted ? { matte: 0.85, satin: 0.45, gloss: 0.12 }[s.sheen] : s.finish === 'vapour' || s.finish === 'polish' ? 0.1 : { fdm: 0.55, resin: 0.22, sls: 0.85 }[mat.kind];
    v3.look({ colour: hex, rough: shine ?? 0.5, opacity: mat.id === 'clear' ? (s.finish === 'polish' ? 0.35 : 0.6) : 1 });
  }

  let tween: gsap.core.Tween | null = null;
  function total(v: number | null): void {
    const el = byId('qtot');
    tween?.kill();
    if (v === null) {
      el.textContent = 'On request';
      el.classList.add('txt');
      return;
    }
    el.classList.remove('txt');
    const o = { v: +(el.dataset.v || 0) };
    el.dataset.v = String(v);
    if (RM || Math.round(o.v) === Math.round(v)) el.textContent = inr(v);
    else tween = gsap.to(o, { v, duration: 0.5, ease: 'power2.out', onUpdate: () => {
        el.textContent = inr(o.v);
      } });
  }

  /** Change the spec, fix anything that can't be made, and redraw. */
  function set(change: Partial<Spec>): void {
    Object.assign(s, change);
    render(settle(s));
  }

  // ---- controls ----
  let ownColour = false; // the visitor picked a colour, so keep it when the material changes
  box.addEventListener('click', (e) => {
    const b = closestFrom<HTMLButtonElement>(e, 'button');
    if (!b) return;
    const g = b.closest<HTMLElement>('[data-g]')?.dataset.g as keyof Spec | undefined;
    const v = b.dataset.v;
    if (g && v !== undefined) {
      if (g === 'product') {
        const change: Partial<Spec> = { product: v, ...(v === 'other' ? {} : { fit: 'std', pack: 'std', sheen: 'matte' }), ...PRESETS[v] };
        if (ownColour) delete change.colour;
        else if (v !== 'other' && !change.colour) change.colour = change.mat === 'pla' ? 'Ivory' : 'Natural';
        set(change);
      } else if (g === 'mat') set({ mat: matOf(v as Spec['mat']).id, ...(ownColour ? {} : { colour: 'Natural' }) });
      else if (g === 'colour') chooseColour(v);
      else set({ [g]: v });
      return;
    }
    const d = b.dataset;
    if (d.to) set({ mat: matOf(d.to as Spec['mat']).id, ...(ownColour ? {} : { colour: 'Natural' }) });
    else if (d.step) goTo(+d.step);
    else if (d.q) set({ qty: +d.q });
    else if (d.by) {
      const i = b.parentElement?.querySelector<HTMLInputElement>('[data-n]');
      if (i) set({ [i.dataset.n as string]: clamp(Math.round(+i.value || 0) + +d.by, +i.min, +i.max) });
    }
  });

  function chooseColour(c: string): void {
    // Colours the material can't be printed in are painted on instead.
    const needsPaint = (c === 'Custom' || !canPrint(matOf(s.mat), c)) && !isPainted(s);
    ownColour = c !== 'Natural';
    if (c === 'Custom' && !s.custom) s.custom = input('chex').value;
    const unpaint = c === 'Natural' && isPainted(s);
    Object.assign(s, { colour: c, ...(needsPaint ? { finish: 'paint' } : unpaint ? { finish: 'raw' } : {}) });
    settle(s);
    render(needsPaint ? ['That colour is painted on, so the finish is now Painted.'] : unpaint ? ['Natural means no paint, so the finish is now as printed.'] : []);
  }

  box.addEventListener('input', (e) => {
    const i = e.target;
    if (!(i instanceof HTMLInputElement || i instanceof HTMLTextAreaElement)) return;
    const f = i.dataset.f as keyof Spec | undefined;
    if (f) set({ [f]: i instanceof HTMLInputElement && i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value });
    else if (i.dataset.n) set({ [i.dataset.n]: clamp(Math.round(+i.value) || +(i as HTMLInputElement).min, +(i as HTMLInputElement).min, +(i as HTMLInputElement).max) });
    else if (i.id === 'scl') {
      scale = +i.value / 100;
      render();
    }
  });
  // Typing one dimension scales the other two with it, so the part keeps its shape.
  dims.forEach((d, k) =>
    d.addEventListener('input', () => {
      const raw = model.bb[k] * UNITS[unit][1];
      if (+d.value > 0 && raw > 0) {
        scale = clamp(+d.value, 0.5, 5000) / raw;
        render();
      }
    }),
  );
  box.addEventListener('focusout', (e) => {
    // Tidy a half-typed number once the visitor leaves the field.
    if (e.target instanceof HTMLInputElement && e.target.type === 'number') setTimeout(() => render(), 0);
  });
  byId('unit').addEventListener('click', (e) => {
    const b = closestFrom(e, 'button');
    if (b) setUnit(+(b.dataset.i ?? 0));
  });
  function setUnit(i: number): void {
    unit = i;
    pick(byId('unit'), (b) => +(b.dataset.i ?? 0) === i);
    render();
  }
  byId('replay').onclick = () => v3.replay();

  // ---- steps ----
  function goTo(i: number): void {
    step = clamp(i, 0, LAST);
    render();
    if (box.getBoundingClientRect().top < 60) glide(box);
  }
  byId('pback').onclick = () => goTo(step - 1);
  byId('pask').onclick = () => {
    if (step < LAST) {
      goTo(step + 1);
      return;
    }
    if (s.src === 'idea' && !s.idea.trim()) {
      goTo(0);
      byId('ideamsg').hidden = false;
      byId('idea').focus({ preventScroll: true });
      return;
    }
    const p = price(s, cm3());
    const lines = sheet(s, { name: model.name, size: sizeText() }).flatMap((g) => [`${g.title.toUpperCase()}`, ...g.rows.map(([k, v]) => `${k}: ${v}`), '']);
    openBrief('3D Printing', [...lines, s.src === 'idea' ? 'Please send a price for the design and print.' : `Quoted on the site: ${inr(p.total)}, about ${p.days} working days`].join('\n'), s.src === 'model' ? sent : undefined);
  };
  byId('idea').addEventListener('input', () => (byId('ideamsg').hidden = true));

  // ---- samples ----
  const mdl = byId('mdl');
  mdl.addEventListener('click', (e) => {
    const b = closestFrom(e, 'button');
    const g = b && sampleGeometry(b.dataset.k as SampleModel);
    if (!b || !g) return;
    job++;
    uploaded = false;
    sent = undefined;
    scale = 1;
    byId('punit').hidden = true;
    up.hidden = true;
    dropText();
    pick(mdl, (x) => x === b);
    s.src = 'model';
    v3.load(Array.from(g.attributes.position.array), 'Sample part: ' + (b.textContent ?? '').toLowerCase(), g.attributes.normal.array);
    setUnit(0);
    SND.blip(820, 0.1, 0.05, 'triangle', 1200);
  });

  // ---- uploads ----
  function dropText(name?: string): void {
    setText('dropt', name ?? 'Drop your STL or OBJ here, or click to choose');
    setText('drops', name ? 'Click to choose a different file' : 'Up to 60 MB. We only get it if you send us your brief.');
    byId('drop').classList.toggle('has', !!name);
  }
  const tell = (msg: string, bad = true): void => {
    up.hidden = false;
    up.classList.toggle('warn', bad);
    up.textContent = msg;
  };
  let job = 0;
  let sent: File | undefined;
  async function load(f: File | undefined): Promise<void> {
    if (!f) return;
    const mine = ++job;
    if (!/\.(stl|obj)$/i.test(f.name)) return tell('That file type is not supported. Export your model as STL or OBJ.');
    if (f.size > 60e6) return tell('That file is over 60 MB. Export it with less detail, or tell us about it in a message.');
    tell('Reading your file…', false);
    try {
      const buf = await f.arrayBuffer();
      await new Promise((r) => setTimeout(r, 30)); // let the message paint first
      const P = parse(f.name, buf);
      if (mine !== job) return;
      if (P.length < 9 || P.some((v) => !Number.isFinite(v))) throw new Error('no usable triangles');
      uploaded = true;
      sent = f;
      scale = 1;
      s.src = 'model';
      v3.load(P, f.name);
      setUnit(0);
      pick(mdl, () => false);
      dropText(f.name);
      byId('punit').hidden = false;
      up.hidden = true;
      glide(byId('pbox'));
    } catch {
      if (mine === job) tell("We couldn't read that file. Try exporting it again as STL or OBJ.");
    }
  }
  upl.addEventListener('change', () => {
    const f = upl.files?.[0];
    void load(f).then(() => (upl.value = '')); // so the same file can be picked again
  });
  byId('uplgo').onclick = () => upl.click();
  const pbox = byId('pbox');
  ['dragover', 'dragenter'].forEach((t) =>
    pbox.addEventListener(t, (e) => {
      e.preventDefault();
      byId('drop').classList.add('over');
    }),
  );
  pbox.addEventListener('dragleave', (e) => {
    if (!(e.relatedTarget instanceof Node && pbox.contains(e.relatedTarget))) byId('drop').classList.remove('over');
  });
  pbox.addEventListener('drop', (e) => {
    e.preventDefault();
    byId('drop').classList.remove('over');
    void load(e.dataTransfer?.files[0]);
  });

  render();
  return v3;
}

/** Working days (Monday to Friday) from tomorrow up to a yyyy-mm-dd date. */
function workdays(to: string): number {
  const [y, mo, d] = to.split('-').map(Number);
  const end = new Date(y, mo - 1, d);
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  let n = 0;
  while (day < end && n < 400) {
    day.setDate(day.getDate() + 1);
    if (day.getDay() % 6) n++;
  }
  return n;
}
