'use client';

import { useEffect } from 'react';

// Module-level guard: React Strict Mode runs effects twice in development, and
// the behaviour module attaches listeners and WebGL contexts that must exist once.
let started = false;

/** Wires the site's behaviour onto the server-rendered markup after hydration. */
export default function StudioRuntime(): null {
  useEffect(() => {
    if (started) return;
    started = true;
    void (async () => {
      const [{ installVendorGlobals }, { initStudio }] = await Promise.all([
        import('@/lib/vendor'),
        import('@/lib/studio'),
      ]);
      installVendorGlobals();
      initStudio();
    })();
  }, []);
  return null;
}
