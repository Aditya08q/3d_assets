import { testMode, testSite } from '@/lib/server/mode';

/** Stays on every page while the site runs on stand-ins, so nobody mistakes it for the live site. */
export default function TestBadge() {
  if (!testMode()) return null;
  return (
    <p
      role="note"
      style={{
        position: 'fixed',
        left: '12px',
        bottom: '12px',
        zIndex: 60,
        margin: 0,
        padding: '7px 14px',
        borderRadius: '99px',
        background: '#ffd84d',
        color: '#140804',
        font: '600 13px/1.4 system-ui, sans-serif',
        pointerEvents: 'none',
      }}
    >
      {testSite() ? 'Test mode: nothing is sold or charged. Please do not enter real details.' : 'Test mode: nothing is sold or charged'}
    </p>
  );
}
