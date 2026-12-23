// Deterministic pseudo-random numbers (Park–Miller). The illustrations use a
// fixed seed so the server render and the browser always draw the same picture.
export type Rng = () => number;

export function seeded(seed: number): Rng {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
