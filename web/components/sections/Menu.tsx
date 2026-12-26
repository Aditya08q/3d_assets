// Generated from the original single-file markup; edit freely.
import type { CSSProperties } from 'react';
import ServiceArt from '@/components/art/ServiceArt';
import { isComingSoon, MENU, PANELS } from '@/lib/content/services';

export default function Menu() {
  return (
    <div className="menu" id="menu" role="dialog" aria-label="Site menu" aria-hidden="true">
      {' '}
      <div className="mwrap">
        <div className="mlist" id="mlist">
          {MENU.map(([id, n, d], i) => (
            <a key={id} className="mi" href={id.startsWith('/') ? id : `#${id}`} style={{ '--i': i } as CSSProperties} data-i={i} tabIndex={-1}>
              <span className="mn">{n}</span>
              <small>{isComingSoon(id) ? 'Coming soon' : d}</small>
            </a>
          ))}
        </div>
        <div className="mprev" id="mprev">
          <div className="mdef on">Mark</div>
          {PANELS.map((p) => (
            <div key={p.id}>
              <ServiceArt id={p.id} prefix="m" />
            </div>
          ))}
        </div>
      </div>{' '}
      <div className="mfoot">
        <span>{'hello@yourdomain.com'}</span>
        <span>{'+91 55555 55555'}</span>
        <span>{'Placeholder contact details'}</span>
      </div>{' '}
    </div>
  );
}
