export { Invalid } from '../schema';
/** There is nowhere to save. */
export class ReadOnly extends Error {}
/** The thing being saved changed since it was opened. */
export class Newer extends Error {}
