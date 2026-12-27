'use client';

import { useEffect } from 'react';

// Module-level guard: React Strict Mode runs effects twice in development, and
// the behaviour modules attach listeners and WebGL contexts that must exist once.
let started = false;

/** Wires the site's behaviour (lib/studio) onto the server-rendered markup after hydration. */
export default function StudioRuntime(): null {
  useEffect(() => {
    if (started) return;
    started = true;
    void import('@/lib/studio').then(({ initStudio }) => initStudio());
  }, []);
  return null;
}
