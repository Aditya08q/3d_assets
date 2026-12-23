// Generated from the original single-file markup; edit freely.
import { ServiceLock } from '@/components/ComingSoon';
import { Crumb, NextService } from '@/components/ServiceNav';
import { CrowdContent } from '@/components/art/Scenes';
import { EVT, TIERS, TIMELINE } from '@/lib/content/drones';
import { seeded } from '@/lib/rng';
import { isComingSoon } from '@/lib/content/services';

/** Scatter of drones across a tier card (count = drones / 8, fixed seed per tier). */
function TierDots({ count, ti }: { count: string; ti: number }) {
  const rnd = seeded(ti * 97 + 13);
  return (
    <>
      {Array.from({ length: Math.round(+count / 8) }, (_, i) => {
        const cx = (rnd() * 390 + 5) | 0;
        const cy = (rnd() * 80 + 5) | 0;
        const o = (0.35 + rnd() * 0.65).toFixed(2);
        return <circle key={i} cx={cx} cy={cy} r="1.6" fill={i % 6 ? '#f2ede3' : '#ff4d2e'} opacity={o} />;
      })}
    </>
  );
}

export default function DroneShows() {
  return (
    <section className="band pillar vs" id="drones" hidden>
      {' '}
      <div className="wrap">
        <Crumb id="drones" />
        <div className="ph rv">
          {' '}
          <div>
            <div className="eyebrow">{'Drone light shows'}</div>
            <h2>{'Aerial shows that write your name in the sky.'}</h2>
          </div>{' '}
          <div>
            {' '}
            <p className="desc">
              {
                'Synchronised LED drone formations for brand launches, festivals and luxury weddings. Logos, portraits and countdowns, choreographed to music and visible from kilometres away.'
              }
            </p>{' '}
            <div className="who">
              <span>{'Event agencies'}</span>
              <span>{'Brands'}</span>
              <span>{'Government'}</span>
              <span>{'Wedding planners'}</span>
            </div>{' '}
            {!isComingSoon('drones') && (
              <div className="ctas">
                <a className="btn p mag" href="#dform">
                  {'Request a show proposal'}
                </a>
                <a className="btn mag" href="#quote" data-q="drones">
                  {'Estimate the cost'}
                </a>
              </div>
            )}{' '}
          </div>{' '}
        </div>{' '}
        <ServiceLock id="drones">
          <div className="cols r">
            {' '}
            <div className="panel rv">
              {' '}
              <form className="form" id="dform">
                {' '}
                <div className="steps" id="dsteps">
                  <i className="on"></i>
                  <i></i>
                  <i></i>
                  <i></i>
                </div>{' '}
                <div className="step on">
                  <h3>{'What are you celebrating?'}</h3>
                  <div className="opts" id="evt">
                    {EVT.map(([v, l], i) => (
                      <label key={v}>
                        <input type="radio" name="evt" id={`evt-${v}`} value={v} defaultChecked={i === 0} />
                        <span>{l}</span>
                      </label>
                    ))}
                  </div>
                  <p className="small" style={{ marginTop: '12px' }}>
                    {'Pick one to preview its formation in the sky.'}
                  </p>
                </div>{' '}
                <div className="step">
                  <h3>{'When and where?'}</h3>{' '}
                  <div className="row2">
                    <label className="fld">
                      {'Show date'}
                      <input type="date" id="ddate" />
                    </label>
                    <label className="fld">
                      {'City'}
                      <input id="dcity" placeholder="e.g. Jaipur" />
                    </label>
                  </div>{' '}
                  <label className="fld">
                    {'Venue type'}
                    <select id="dvenue">
                      <option>{'Open ground or stadium'}</option>
                      <option>{'Beach or waterfront'}</option>
                      <option>{'Palace, resort or farmhouse'}</option>
                      <option>{'City skyline'}</option>
                    </select>
                  </label>
                </div>{' '}
                <div className="step">
                  <h3>{'How big a sky?'}</h3>{' '}
                  <p className="big" id="dcountv">
                    {'300'}
                  </p>
                  <p className="mute" style={{ marginBottom: '6px' }}>
                    {'drones'}
                  </p>{' '}
                  <input
                    type="range"
                    id="dcount"
                    min="50"
                    max="1000"
                    step="50"
                    defaultValue="300"
                    aria-label="Drone count"
                  />{' '}
                  <p className="small" id="dhint"></p>{' '}
                  <label className="fld" style={{ marginTop: '14px' }}>
                    {'Budget range'}
                    <select id="dbudget">
                      <option>{'Under ₹10 lakh'}</option>
                      <option>{'₹10 to 25 lakh'}</option>
                      <option>{'₹25 to 50 lakh'}</option>
                      <option>{'₹50 lakh and above'}</option>
                    </select>
                  </label>
                </div>{' '}
                <div className="step">
                  <h3>{'Where should we send the proposal?'}</h3>{' '}
                  <div className="row2">
                    <label className="fld">
                      {'Name'}
                      <input id="dname" autoComplete="name" />
                    </label>
                    <label className="fld">
                      {'Email'}
                      <input id="demail" type="email" autoComplete="email" />
                    </label>
                  </div>{' '}
                  <div id="dsum" className="small"></div>
                </div>{' '}
                <div className="nav2">
                  <button type="button" className="btn" id="dback">
                    {'Back'}
                  </button>
                  <button className="btn p" id="dnext">
                    {'Continue'}
                  </button>
                </div>{' '}
              </form>{' '}
            </div>{' '}
            <div className="panel rv">
              {' '}
              <div className="sky" id="skyw" data-cur="Click">
                <canvas id="sky"></canvas>
                <div className="moon"></div>
                <div className="lbl">
                  <b id="skyt">{'Luxury wedding'}</b>
                  {'Formation preview'}
                </div>
                <svg
                  className="crowd"
                  id="crowd"
                  viewBox="0 0 800 70"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <CrowdContent />
                </svg>
              </div>{' '}
            </div>{' '}
          </div>{' '}
          <div className="tiers" id="tiers">
            {TIERS.map((t, ti) => (
              <div key={t.n} className={`tier rv${t.hot ? ' hot' : ''}`}>
                {t.hot && <span className="pill">Most booked</span>}
                <svg className="dr" viewBox="0 0 400 90" preserveAspectRatio="none">
                  <TierDots count={t.c} ti={ti} />
                </svg>
                <h3>{t.n}</h3>
                <p className="k" style={{ marginTop: '10px' }}>
                  {t.c}
                </p>
                <p className="mute">{t.l}</p>
                <p style={{ marginTop: '14px' }}>
                  From <b>{t.p}</b>
                </p>
                <ul>
                  {t.f.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>{' '}
          <p className="small" style={{ marginTop: '12px' }}>
            {'Sample packages and starting prices for the prototype.'}
          </p>{' '}
          <div className="tl rv" id="tl">
            {TIMELINE.map(([b, s]) => (
              <div key={b}>
                <b>{b}</b>
                <span>{s}</span>
              </div>
            ))}
          </div>{' '}
        </ServiceLock>
        <NextService id="drones" />
      </div>{' '}
    </section>
  );
}
