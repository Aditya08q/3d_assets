// Generated from the original single-file markup; edit freely.
import type { Business } from '@/lib/shop/types';

export default function Contact({ business: { email, phone, whatsapp } }: { business: Business }) {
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
            <b>{email || 'hello@yourdomain.com'}</b>
            <span style={{ marginTop: '10px' }}>{'Phone and WhatsApp'}</span>
            <b>{phone || '+91 55555 55555'}</b>
            {email && phone ? null : (
              <span className="small" style={{ color: '#3b1309' }}>
                {'Placeholder contact details.'}
              </span>
            )}
            {whatsapp ? (
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', marginTop: '10px' }}>
                {'Chat on WhatsApp'}
              </a>
            ) : null}
          </div>{' '}
        </div>{' '}
        <form id="cform">
          {' '}
          <div className="row2">
            <label className="fld">
              {'Name'}
              <input id="cname" autoComplete="name" required maxLength={80} />
            </label>
            <label className="fld">
              {'Email'}
              <input id="cemail" type="email" autoComplete="email" required maxLength={254} />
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
            <textarea id="cmsg" rows={4} maxLength={4000} defaultValue={''}></textarea>
          </label>{' '}
          <p className="small" id="cfile" role="status" style={{ color: '#3b1309', marginBottom: '14px' }} hidden></p>{' '}
          <p className="small" style={{ color: '#3b1309', marginBottom: '14px' }}>
            {'We use these details only to answer you.'} <a href="/privacy" style={{ textDecoration: 'underline' }}>{'Privacy'}</a>
          </p>{' '}
          <label aria-hidden="true" style={{ position: 'absolute', left: '-9999px' }}>
            {'Leave this empty'}
            <input id="cweb" tabIndex={-1} autoComplete="off" />
          </label>{' '}
          <button className="btn p mag">
            {'Send brief '}
            <svg viewBox="0 0 16 16">
              <path d="M1 8h13M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" fill="none" />
            </svg>
          </button>{' '}
          <div id="cdone" role="status" style={{ marginTop: '16px' }}></div>{' '}
        </form>{' '}
      </div>{' '}
    </section>
  );
}
