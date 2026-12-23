// Generated from the original single-file markup; edit freely.
import { ServiceLock } from '@/components/ComingSoon';
import { Crumb, NextService } from '@/components/ServiceNav';
import { IndiaMapContent, StreetContent } from '@/components/art/Scenes';
import { AD_COLOURS, ADS, FORMATS } from '@/lib/content/billboards';
import { isComingSoon } from '@/lib/content/services';

export default function Billboards() {
  return (
    <section className="band pillar vs" id="billboards" hidden>
      {' '}
      <div className="wrap">
        <Crumb id="billboards" />
        <div className="ph rv">
          {' '}
          <div>
            <div className="eyebrow">{'Outdoor billboard advertising'}</div>
            <h2>{'High-visibility media where the city slows down.'}</h2>
          </div>{' '}
          <div>
            {' '}
            <p className="desc">
              {
                'Strategic hoardings and digital billboards at high-traffic junctions, expressways and business districts. Pick your sites and weeks; we handle printing, mounting and proof of display.'
              }
            </p>{' '}
            <div className="who">
              <span>{'Retail brands'}</span>
              <span>{'Real estate'}</span>
              <span>{'Local advertisers'}</span>
              <span>{'National advertisers'}</span>
            </div>{' '}
            {!isComingSoon('billboards') && (
              <div className="ctas">
                <a className="btn p mag" href="#sites">
                  {'Book an ad slot'}
                </a>
                <a className="btn mag" href="#quote" data-q="billboards">
                  {'Estimate the cost'}
                </a>
              </div>
            )}{' '}
          </div>{' '}
        </div>{' '}
        <ServiceLock id="billboards">
          <div className="cols r">
            {' '}
            <div className="panel rv bbp">
              {' '}
              <div className="street" id="street">
                {' '}
                <div className="sk d"></div>
                <div className="sk n"></div>{' '}
                <svg
                  id="streetsvg"
                  viewBox="0 0 800 500"
                  preserveAspectRatio="xMidYMax slice"
                  aria-hidden="true"
                >
                  <StreetContent />
                </svg>{' '}
                <div className="bb">
                  <i className="lamp a"></i>
                  <i className="lamp b"></i>
                  <div className="frame" id="frame">
                    {ADS.map(([bg, fg, h, s], i) => (
                      <div key={h} className={`ad${i ? '' : ' on'}`} style={{ background: bg, color: fg }}>
                        <b>{h}</b>
                        <small>{s}</small>
                      </div>
                    ))}
                    <div className="uad"></div>
                  </div>
                </div>{' '}
                <div className="tod" id="tod" role="group" aria-label="Time of day">
                  <button type="button" data-t="day">
                    {'Day'}
                  </button>
                  <button type="button" data-t="dusk" className="on">
                    {'Dusk'}
                  </button>
                  <button type="button" data-t="night">
                    {'Night'}
                  </button>
                </div>{' '}
                <div className="bbcap" id="bbcap">
                  {'Sample ads · 40×20 ft hoarding'}
                </div>{' '}
              </div>{' '}
              <div className="bbtools">
                {' '}
                <label className="bbup">
                  <input type="file" id="adup" accept="image/*" />
                  <svg viewBox="0 0 24 24">
                    <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
                  </svg>
                  <span>{'Upload your ad'}</span>
                </label>{' '}
                <input
                  type="text"
                  id="adtxt"
                  maxLength={44}
                  placeholder="Or type your headline"
                  aria-label="Billboard headline"
                />{' '}
                <div className="sw" id="adsw" aria-label="Billboard colour">
                  {AD_COLOURS.map(([b], i) => (
                    <button key={b} type="button" data-i={i} style={{ background: b }} aria-label={`Colour ${i + 1}`} className={i ? '' : 'on'}></button>
                  ))}
                </div>{' '}
                <button type="button" className="bbreset" id="adreset" hidden>
                  {'Show samples'}
                </button>{' '}
                <p className="bbhint">
                  {'Best at a 12:5 ratio, such as 2400 × 1000 px. Your image stays in your browser.'}
                </p>{' '}
              </div>{' '}
            </div>{' '}
            <div className="panel rv mapp" id="mapp">
              {' '}
              <div className="maphead">
                <div>
                  <h3>{'Sites across India'}</h3>
                  <p className="small" id="mapsel"></p>
                </div>
                <button className="btn" id="mapall" type="button">
                  {'All cities'}
                </button>
              </div>{' '}
              <div className="mapw">
                <svg
                  id="map"
                  viewBox="0 0 600 660"
                  role="img"
                  aria-label="Map of India with billboard site pins"
                >
                  <IndiaMapContent />
                </svg>
                <div className="tip" id="tip"></div>
              </div>{' '}
            </div>{' '}
          </div>{' '}
          <div className="panel rv" style={{ marginTop: '24px' }}>
            {' '}
            <div className="wkh">
              <span>{'Site'}</span>
              <span id="wkl"></span>
            </div>{' '}
            <div className="sites" id="sites"></div>{' '}
            <div className="sum">
              <div>
                <div className="small">{'Selected'}</div>
                <div className="k" id="bsum">
                  {'No weeks yet'}
                </div>
                <div className="small" id="bimp">
                  {'Tap free weeks to plan a campaign'}
                </div>
              </div>
              <a className="btn p" href="#contact" data-p="Billboards">
                {'Request booking'}
              </a>
            </div>{' '}
            <p className="small" style={{ padding: '12px 20px' }}>
              {'Real city locations; availability, footfall and rates are samples for the prototype.'}
            </p>{' '}
          </div>{' '}
          <div className="formats rv" id="formats">
            {FORMATS.map(([b, s]) => (
              <div key={b}>
                <b>{b}</b>
                <span>{s}</span>
              </div>
            ))}
          </div>{' '}
        </ServiceLock>
        <NextService id="billboards" />
      </div>{' '}
    </section>
  );
}
