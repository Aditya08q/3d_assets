// Carries what a visitor set up in a demo (an agent, a print) into the contact
// form, so they never have to describe it again. Nothing is sent until they do:
// their 3D file leaves the device only when they press Send.
import { MODEL_MB, upload } from '@/lib/orders/upload';
import { byId, h, input, setKids } from './dom';
import { RM } from './env';
import { route } from './router';

let file: File | undefined;
/** Files that already reached the server, so that pressing Send again does not send them twice. */
const ids = new WeakMap<File, string>();
const fits = (f: File): boolean => f.size <= MODEL_MB * 1024 * 1024;

/** Sets the file that goes with the brief, or takes it off. */
export function attach(f?: File): void {
  file = f;
  const box = byId('cfile');
  box.hidden = !f;
  if (!f) return setKids(box);
  const off = h('button', { attrs: { type: 'button', style: 'border:0;background:none;font:inherit;color:inherit;text-decoration:underline;cursor:pointer;padding:8px' } }, 'Remove file');
  off.onclick = () => attach();
  setKids(
    box,
    h('span', null, fits(f) ? 'Attached to this brief' : 'Too big to attach. We will ask you for this file'),
    h('span', null, `: ${f.name}, ${Math.max(0.1, f.size / 1e6).toFixed(1)} MB`),
    off,
  );
}
/** The file that Send will upload. */
export const attached = (): File | undefined => (file && fits(file) ? file : undefined);
/** What the owner should know about a file that is too big to send. */
export const tooBig = (): string => (file && !fits(file) ? `\n\nI have a file to send you: ${file.name} (${Math.round(file.size / 1e6)} MB)` : '');
/** The server no longer has the upload: send the file again next time. */
export const forgetUpload = (): void => {
  if (file) ids.delete(file);
};
export async function sendAttached(): Promise<string[]> {
  const f = attached();
  if (!f) return [];
  let id = ids.get(f);
  if (!id) {
    id = (await upload('model', f)).id;
    ids.set(f, id);
  }
  return [id];
}

export function openBrief(service: string, message: string, f?: File): void {
  byId<HTMLSelectElement>('csvc').value = service;
  byId<HTMLTextAreaElement>('cmsg').value = message;
  attach(f);
  void route('contact').then(() => setTimeout(() => input('cname').focus({ preventScroll: true }), RM ? 100 : 1400));
}
