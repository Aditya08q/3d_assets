// Generated from the original single-file markup; edit freely.
export default function Contact() {
  return (
    <section className="band contact" id="contact">
      {' '}
      <div className="wrap grid">
        {' '}
        <div>
          {' '}
          <h2>{"Let's make something people look up at."}</h2>{' '}
          <p style={{ marginTop: '24px', fontSize: '18px', maxWidth: '38ch' }}>
            {
              'Tell us what you need. Your brief goes straight to the lead for that service, and you hear back within one working day.'
            }
          </p>{' '}
          <div className="reach">
            <span>{'Studio email'}</span>
            <b>{'hello@yourdomain.com'}</b>
            <span style={{ marginTop: '10px' }}>{'Phone and WhatsApp'}</span>
            <b>{'+91 55555 55555'}</b>
            <span className="small" style={{ color: '#3b1309' }}>
              {'Placeholder contact details.'}
            </span>
          </div>{' '}
        </div>{' '}
        <form id="cform">
          {' '}
          <div className="row2">
            <label className="fld">
              {'Name'}
              <input id="cname" autoComplete="name" required />
            </label>
            <label className="fld">
              {'Email'}
              <input id="cemail" type="email" autoComplete="email" required />
            </label>
          </div>{' '}
          <div className="row2">
            <label className="fld">
              {'Service'}
              <select id="csvc">
                <option>{'AI Agents'}</option>
                <option>{'Drone Shows'}</option>
                <option>{'Billboards'}</option>
                <option>{'3D Printing'}</option>
                <option>{'More than one'}</option>
              </select>
            </label>
            <label className="fld">
              {'Timeline'}
              <select id="ctime">
                <option>{'This month'}</option>
                <option>{'In 1 to 3 months'}</option>
                <option>{'Later this year'}</option>
                <option>{'Just exploring'}</option>
              </select>
            </label>
          </div>{' '}
          <label className="fld">
            {'Project details'}
            <textarea id="cmsg" rows={4} defaultValue={''}></textarea>
          </label>{' '}
          <button className="btn p mag">
            {'Send brief '}
            <svg viewBox="0 0 16 16">
              <path d="M1 8h13M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" fill="none" />
            </svg>
          </button>{' '}
          <div id="cdone" style={{ marginTop: '16px' }}></div>{' '}
        </form>{' '}
      </div>{' '}
    </section>
  );
}
