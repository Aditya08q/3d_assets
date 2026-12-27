// Turns an uploaded STL or OBJ into the small mesh file the shop shows. Runs in
// the admin's browser: the print file itself is never sent. Very detailed models
// are simplified by snapping points to a grid until they are light enough.
import type { MeshFile, MeshPart } from '../schema';

const MAX_TRIANGLES = 90_000;
const MAX_POINTS = 65_000;
/** 16-bit positions in 0.01 mm reach 327 mm each way. */
const MAX_MM = 640;

const base64 = (a: Int16Array | Uint16Array): string => {
  const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

/** soup: x, y, z of every triangle corner. unit: millimetres per file unit. zUp: the file's up axis is Z, as in most print files. */
export function pack(soup: ArrayLike<number>, unit = 1, zUp = true): MeshFile {
  if (soup.length < 9) throw new Error('That file has no 3D shape in it.');
  const P = new Float64Array(soup.length - (soup.length % 9));
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) {
    P[i] = soup[i] * unit;
    P[i + 1] = (zUp ? soup[i + 2] : soup[i + 1]) * unit;
    P[i + 2] = (zUp ? -soup[i + 1] : soup[i + 2]) * unit;
    for (let k = 0; k < 3; k++) {
      if (!Number.isFinite(P[i + k])) throw new Error('That file is damaged. Export it again and retry.');
      lo[k] = Math.min(lo[k], P[i + k]);
      hi[k] = Math.max(hi[k], P[i + k]);
    }
  }
  const longest = Math.max(...hi.map((v, k) => v - lo[k]));
  if (longest > MAX_MM) throw new Error(`That model is ${Math.round(longest / 10)} cm long. The longest side can be 64 cm. Check the units.`);
  if (longest < 1) throw new Error('That model is under 1 mm. Check the units.');
  for (let i = 0; i < P.length; i++) P[i] -= (lo[i % 3] + hi[i % 3]) / 2;

  let grid = 0.01;
  let tris = weld(P, grid);
  for (grid = Math.max(0.02, longest / 1200); tris.index.length / 3 > MAX_TRIANGLES; grid *= 1.35) tris = weld(P, grid);
  return { parts: split(tris) };
}

type Welded = { points: number[]; index: number[] };
function weld(P: Float64Array, grid: number): Welded {
  const ids = new Map<string, number>();
  const points: number[] = [];
  const index: number[] = [];
  const at = (i: number): number => {
    const key = `${Math.round(P[i] / grid)},${Math.round(P[i + 1] / grid)},${Math.round(P[i + 2] / grid)}`;
    let n = ids.get(key);
    if (n === undefined) {
      n = points.length / 3;
      ids.set(key, n);
      points.push(P[i], P[i + 1], P[i + 2]);
    }
    return n;
  };
  for (let i = 0; i < P.length; i += 9) {
    const a = at(i);
    const b = at(i + 3);
    const c = at(i + 6);
    if (a !== b && b !== c && c !== a) index.push(a, b, c);
  }
  return { points, index };
}
/** 16-bit indices reach 65,535 points, so big models become several parts. */
function split({ points, index }: Welded): MeshPart[] {
  const out: MeshPart[] = [];
  let seen = new Map<number, number>();
  let v: number[] = [];
  let t: number[] = [];
  const close = (): void => {
    if (t.length) out.push({ c: 0, v: base64(Int16Array.from(v)), i: base64(Uint16Array.from(t)) });
    seen = new Map();
    v = [];
    t = [];
  };
  for (let i = 0; i < index.length; i += 3) {
    if (seen.size > MAX_POINTS) close();
    for (const p of [index[i], index[i + 1], index[i + 2]]) {
      let n = seen.get(p);
      if (n === undefined) {
        n = seen.size;
        seen.set(p, n);
        for (let k = 0; k < 3; k++) v.push(Math.round(points[p * 3 + k] * 100));
      }
      t.push(n);
    }
  }
  close();
  return out;
}
