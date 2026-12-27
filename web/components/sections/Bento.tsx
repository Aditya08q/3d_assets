// Generated from the original single-file markup; edit freely.
import { BentoMapContent } from '@/components/art/Scenes';
import { seeded } from '@/lib/rng';

/** Ring of twinkling drones on the bento drone tile (fixed seed 41). */
function BentoDots() {
  const rnd = seeded(41);
  return (
    <>
      {Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * Math.PI * 2;
        const r = 34 + (i % 3) * 14;
        const cx = `${(48 + Math.cos(a) * r * 0.62 + rnd() * 5).toFixed(1)}%`;
        const cy = `${(44 + Math.sin(a) * r * 0.5 + rnd() * 5).toFixed(1)}%`;
        const dur = `${(1.4 + rnd() * 2).toFixed(1)}s`;
        return (
          <circle key={i} cx={cx} cy={cy} r="1.8" fill={i % 7 ? '#f2ede3' : '#ff4d2e'}>
            <animate attributeName="opacity" values=".2;1;.2" dur={dur} repeatCount="indefinite" />
          </circle>
        );
      })}
    </>
  );
}

export default function Bento() {
  return (
    <section className="band vh" id="bento">
      {' '}
      <div className="wrap">
        {' '}
        <div className="ph rv" style={{ marginBottom: '0' }}>
          <div>
            <div className="eyebrow">{'At a glance'}</div>
            <h2>{'Everything a launch needs, under one roof.'}</h2>
          </div>
          <p className="desc" style={{ margin: '0' }}>
            {
              'Software, sky, street and studio. Pick one service or combine them into a single campaign with one team behind it.'
            }
          </p>
        </div>{' '}
        <div className="bento" id="bentog">
          <div className="btile bt-chat">
            <div className="mchat">
              <div className="u">Can you deliver by Friday?</div>
              <div className="b">Yes. Order before 6 pm today and it arrives Friday morning.</div>
              <div className="u">Perfect, add it to my cart</div>
              <div className="b">Done. Want me to apply your 10% member discount?</div>
            </div>
            <div>
              <p>AI agents</p>
              <h3>Replies in seconds, day or night</h3>
            </div>
          </div>
          <div className="btile bt-drn">
            <svg aria-hidden="true">
              <BentoDots />
            </svg>
            <p className="k">
              1000<em>+</em>
            </p>
            <p>drones per show, scalable</p>
          </div>
          <div className="btile bt-map">
            <svg id="bmap" viewBox="0 0 600 660" aria-hidden="true">
              <BentoMapContent />
            </svg>
            <p className="k" style={{ fontSize: 'clamp(40px,4vw,60px)' }}>
              5
            </p>
            <p>cities with billboard sites</p>
          </div>
          <div className="btile bt-prt">
            <div className="layers">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${(i * 0.35).toFixed(2)}s`, width: `${100 - Math.abs(4 - i) * 9}%`, alignSelf: 'center' }}></i>
              ))}
            </div>
            <p className="k" style={{ fontSize: 'clamp(40px,4vw,60px)' }}>
              48<em>h</em>
            </p>
            <p>typical prototype</p>
          </div>
          <div className="btile bt-bb">
            <div className="mbb">
              <b>Season sale</b>
              <b>Homes by the lake</b>
              <b>Test drives open</b>
            </div>
            <h3>Rotating creatives on digital screens</h3>
            <p>Five formats, booked by the week</p>
          </div>
          <a className="btile bt-cta" href="#contact" data-cur="Go">
            <span className="ar">→</span>
            <p className="k">Start a project</p>
            <p>One brief, one team</p>
          </a>
        </div>{' '}
      </div>{' '}
    </section>
  );
}
