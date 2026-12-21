// Generated from the original single-file markup; edit freely.
import { MATS, MODELS, PCOL } from '@/lib/content/printing';

import { Crumb, NextService } from '@/components/ServiceNav';
export default function Printing3D() {
  return (
    <section className="band pillar vs" id="print" hidden>
      {' '}
      <div className="wrap">
        <Crumb id="print" />
        {' '}
        <div className="ph rv">
          {' '}
          <div>
            <div className="eyebrow">{'3D printing and rapid prototyping'}</div>
            <h2>{'From file to physical part in days, not weeks.'}</h2>
          </div>{' '}
          <div>
            {' '}
            <p className="desc">
              {
                'On-demand 3D printed parts, architectural models, film and event props and industrial prototypes. Upload a model to watch it print and get a price in seconds.'
              }
            </p>{' '}
            <div className="who">
              <span>{'Engineers'}</span>
              <span>{'Product designers'}</span>
              <span>{'Architects'}</span>
              <span>{'Creators'}</span>
            </div>{' '}
            <div className="ctas">
              <a className="btn p mag" href="#upl">
                {'Upload a 3D file'}
              </a>
              <a className="btn mag" href="#quote" data-q="print">
                {'Estimate the cost'}
              </a>
            </div>{' '}
          </div>{' '}
        </div>{' '}
        <div className="cols">
          {' '}
          <div className="panel rv">
            {' '}
            <div className="viewer" id="viewer" data-cur="Drag">
              <canvas id="v3"></canvas>
              <span className="vlbl">{'Drag to rotate'}</span>
              <div className="vt">
                <button type="button" id="replay">
                  {'Replay print'}
                </button>
              </div>
              <div className="meta" id="vmeta"></div>
              <div className="prog">
                <b id="vpct">{'0%'}</b>
                {'printed'}
              </div>
            </div>{' '}
            <div className="mdl" id="mdl" role="group" aria-label="Sample models">
              {MODELS.map(([k, n], i) => (
                <button key={k} type="button" data-k={k} className={i ? '' : 'on'}>
                  {n}
                </button>
              ))}
            </div>{' '}
            <label className="drop" id="drop">
              <input type="file" id="upl" accept=".stl,.obj" />
              <svg viewBox="0 0 24 24">
                <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
              </svg>
              {'Drop an STL or OBJ file here, or click to upload'}
            </label>{' '}
          </div>{' '}
          <div className="panel rv" style={{ display: 'flex', flexDirection: 'column' }}>
            {' '}
            <div className="q" style={{ paddingTop: '22px' }}>
              {' '}
              <h3>{'Instant quote'}</h3> <div className="mats" id="mats">
                {MATS.map(([n, , d, c], i) => (
                  <button key={n} type="button" data-i={i} className={i ? '' : 'on'}>
                    <i style={{ background: c }}></i>
                    <span>
                      <b>{n}</b>
                      <span>{d}</span>
                    </span>
                  </button>
                ))}
              </div>{' '}
              <div className="pcfg">
                <span>
                  {'Colour '}
                  <b id="pcoln" style={{ color: 'var(--ink)' }}>
                    {'Ivory'}
                  </b>
                </span>
                <div className="sw" id="pcol" aria-label="Print colour">
                  {PCOL.map(([n, c], i) => (
                    <button key={n} type="button" data-i={i} style={{ background: c }} aria-label={n} title={n} className={i ? '' : 'on'}></button>
                  ))}
                </div>
              </div>{' '}
              <div className="row2" style={{ marginTop: '16px' }}>
                {' '}
                <label className="fld">
                  {'Quantity'}
                  <input type="number" id="qty" min="1" max="500" defaultValue="1" />
                </label>{' '}
                <label className="fld">
                  {'Finish'}
                  <select id="fin">
                    <option value="0">{'Standard, as printed'}</option>
                    <option value="1">{'Sanded and primed'}</option>
                    <option value="2">{'Painted to colour'}</option>
                  </select>
                </label>{' '}
              </div>{' '}
              <label className="fld">
                {'Infill '}
                <b id="infv" style={{ color: 'var(--ink)' }}>
                  {'20%'}
                </b>
                <input type="range" id="inf" min="10" max="100" step="5" defaultValue="20" />
              </label>{' '}
              <div className="row2">
                {' '}
                <label className="fld">
                  {'Size '}
                  <b id="sclv" style={{ color: 'var(--ink)' }}>
                    {'100%'}
                  </b>
                  <input type="range" id="scl" min="25" max="300" step="5" defaultValue="100" />
                </label>{' '}
                <label className="fld">
                  {'Layer quality'}
                  <select id="lq" defaultValue={'1'}>
                    <option value="0">{'Draft, 0.3 mm layers'}</option>
                    <option value="1">{'Standard, 0.2 mm layers'}</option>
                    <option value="2">{'Fine, 0.1 mm layers'}</option>
                  </select>
                </label>{' '}
              </div>{' '}
            </div>{' '}
            <div className="qt" style={{ marginTop: 'auto' }}>
              <div className="lines" id="qlines"></div>
              <div style={{ textAlign: 'right' }}>
                <div className="small">{'Total'}</div>
                <div className="big" id="qtot">
                  {'₹0'}
                </div>
              </div>
            </div>{' '}
            <p className="small" style={{ padding: '12px 20px' }}>
              {'Sample rates. Units are read as millimetres.'}
            </p>{' '}
          </div>{' '}
        </div>{' '}
        <NextService id="print" />
      </div>{' '}
    </section>
  );
}
