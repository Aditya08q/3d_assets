// "Coming soon" state for services listed in COMING_SOON (lib/content/services.ts):
// a see-through lock over a service page's tools, and a small tag for lists.
import type { ReactNode } from 'react';
import { isComingSoon, type ServiceId } from '@/lib/content/services';

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" />
      <path d="M8 10.5V7.2a4 4 0 0 1 8 0v3.3M12 14.6v2.6" />
    </svg>
  );
}

/** Small lock + "Coming soon" pill. Renders nothing for services that are open. */
export function SoonTag({ id }: { id: ServiceId }) {
  if (!isComingSoon(id)) return null;
  return (
    <span className="soon">
      <LockIcon />
      <span>Coming soon</span>
    </span>
  );
}

/** Keeps its children visible but unusable (`inert`: no mouse, keyboard or screen reader) while the service is locked. */
export function ServiceLock({ id, children }: { id: ServiceId; children: ReactNode }) {
  if (!isComingSoon(id)) return <>{children}</>;
  return (
    <div className="svclock">
      <div inert>{children}</div>
      <div className="lockveil">
        <div className="lockcard">
          <LockIcon />
          <p>Coming soon</p>
        </div>
      </div>
    </div>
  );
}
