'use client';

// Tells the server which page was opened, so it can count it. Nothing is stored on
// the device and nothing says who is looking: a visit is a page opened from outside
// this site. Browsers that ask not to be tracked are not counted at all.
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

type Nav = Navigator & { globalPrivacyControl?: boolean };
const quiet = (): boolean => navigator.doNotTrack === '1' || Boolean((navigator as Nav).globalPrivacyControl);
function tell(what: Record<string, unknown>): void {
  if (quiet()) return;
  void fetch('/api/visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) }).catch(() => undefined);
}
export const countStep = (step: 'cart' | 'checkout'): void => tell({ step });

const from = (): string => {
  try {
    return new URL(document.referrer).hostname;
  } catch {
    return '';
  }
};
/** The page this tab is on, so that a re-render is not a second view. */
let last = '';

export default function Visits(): null {
  const path = usePathname();
  useEffect(() => {
    if (path === last || path.startsWith('/admin') || path.startsWith('/pay')) return;
    const opened = !last;
    last = path;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const host = from();
    tell({ path, ...(opened && nav?.type === 'navigate' && host !== location.hostname ? { first: true, from: host } : {}) });
  }, [path]);
  return null;
}
