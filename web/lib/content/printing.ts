// 3D printing: every choice a visitor can make about a part, plus the pure rules
// that turn those choices into a price, a set of warnings and a spec sheet.
// No DOM here: components/sections/Printing3D renders the options and
// lib/studio/printer wires them up. All rates are samples.

export type Process = 'fdm' | 'resin' | 'sls';
export type MatId = 'pla' | 'petg' | 'abs' | 'asa' | 'tpu' | 'nylon' | 'resin' | 'tough' | 'clear';
/** Ratings run from 1 to 5. `soft`: roughly where it starts to soften, in °C. */
export type Material = {
  id: MatId;
  name: string;
  kind: Process;
  rate: number;
  hex: string;
  good: string;
  avoid: string;
  soft: number;
  strength: number;
  heat: number;
  flex: number;
  detail: number;
};
const m = (id: MatId, name: string, kind: Process, rate: number, hex: string, good: string, avoid: string, soft: number, r: readonly [number, number, number, number]): Material => ({
  id, name, kind, rate, hex, good, avoid, soft, strength: r[0], heat: r[1], flex: r[2], detail: r[3],
});
export const MATS: readonly Material[] = [
  m('pla', 'PLA', 'fdm', 12, '#e9e2d4', 'Models, displays and early prototypes', 'Hot cars and long outdoor use', 55, [3, 1, 1, 3]),
  m('petg', 'PETG', 'fdm', 16, '#5b8db0', 'Everyday working parts and brackets', 'Very fine detail', 75, [4, 2, 2, 3]),
  m('abs', 'ABS', 'fdm', 16, '#d8d3c8', 'Cases and parts that get warm', 'Direct sunlight', 100, [4, 4, 2, 3]),
  m('asa', 'ASA', 'fdm', 20, '#b9b4a9', 'Outdoor parts and signs', 'Very fine detail', 100, [4, 4, 2, 3]),
  m('tpu', 'TPU, flexible', 'fdm', 24, '#3a3a40', 'Grips, seals and bumpers that bend', 'Stiff parts and sharp edges', 80, [3, 2, 5, 2]),
  m('nylon', 'Nylon PA12', 'sls', 48, '#55555c', 'Strong parts, clips and hinges', 'Glossy show surfaces', 160, [5, 5, 3, 4]),
  m('resin', 'Resin', 'resin', 30, '#c9c2b6', 'Miniatures, jewellery and smooth models', 'Knocks, drops and sunlight', 60, [2, 1, 1, 5]),
  m('tough', 'Tough resin', 'resin', 42, '#8d99a3', 'Detailed parts that take some force', 'Long outdoor use', 65, [4, 2, 2, 5]),
  m('clear', 'Clear resin', 'resin', 38, '#cfe3e8', 'Lenses, light covers and see-through parts', 'Sunlight, which turns it yellow', 60, [2, 1, 1, 5]),
];
export const matOf = (id: MatId): Material => MATS.find((x) => x.id === id) ?? MATS[0];

export const PCOL: readonly (readonly [string, string])[] = [
  ['Ivory', '#e9e2d4'],
  ['White', '#f7f7f5'],
  ['Stone grey', '#9d978d'],
  ['Graphite', '#2a2a2f'],
  ['Vermilion', '#ff4d2e'],
  ['Orange', '#f08a24'],
  ['Sun yellow', '#e8c547'],
  ['Forest', '#2f6b4f'],
  ['Steel blue', '#5b8db0'],
  ['Navy', '#22335c'],
  ['Purple', '#6d4aa0'],
  ['Pink', '#e58aa5'],
];
/** Colours a process can print directly. Anything else is painted on. */
const PRINTED: Record<Process, readonly string[]> = {
  fdm: PCOL.map(([n]) => n),
  resin: ['Ivory', 'White', 'Stone grey', 'Graphite'],
  sls: ['Graphite'],
};
export const canPrint = (mat: Material, colour: string): boolean => colour === 'Natural' || (mat.id !== 'clear' && PRINTED[mat.kind].includes(colour));

export type SampleModel = 'knot' | 'vase' | 'gear' | 'stand';
export const MODELS: readonly (readonly [SampleModel, string])[] = [
  ['knot', 'Knot bracket'],
  ['vase', 'Spiral vase'],
  ['gear', 'Spur gear'],
  ['stand', 'Phone stand'],
];
/** Units a 3D file can be in (the formats don't say), as millimetres per unit. */
export const UNITS: readonly (readonly [string, number])[] = [
  ['mm', 1],
  ['cm', 10],
  ['inch', 25.4],
];

/** Everything the visitor has chosen. Its keys are what data-g / data-f / data-n name in the markup. */
export type Spec = {
  src: 'model' | 'idea';
  idea: string;
  ideaSize: string;
  product: string;
  use: string;
  mat: MatId;
  colour: string;
  custom: string;
  second: string;
  layer: string;
  infill: number;
  inside: string;
  pattern: string;
  walls: string;
  fit: string;
  face: string;
  finish: string;
  sheen: string;
  inserts: number;
  insertSize: string;
  magnets: number;
  textStyle: string;
  text: string;
  assemble: boolean;
  qty: number;
  trial: boolean;
  speed: string;
  date: string;
  pack: string;
  ship: string;
  pin: string;
  secret: boolean;
  notes: string;
};
export const START: Spec = {
  src: 'model', idea: '', ideaSize: '', product: 'display', use: 'indoor', mat: 'pla', colour: 'Ivory', custom: '', second: 'none',
  layer: '1', infill: 20, inside: 'solid', pattern: 'grid', walls: '3', fit: 'std', face: 'any', finish: 'raw', sheen: 'matte',
  inserts: 0, insertSize: 'M3', magnets: 0, textStyle: 'none', text: '', assemble: false,
  qty: 1, trial: false, speed: 'std', date: '', pack: 'std', ship: 'deliver', pin: '', secret: false, notes: '',
};

/** [value, label, optional hint] */
export type Opt = readonly [string, string, string?];
export const OPTS = {
  product: [
    ['display', 'Display model'],
    ['proto', 'Working prototype'],
    ['case', 'Case or enclosure'],
    ['spare', 'Spare part'],
    ['arch', 'Building model'],
    ['mini', 'Miniature'],
    ['prop', 'Prop or costume'],
    ['gift', 'Gift or trophy'],
    ['other', 'Something else'],
  ],
  use: [
    ['indoor', 'Indoors'],
    ['outdoor', 'Outdoors'],
    ['hot', 'Somewhere hot'],
    ['wet', 'In water'],
    ['load', 'Under load'],
    ['bend', 'Must bend'],
    ['food', 'Touches food'],
  ],
  second: [
    ['none', 'One colour'],
    ['two', 'Two colours'],
    ['multi', 'Three or more'],
  ],
  inside: [
    ['solid', 'Solid', 'Strongest'],
    ['hollow', 'Hollow', 'Lighter and cheaper'],
  ],
  pattern: [
    ['grid', 'Grid', 'Good all-rounder'],
    ['gyroid', 'Gyroid', 'Even strength all round'],
    ['honey', 'Honeycomb', 'Stiff and light'],
  ],
  walls: [
    ['2', 'Thin', '2 walls'],
    ['3', 'Standard', '3 walls'],
    ['5', 'Thick', '5 walls'],
  ],
  fit: [
    ['std', 'Standard fit', '±0.3 mm'],
    ['tight', 'Close fit', '±0.15 mm'],
  ],
  face: [
    ['any', 'No preference'],
    ['front', 'Front'],
    ['top', 'Top'],
    ['all', 'All sides'],
  ],
  sheen: [
    ['matte', 'Matte'],
    ['satin', 'Satin'],
    ['gloss', 'Gloss'],
  ],
  insertSize: [
    ['M2', 'M2'],
    ['M3', 'M3'],
    ['M4', 'M4'],
    ['M5', 'M5'],
  ],
  textStyle: [
    ['none', 'No text'],
    ['engraved', 'Engraved'],
    ['raised', 'Raised'],
  ],
  speed: [
    ['std', 'Standard'],
    ['fast', 'Express', '+35%, about half the time'],
  ],
  pack: [
    ['std', 'Standard box'],
    ['gift', 'Gift box', '₹120 each'],
  ],
  ship: [
    ['deliver', 'Deliver to me'],
    ['pickup', 'I will collect it'],
  ],
} as const satisfies Partial<Record<keyof Spec, readonly Opt[]>>;
const label = (g: keyof typeof OPTS, v: string): string => (OPTS[g] as readonly Opt[]).find((o) => o[0] === v)?.[1] ?? v;

/** What each kind of product starts from, so nobody has to know print settings. */
export const PRESETS: Record<string, Partial<Spec>> = {
  display: { mat: 'pla', layer: '1', infill: 20, walls: '3', finish: 'raw' },
  proto: { mat: 'petg', layer: '1', infill: 30, walls: '3', finish: 'raw' },
  case: { mat: 'abs', layer: '1', infill: 25, walls: '3', finish: 'raw', fit: 'tight' },
  spare: { mat: 'nylon', layer: '1', inside: 'solid', finish: 'raw', fit: 'tight' },
  arch: { mat: 'pla', layer: '2', infill: 15, walls: '3', finish: 'sand', colour: 'White' },
  mini: { mat: 'resin', layer: '2', inside: 'solid', finish: 'prime' },
  prop: { mat: 'pla', layer: '1', infill: 15, walls: '3', finish: 'paint', colour: 'Ivory' },
  gift: { mat: 'resin', layer: '1', inside: 'solid', finish: 'paint', sheen: 'gloss', pack: 'gift', colour: 'Ivory' },
  other: {},
};

/** Layer heights in mm for [draft, standard, fine]; null where a process has no such setting. */
export const LAYERS: Record<Process, readonly (number | null)[]> = { fdm: [0.3, 0.2, 0.1], resin: [0.1, 0.05, 0.025], sls: [null, 0.1, null] };
export const LAYER_NAMES: readonly (readonly [string, string])[] = [
  ['Draft', 'Fast, visible lines'],
  ['Standard', 'Good for most parts'],
  ['Fine', 'Smoothest, slower'],
];

/** [id, name, ₹ per part, hint, only for these materials] */
export type Finish = readonly [string, string, number, string, (readonly MatId[])?];
export const FINISHES: readonly Finish[] = [
  ['raw', 'As printed', 0, 'Supports removed and cleaned'],
  ['sand', 'Sanded', 100, 'Layer lines smoothed', ['pla', 'petg', 'abs', 'asa', 'nylon', 'resin', 'tough']],
  ['prime', 'Sanded and primed', 180, 'Ready for your own paint', ['pla', 'petg', 'abs', 'asa', 'nylon', 'resin', 'tough']],
  ['paint', 'Painted', 450, 'One colour, any shade', ['pla', 'petg', 'abs', 'asa', 'nylon', 'resin', 'tough']],
  ['detail', 'Painted in detail', 1200, 'Several colours by hand', ['pla', 'petg', 'abs', 'asa', 'nylon', 'resin', 'tough']],
  ['vapour', 'Vapour smoothed', 250, 'Glossy, sealed surface', ['abs', 'asa']],
  ['polish', 'Polished clear', 350, 'See-through, like glass', ['clear']],
];
export const finishOk = (f: Finish, id: MatId): boolean => !f[4] || f[4].includes(id);
const finishOf = (id: string): Finish => FINISHES.find((f) => f[0] === id) ?? FINISHES[0];
export const isPainted = (s: Spec): boolean => s.finish === 'paint' || s.finish === 'detail';

/** Fixed charge per part and quantity discounts ([from this many parts, share off], largest first). */
export const SETUP = 150;
export const BREAKS: readonly (readonly [number, number])[] = [
  [50, 0.2],
  [10, 0.1],
];
export const MAX_QTY = 500;

/** Fix combinations that can't be made. Returns the notes to show the visitor. */
export function settle(s: Spec): string[] {
  const notes: string[] = [];
  const mat = matOf(s.mat);
  if (!finishOk(finishOf(s.finish), s.mat)) {
    s.finish = 'raw';
    notes.push("That finish doesn't work on this material, so it is back to as printed.");
  }
  if (LAYERS[mat.kind][+s.layer] === null) s.layer = '1';
  if (s.colour === 'Natural' ? false : s.colour === 'Custom' ? !isPainted(s) : !isPainted(s) && !canPrint(mat, s.colour)) {
    s.colour = 'Natural';
    notes.push("This material can't be printed in that colour, so it is back to natural. Choose a painted finish for any colour.");
  }
  if (isPainted(s) && s.colour === 'Natural') {
    s.colour = 'Ivory';
    notes.push('Paint starts in ivory. You can change the colour in the Material step.');
  }
  if (mat.kind !== 'fdm') s.second = 'none';
  return notes;
}

export type Warning = { text: string; to?: MatId };
/** Materials that suit each place of use, and what goes wrong with the others. */
const FITS: Record<string, { ok: readonly MatId[]; to: MatId; why: string }> = {
  outdoor: { ok: ['asa', 'petg'], to: 'asa', why: 'Sun and weather wear this material down over time.' },
  hot: { ok: ['abs', 'asa', 'nylon'], to: 'abs', why: 'This material can soften in a hot car or near a motor.' },
  wet: { ok: ['petg', 'asa', 'tpu'], to: 'petg', why: 'This material is not the best choice for long contact with water.' },
  load: { ok: ['petg', 'abs', 'asa', 'nylon', 'tough'], to: 'nylon', why: 'This material can crack under load.' },
  bend: { ok: ['tpu'], to: 'tpu', why: 'This material is stiff and can snap when bent.' },
};
export function warnings(s: Spec): Warning[] {
  if (s.use === 'food') return [{ text: 'Printed parts have tiny gaps that hold food and are hard to clean. Tell us how it will be used and we will advise before printing.' }];
  const f = FITS[s.use];
  return f && !f.ok.includes(s.mat) ? [{ text: f.why, to: f.to }] : [];
}

export type Price = { rows: [string, number][]; each: number; off: number; total: number; days: number };
/** `cm3`: solid volume of one part at the chosen size. */
export function price(s: Spec, cm3: number): Price {
  const mat = matOf(s.mat);
  const fill = mat.kind === 'fdm' ? s.infill : s.inside === 'solid' ? 100 : 25;
  const skin = mat.kind === 'fdm' ? ({ '2': 0.24, '3': 0.3, '5': 0.42 }[s.walls] ?? 0.3) : 0.3;
  const eff = cm3 * (skin + ((1 - skin) * fill) / 100);
  const base = eff * mat.rate * [0.8, 1, 1.45][+s.layer];
  const fin = finishOf(s.finish);
  const rows: [string, number][] = [
    ['Material and print time', base],
    ['Setup, per part', SETUP],
  ];
  const charge = (name: string, v: number): void => {
    if (v) rows.push([name, v]);
  };
  charge('Close fit', s.fit === 'tight' ? base * 0.15 : 0);
  charge(label('second', s.second), { two: 120, multi: 260 }[s.second] ?? 0);
  charge(fin[1], fin[2]);
  charge('Threaded inserts', s.inserts * 25);
  charge('Magnets', s.magnets * 40);
  charge('Text or logo', s.textStyle === 'none' ? 0 : 100);
  charge('Assembly', s.assemble ? 200 : 0);
  charge('Gift box', s.pack === 'gift' ? 120 : 0);
  const each = rows.reduce((t, r) => t + r[1], 0);
  const off = BREAKS.find(([n]) => s.qty >= n)?.[1] ?? 0;
  const parts = s.qty + (s.trial && s.qty > 1 ? 1 : 0);
  const total = (each * s.qty * (1 - off) + (parts - s.qty) * each) * (s.speed === 'fast' ? 1.35 : 1);
  const work = 2 + ((eff * parts) / 400) * [0.7, 1, 1.8][+s.layer] + (fin[2] ? 1 : 0) + (s.finish === 'detail' ? 2 : 0) + (s.assemble ? 1 : 0);
  return { rows, each, off, total, days: Math.max(2, Math.ceil(s.speed === 'fast' ? work / 2 : work)) };
}

export type SheetRow = [name: string, value: string];
/** The spec sheet: every choice in words, grouped by the step it was made in. */
export function sheet(s: Spec, part: { name: string; size: string }): { step: number; title: string; rows: SheetRow[] }[] {
  const mat = matOf(s.mat);
  const fdm = mat.kind === 'fdm';
  const join = (...x: (string | false | '')[]): string => x.filter(Boolean).join(' · ');
  const idea = s.src === 'idea';
  const opt = (name: string, v: string | false): SheetRow[] => (v ? [[name, v]] : []);
  return [
    {
      step: 0,
      title: 'Part',
      rows: [
        ['What it is', label('product', s.product)],
        ...(idea ? ([['Your idea', s.idea.trim() || 'Not described yet'], ...opt('Rough size', s.ideaSize.trim())] as SheetRow[]) : ([['3D model', part.name], ['Size', part.size]] as SheetRow[])),
      ],
    },
    {
      step: 1,
      title: 'Material',
      rows: [
        ['Where it is used', label('use', s.use)],
        ['Material', mat.name],
        ['Colour', join(s.colour === 'Custom' ? s.custom || 'Custom colour' : s.colour, s.second !== 'none' && label('second', s.second))],
      ],
    },
    {
      step: 2,
      title: 'Quality',
      rows: [
        ['Layers', join(LAYER_NAMES[+s.layer][0], `${LAYERS[mat.kind][+s.layer]} mm`)],
        ['Inside', fdm ? join(`${s.infill}% fill`, label('pattern', s.pattern)) : label('inside', s.inside)],
        ...opt('Walls', fdm && label('walls', s.walls)),
        ['Fit', join(label('fit', s.fit), s.fit === 'tight' ? '±0.15 mm' : '±0.3 mm')],
        ['Best-looking side', label('face', s.face)],
      ],
    },
    {
      step: 3,
      title: 'Finish',
      rows: [
        ['Finish', join(finishOf(s.finish)[1], isPainted(s) && label('sheen', s.sheen))],
        ...opt('Threaded inserts', s.inserts > 0 && `${s.inserts} × ${s.insertSize}`),
        ...opt('Magnets', s.magnets > 0 && String(s.magnets)),
        ...opt('Text or logo', s.textStyle !== 'none' && join(label('textStyle', s.textStyle), s.text.trim())),
        ...opt('Assembly', s.assemble && 'Yes'),
      ],
    },
    {
      step: 4,
      title: 'Order',
      rows: [
        ['Quantity', join(String(s.qty), s.trial && s.qty > 1 && 'Test piece first')],
        ['Speed', label('speed', s.speed)],
        ...opt('Needed by', s.date),
        ['Packaging', label('pack', s.pack)],
        ['Delivery', join(label('ship', s.ship), s.ship === 'deliver' && s.pin.trim())],
        ...opt('Confidential', s.secret && 'Yes'),
        ...opt('Notes', s.notes.trim()),
      ],
    },
  ];
}
