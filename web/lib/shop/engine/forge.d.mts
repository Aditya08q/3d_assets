import type { BufferGeometry } from 'three';
import type { MeshFile } from '../schema';

/** c: which of the chosen colours paints the part, or a fixed material such as 'steel'. */
export type Part = { g: BufferGeometry; c: number | string; flat?: boolean };
export type BuildOptions = {
  text?: string;
  text2?: string;
  font?: string;
  pose?: number;
  /** Brightness of the customer's photo at (u, v), 0 to 1. */
  lum?: (u: number, v: number) => number;
};
export function build(id: string, options?: BuildOptions): Part[];
export function meshParts(file: MeshFile): Part[];
/** Splits hard edges so they shade crisply. */
export function crease(g: BufferGeometry): BufferGeometry;
export const STUDIO_MODELS: readonly string[];
