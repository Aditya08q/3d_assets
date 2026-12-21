// 3D printing content: materials (₹ per cm³ of filled volume), colours, samples.

/** [name, ₹ per effective cm³, description, natural colour] */
export const MATS: readonly (readonly [string, number, string, string])[] = [
  ['PLA', 12, 'Matte, 20 colours', '#e9e2d4'],
  ['PETG', 16, 'Tough, heat resistant', '#5b8db0'],
  ['Resin', 30, 'Smooth, fine detail', '#c9c2b6'],
  ['Nylon PA12', 48, 'Industrial strength', '#55555c'],
];

export const PCOL: readonly (readonly [string, string])[] = [
  ['Ivory', '#e9e2d4'],
  ['Graphite', '#2a2a2f'],
  ['Vermilion', '#ff4d2e'],
  ['Steel blue', '#5b8db0'],
  ['Forest', '#2f6b4f'],
  ['Sun yellow', '#e8c547'],
  ['Stone grey', '#9d978d'],
];

export type SampleModel = 'knot' | 'vase' | 'gear' | 'stand';
export const MODELS: readonly (readonly [SampleModel, string])[] = [
  ['knot', 'Knot bracket'],
  ['vase', 'Spiral vase'],
  ['gear', 'Spur gear'],
  ['stand', 'Phone stand'],
];
