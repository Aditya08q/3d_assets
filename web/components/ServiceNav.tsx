// "← All services · Service n of 4" at the top of each service page and the
// "Next service" link at the bottom.
import { SERVICE_IDS, SERVICE_NAMES, type ServiceId } from '@/lib/content/services';

export function Crumb({ id }: { id: ServiceId }) {
  return (
    <div className="crumb">
      <a href="#services">← All services</a>
      <span>{`Service ${SERVICE_IDS.indexOf(id) + 1} of 4`}</span>
    </div>
  );
}

export function NextService({ id }: { id: ServiceId }) {
  const nx = SERVICE_IDS[(SERVICE_IDS.indexOf(id) + 1) % 4];
  return (
    <a className="nextsvc" href={`#${nx}`}>
      <div>
        <span>Next service</span>
        <b>{SERVICE_NAMES[nx]}</b>
      </div>
      <i>→</i>
    </a>
  );
}
