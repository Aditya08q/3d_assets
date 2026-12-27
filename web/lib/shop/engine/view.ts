// What a product page needs to draw a product: the 3D engine plus the parts for
// the customer's choices. Imported on demand, so pages open before it arrives.
import type { MeshFile } from '../schema';
import type { Choice, Product } from '../types';
import { build, meshParts, type Part } from './forge.mjs';

export { Stage } from './stage';
export type Lum = (u: number, v: number) => number;

const files = new Map<string, Promise<MeshFile>>();
function fetchMesh(src: string): Promise<MeshFile> {
  let f = files.get(src);
  if (!f) {
    f = fetch(src).then((r) => {
      if (!r.ok) throw new Error(`3D model: ${r.status}`);
      return r.json() as Promise<MeshFile>;
    });
    f.catch(() => files.delete(src));
    files.set(src, f);
  }
  return f;
}

export async function partsOf(p: Pick<Product, 'model' | 'fields'>, c: Choice, lum?: Lum): Promise<Part[]> {
  if (!p.model) return [];
  if (p.model.kind === 'mesh') return meshParts(await fetchMesh(p.model.src));
  const [first, second] = p.fields ?? [];
  return build(p.model.id, { text: c.text[0]?.trim() || first?.sample, text2: c.text[1] ?? second?.sample, font: c.font, pose: c.pose, lum });
}

/** Turns a photo into brightness values for a lithophane. It never leaves the browser. */
export async function readPhoto(file: File): Promise<Lum> {
  const im = await createImageBitmap(file);
  const W = 300;
  const H = 224;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) throw new Error('no canvas');
  const k = Math.max(W / im.width, H / im.height);
  x.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) * 0.35, im.width * k, im.height * k);
  im.close();
  const d = x.getImageData(0, 0, W, H).data;
  const l = Float32Array.from({ length: W * H }, (_, i) => (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255);
  // Stretch the contrast between the darkest and brightest 2%.
  const s = Float32Array.from(l).sort();
  const lo = s[Math.floor(s.length * 0.02)];
  const range = Math.max(0.05, (s[Math.floor(s.length * 0.98)] || 1) - lo);
  for (let i = 0; i < l.length; i++) l[i] = Math.min(1, Math.max(0.03, (l[i] - lo) / range));
  return (u, v) => {
    const X = Math.min(W - 1.001, Math.max(0, u * (W - 1)));
    const Y = Math.min(H - 1.001, Math.max(0, (1 - v) * (H - 1)));
    const i = Math.floor(X);
    const j = Math.floor(Y);
    const p = X - i;
    const q = Y - j;
    return (l[j * W + i] * (1 - p) + l[j * W + i + 1] * p) * (1 - q) + (l[(j + 1) * W + i] * (1 - p) + l[(j + 1) * W + i + 1] * p) * q;
  };
}
