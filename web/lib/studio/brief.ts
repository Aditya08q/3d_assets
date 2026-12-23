// Carries what a visitor set up in a demo (an agent, a print) into the contact
// form, so they never have to describe it again. Nothing is sent until they do.
import { byId, input } from './dom';
import { RM } from './env';
import { route } from './router';

export function openBrief(service: string, message: string): void {
  byId<HTMLSelectElement>('csvc').value = service;
  byId<HTMLTextAreaElement>('cmsg').value = message;
  void route('contact').then(() => setTimeout(() => input('cname').focus({ preventScroll: true }), RM ? 100 : 1400));
}
