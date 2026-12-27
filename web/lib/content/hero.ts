// Formations the hero swarm cycles through: [shape, HUD title, HUD caption].
import type { HeroShape } from '@/lib/studio/hero3d';

export const HERO: readonly (readonly [HeroShape, string, string])[] = [
  ['word', 'Mark studio', '1,800 drones in formation'],
  ['chat', 'AI Agents', 'Assistants that talk back'],
  ['star', 'Drone Shows', 'Formations in the sky'],
  ['board', 'Billboards', 'Media on the street'],
  ['cube', '3D Printing', 'Parts in your hands'],
];
