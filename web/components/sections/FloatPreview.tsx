// Generated from the original single-file markup; edit freely.
import ServiceArt from '@/components/art/ServiceArt';
import { PANELS } from '@/lib/content/services';

export default function FloatPreview() {
  return (
    <div className="float" id="float" aria-hidden="true">
      {PANELS.map((p) => (
        <div key={p.id}>
          <ServiceArt id={p.id} prefix="f" />
        </div>
      ))}
    </div>
  );
}
