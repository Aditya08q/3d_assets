// Sends a customer's file from the browser. The answer is a number that the order
// then names; the file itself can only be opened by the shop.
export const MODEL_MB = 20;
export type Sent = { id: string; name: string };

/** Smaller, and without the location that phones write into photos. */
async function shrink(file: Blob): Promise<Blob> {
  const im = await createImageBitmap(file);
  const k = Math.min(1, 3000 / Math.max(im.width, im.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.width * k));
  c.height = Math.max(1, Math.round(im.height * k));
  const x = c.getContext('2d');
  if (!x) throw new Error('This browser could not prepare the photo.');
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, c.width, c.height);
  im.close();
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
  if (!b) throw new Error('This browser could not prepare the photo.');
  return b;
}

export async function upload(kind: 'photo' | 'model', file: File): Promise<Sent> {
  if (kind === 'model' && file.size > MODEL_MB * 1024 * 1024) throw new Error(`That file is over ${MODEL_MB} MB.`);
  const data = kind === 'photo' ? await shrink(file) : file;
  let r: Response;
  try {
    r = await fetch(`/api/files?kind=${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name.slice(-90)) }, body: data });
  } catch {
    throw new Error('Your file was not sent. Check your internet and try again.');
  }
  const o = (await r.json().catch(() => ({}))) as Partial<Sent> & { error?: string };
  if (!r.ok || !o.id || !o.name) throw new Error(o.error ?? 'Your file was not sent. Try again.');
  return { id: o.id, name: o.name };
}
