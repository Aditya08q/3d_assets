// Next.js calls register() once in every server process, before the first request.
// It starts the clean-up that keeps the promises on /privacy. That must not depend
// on orders arriving or on email being set up, so it runs on its own timer.
const EVERY_MS = 3_600_000;
const held = globalThis as typeof globalThis & { markTidy?: NodeJS.Timeout };

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { hasDatabase } = await import('@/lib/server/mode');
  if (!hasDatabase() || held.markTidy) return;
  const { tidy } = await import('@/lib/orders/store');
  const run = (): void => void tidy().catch((e: unknown) => console.error('clean-up failed, trying again in an hour:', e instanceof Error ? e.message : 'unknown error'));
  held.markTidy = setInterval(run, EVERY_MS);
  held.markTidy.unref();
  run();
}
