// Generated from the original single-file markup; edit freely.
import { SoonTag } from '@/components/ComingSoon';
import ServiceArt from '@/components/art/ServiceArt';
import { PANELS } from '@/lib/content/services';

export default function Services() {
  return (
    <section className="band vh" id="services" style={{ borderTop: '1px solid var(--line)' }}>
      {' '}
      <div className="wrap">
        {' '}
        <div className="ph rv" style={{ marginBottom: '0' }}>
          <div>
            <div className="eyebrow">{'Services'}</div>
            <h2>
              {'Four services.'}
              <br />
              {'One standard.'}
            </h2>
          </div>
          <p className="desc" style={{ margin: '0' }}>
            {
              'Each service runs as its own studio with its own team and tools, so a wedding planner and a SaaS founder both arrive somewhere built for them.'
            }
          </p>
        </div>{' '}
        <div className="slist" id="slist">
          {PANELS.map((p, i) => (
            <a key={p.id} className="srow" data-i={i} data-cur="Open" href={`#${p.id}`}>
              <span className="sn">{p.n}</span>
              <span className="sd">
                <SoonTag id={p.id} />
                {p.d}
              </span>
              <span className="sa">→</span>
              <div className="sart">
                <ServiceArt id={p.id} />
              </div>
            </a>
          ))}
        </div>{' '}
      </div>{' '}
    </section>
  );
}
