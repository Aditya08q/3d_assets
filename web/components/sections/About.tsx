// Generated from the original single-file markup; edit freely.
import { Words } from '@/components/Split';

const SPECS = [
  ['1000', '+', 'drones per show, scalable'],
  ['24', '/7', 'agent uptime for your customers'],
  ['5', '', 'billboard formats across the city'],
  ['48', 'h', 'typical prototype turnaround'],
];

export default function About() {
  return (
    <section className="band vh" id="about">
      {' '}
      <div className="wrap">
        {' '}
        <div className="eyebrow">{'The studio'}</div>{' '}
        <p className="statement" id="statement">
          <Words text="We sit where software meets spectacle. The same team that trains your AI agent can light up your launch night, put your name above the expressway and hand you the prototype the next morning." />
        </p>{' '}
        <div className="specs" id="specs">
          {SPECS.map(([n, s, l]) => (
            <div key={l}>
              <b>
                <span className="cnt" data-n={n}>
                  {n}
                </span>
                <em>{s}</em>
              </b>
              <span>{l}</span>
            </div>
          ))}
        </div>{' '}
        <p className="small" style={{ marginTop: '16px' }}>
          {'Service ranges offered, not past results.'}
        </p>{' '}
      </div>{' '}
    </section>
  );
}
