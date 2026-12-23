// Drone-show content: event presets for the sky planner, price tiers, timeline.
import type { ShapeKey } from '@/lib/studio/shapes';

export const EVT: readonly (readonly [string, string, ShapeKey])[] = [
  ['wedding', 'Luxury wedding', 'heart'],
  ['launch', 'Brand launch', 'launch'],
  ['festival', 'Festival or concert', 'burst'],
  ['govt', 'National day', 'flag'],
];

export type Tier = { n: string; c: string; l: string; p: string; f: string[]; hot?: boolean };
export const TIERS: Tier[] = [
  { n: 'Intimate', c: '100', l: 'drones · 6 to 8 min', p: '₹6 lakh', f: ['Monogram, hearts and custom names', 'Music sync with your playlist', 'Ideal for weddings and private estates'] },
  { n: 'Signature', c: '300', l: 'drones · 10 to 12 min', p: '₹16 lakh', f: ['Animated logo and 3D shapes', 'QR code formation for brand launches', 'Pre-show 3D simulation video'], hot: true },
  { n: 'Spectacle', c: '800', l: 'drones · 15 min', p: '₹42 lakh', f: ['Portraits, countdowns and multi-act story', 'Pyro-drone effects where permitted', 'Live broadcast and drone-cam coverage'] },
];

export const TIMELINE: readonly (readonly [string, string])[] = [
  ['8 weeks out', 'Brief and concept'],
  ['6 weeks', '3D animation preview'],
  ['4 weeks', 'Airspace and DGCA permissions'],
  ['1 week', 'Site survey and test flight'],
  ['Show night', 'Launch, fly and film'],
];
