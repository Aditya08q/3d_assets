// Generated from the original single-file markup; edit freely.
export default function DroneShows() {
  return (
    <section className="band pillar vs" id="drones" hidden>
      {' '}
      <div className="wrap">
        {' '}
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
            <div className="ctas">
              <a className="btn p mag" href="#dform">
                {'Request a show proposal'}
              </a>
              <a className="btn mag" href="#quote" data-q="drones">
                {'Estimate the cost'}
              </a>
            </div>{' '}
          </div>{' '}
        </div>{' '}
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
                <div className="opts" id="evt"></div>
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
              ></svg>
            </div>{' '}
          </div>{' '}
        </div>{' '}
        <div className="tiers" id="tiers"></div>{' '}
        <p className="small" style={{ marginTop: '12px' }}>
          {'Sample packages and starting prices for the prototype.'}
        </p>{' '}
        <div className="tl rv" id="tl"></div>{' '}
      </div>{' '}
    </section>
  );
}
