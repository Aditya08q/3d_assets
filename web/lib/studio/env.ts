// Facts about the visitor's device, read once when the behaviour modules load
// (they are only ever imported in the browser, from components/StudioRuntime).
export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DPR = Math.min(devicePixelRatio || 1, 2);
/** A precise pointer (mouse/trackpad) and motion allowed: custom cursor, sparks, tilt. */
export const FINE = matchMedia('(pointer:fine)').matches && !RM;

export const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, RM ? 0 : ms));
