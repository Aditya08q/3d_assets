// Generated from the original single-file markup; edit freely.
import PrintConfigurator from '@/components/PrintConfigurator';
import PrintShop from '@/components/PrintShop';
import { MODELS, UNITS } from '@/lib/content/printing';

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
              <a className="btn p mag" href="/shop">
                {'Browse the shop'}
              </a>
              <button type="button" className="btn mag" id="uplgo">
                {'Upload a 3D file'}
              </button>
            </div>
          </div>
        </div>
        <PrintShop />
        <div className="pshead rv">
          <h3>{'Print your own file'}</h3>
          <p>{'Have a design already? Drop it in, choose the material and finish, and see the price as you go.'}</p>
        </div>
        <div className="cols pcols">
          <div className="panel rv pbox" id="pbox">
            <div className="viewer" id="viewer" data-cur="Drag">
              <canvas id="v3" tabIndex={0} role="img" aria-label="3D preview of your part. Use the left and right arrow keys to rotate it."></canvas>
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
            </div>
            <label className="drop" id="drop">
              <input type="file" id="upl" accept=".stl,.obj" />
              <svg viewBox="0 0 24 24">
                <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
              </svg>
              <span>
                <b id="dropt">{'Drop your STL or OBJ here, or click to choose'}</b>
                <small id="drops">{'Up to 60 MB. We only get it if you send us your brief.'}</small>
              </span>
            </label>
            <p className="upmsg" id="upmsg" role="status" hidden></p>
            <div className="punit" id="punit" hidden>
              <span>{'Units in your file'}</span>
              <div className="seg" id="unit" role="group" aria-label="Units in your file">
                {UNITS.map(([n], i) => (
                  <button key={n} type="button" data-i={i} className={i ? '' : 'on'} aria-pressed={!i}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="mdlh small">{'No file yet? Try a sample'}</div>
            <div className="mdl" id="mdl" role="group" aria-label="Sample models">
              {MODELS.map(([k, n], i) => (
                <button key={k} type="button" data-k={k} className={i ? '' : 'on'} aria-pressed={!i}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <PrintConfigurator />
        </div>
        <NextService id="print" />
      </div>
    </section>
  );
}
