export { Invalid } from '../schema';
/** The host's disk refused a save. */
export class ReadOnly extends Error {}
/** The thing being saved changed since it was opened. */
export class Newer extends Error {}
