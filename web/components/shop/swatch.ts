/** A round swatch: up to four colours as slices. */
export function pie(colours: readonly string[]): string {
  const u = colours.slice(0, 4);
  if (u.length < 2) return u[0] ?? 'transparent';
  const slices = u.map((x, i) => `${x} ${(i / u.length) * 100}% ${((i + 1) / u.length) * 100}%`);
  return `conic-gradient(from ${u.length === 2 ? 225 : 0}deg,${slices.join(',')})`;
}
