// The 3D-print order form: six short steps that together describe a part fully.
// Every control names the Spec field it sets (data-g + data-v for button groups,
// data-f for inputs, data-n for steppers) and data-if marks parts that only apply
// to some choices. Behaviour: lib/studio/printer.
import type { ReactNode } from 'react';
import { BREAKS, FINISHES, LAYER_NAMES, MATS, MAX_QTY, OPTS, PCOL, START, type Opt } from '@/lib/content/printing';

const STEPS = ['Part', 'Material', 'Quality', 'Finish', 'Order', 'Review'];

function Label({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="plab" id={id}>
      {children}
    </div>
  );
}

/** A labelled group of buttons where one is chosen. */
function Pick({ g, label, cols = 3 }: { g: keyof typeof OPTS; label: string; cols?: number }) {
  const opts: readonly Opt[] = OPTS[g];
  return (
    <>
      <Label id={`l-${g}`}>{label}</Label>
      <div className={`popt c${cols}`} role="group" aria-labelledby={`l-${g}`} data-g={g}>
        {opts.map(([v, n, hint]) => (
          <button key={v} type="button" data-v={v} className={START[g] === v ? 'on' : ''} aria-pressed={START[g] === v}>
            <b>{n}</b>
            {hint && <span>{hint}</span>}
          </button>
        ))}
      </div>
    </>
  );
}

function Stepper({ n, label, max, min = 0 }: { n: 'qty' | 'inserts' | 'magnets'; label: string; max: number; min?: number }) {
  return (
    <div className="stepper">
      <button type="button" data-by="-1" aria-label="One less">
        {'−'}
      </button>
      <input type="number" id={n} data-n={n} inputMode="numeric" min={min} max={max} defaultValue={START[n]} aria-label={label} />
      <button type="button" data-by="1" aria-label="One more">
        {'+'}
      </button>
    </div>
  );
}

function Check({ f, title, hint }: { f: 'assemble' | 'trial' | 'secret'; title: string; hint: string }) {
  return (
    <label className="pcheck">
      <input type="checkbox" id={f} data-f={f} />
      <span>
        <b>{title}</b>
        <span>{hint}</span>
      </span>
    </label>
  );
}

const RATINGS = [
  ['strength', 'Strength'],
  ['heat', 'Heat'],
  ['flex', 'Flexibility'],
  ['detail', 'Detail'],
] as const;

export default function PrintConfigurator() {
  return (
    <div className="panel rv pquote" id="pquote">
      <div className="psteps" id="psteps" role="group" aria-label="Order steps">
        {STEPS.map((t, i) => (
          <button key={t} type="button" data-step={i} className={i ? '' : 'on'}>
            {t}
          </button>
        ))}
      </div>
      <div className="q">
        <p className="upmsg warn" id="pnote" role="status" hidden></p>

        <div className="pstep">
          <h3>{'What are we making?'}</h3>
          <Pick g="product" label="Pick the closest. We set good starting options for it." />
          <Label id="l-src">{'Do you have a 3D file?'}</Label>
          <div className="popt c2" role="group" aria-labelledby="l-src" data-g="src">
            <button type="button" data-v="model" className="on" aria-pressed>
              <b>{'Yes, or use a sample'}</b>
              <span>{'Add it in the preview panel'}</span>
            </button>
            <button type="button" data-v="idea" aria-pressed={false}>
              <b>{'No, design it for me'}</b>
              <span>{'Describe it and we model it'}</span>
            </button>
          </div>
          <div data-if="model">
            <Label id="l-size">{'Exact size in mm. The part keeps its shape.'}</Label>
            <div className="dims" role="group" aria-labelledby="l-size">
              {['x', 'y', 'z'].map((d) => (
                <label key={d}>
                  <span>{d.toUpperCase()}</span>
                  <input type="number" id={`d${d}`} inputMode="decimal" min="0.5" max="5000" step="any" />
                </label>
              ))}
            </div>
            <label className="fld psize">
              <span>
                {'Scale '}
                <b id="sclv">{'100%'}</b>
              </span>
              <input type="range" id="scl" min="25" max="300" step="5" defaultValue="100" />
            </label>
            <p className="upmsg warn" id="sizemsg" role="status" hidden></p>
          </div>
          <div data-if="idea" hidden>
            <label className="fld ptop">
              {'Describe the part'}
              <textarea id="idea" data-f="idea" rows={4} maxLength={1500} placeholder="What it does, what it looks like, what it has to fit"></textarea>
            </label>
            <p className="upmsg warn" id="ideamsg" role="alert" hidden>
              {'Add a short description so we know what to design.'}
            </p>
            <label className="fld">
              {'Rough size'}
              <input id="ideaSize" data-f="ideaSize" maxLength={80} placeholder="e.g. 10 × 6 × 3 cm" />
            </label>
          </div>
        </div>

        <div className="pstep" hidden>
          <h3>{'Material and colour'}</h3>
          <Label id="l-use">{'Where will it be used?'}</Label>
          <div className="popt wrapd" role="group" aria-labelledby="l-use" data-g="use">
            {OPTS.use.map(([v, n], i) => (
              <button key={v} type="button" data-v={v} className={i ? '' : 'on'} aria-pressed={!i}>
                <b>{n}</b>
              </button>
            ))}
          </div>
          <div className="pwarn" id="usemsg" role="status" hidden></div>
          <Label id="l-mat">{'Material'}</Label>
          <div className="matrow" id="mats" role="group" aria-labelledby="l-mat" data-g="mat">
            {MATS.map((x, i) => (
              <button key={x.id} type="button" data-v={x.id} className={i ? '' : 'on'} aria-pressed={!i}>
                <i style={{ background: x.hex }}></i>
                <span>{x.name}</span>
              </button>
            ))}
          </div>
          <div className="matinfo">
            <dl>
              <div>
                <dt>{'Good for'}</dt>
                <dd id="matgood">{MATS[0].good}</dd>
              </div>
              <div>
                <dt>{'Avoid for'}</dt>
                <dd id="matavoid">{MATS[0].avoid}</dd>
              </div>
              <div>
                <dt>{'Softens at'}</dt>
                <dd id="matsoft">{`About ${MATS[0].soft} °C`}</dd>
              </div>
            </dl>
            <div className="rates">
              {RATINGS.map(([k, n]) => (
                <div key={k}>
                  <span>{n}</span>
                  <div id={`r-${k}`} role="img" aria-label={`${MATS[0][k]} / 5`}>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <i key={v} className={v <= MATS[0][k] ? 'on' : ''}></i>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="plab" id="l-col">
            {'Colour '}
            <b id="pcoln">{'Ivory'}</b>
          </div>
          <div className="sw" id="pcol" role="group" aria-labelledby="l-col" data-g="colour">
            <button type="button" data-v="Natural" style={{ background: MATS[0].hex }} aria-label="Natural" title="Natural" className="nat"></button>
            {PCOL.map(([n, c]) => (
              <button key={n} type="button" data-v={n} style={{ background: c }} aria-label={n} title={n} className={n === START.colour ? 'on' : ''}></button>
            ))}
            <button type="button" data-v="Custom" aria-label="Custom colour" title="Custom colour" className="cust"></button>
          </div>
          <p className="small" id="dothint" hidden>{'Colours with a dot are painted on.'}</p>
          <label className="chex" data-if="custom" hidden>
            <span>{'Pick your exact colour'}</span>
            <input type="color" id="chex" data-f="custom" defaultValue="#3f7fbf" />
          </label>
          <div data-if="fdm">
            <Pick g="second" label="How many colours?" />
          </div>
        </div>

        <div className="pstep" hidden>
          <h3>{'Quality and strength'}</h3>
          <Label id="l-layer">{'Surface quality'}</Label>
          <div className="popt c3" id="layers" role="group" aria-labelledby="l-layer" data-g="layer">
            {LAYER_NAMES.map(([n, hint], i) => (
              <button key={n} type="button" data-v={i} className={i === 1 ? 'on' : ''} aria-pressed={i === 1}>
                <b>{n}</b>
                <span>{hint}</span>
                <em>{`${[0.3, 0.2, 0.1][i]} mm`}</em>
              </button>
            ))}
          </div>
          <div data-if="fdm">
            <label className="fld ptop">
              <span>
                {'Inside fill '}
                <b id="infv">{'20%'}</b>
              </span>
              <input type="range" id="inf" data-f="infill" min="10" max="100" step="5" defaultValue="20" />
              <small>{'More fill makes the part stronger, heavier and slower to print.'}</small>
            </label>
            <Pick g="pattern" label="Fill pattern" />
            <Pick g="walls" label="Wall thickness" />
          </div>
          <div data-if="solid" hidden>
            <Pick g="inside" label="Inside" cols={2} />
          </div>
          <Pick g="fit" label="How closely must it fit other parts?" cols={2} />
          <Pick g="face" label="Which side must look best?" cols={4} />
        </div>

        <div className="pstep" hidden>
          <h3>{'Finish and extras'}</h3>
          <Label id="l-fin">{'Finish'}</Label>
          <div className="popt c2" id="fins" role="group" aria-labelledby="l-fin" data-g="finish">
            {FINISHES.map(([v, n, cost, hint], i) => (
              <button key={v} type="button" data-v={v} className={i ? '' : 'on'} aria-pressed={!i}>
                <b>{n}</b>
                <span>{hint}</span>
                <em>{cost ? `+₹${cost.toLocaleString('en-IN')}` : 'Included'}</em>
              </button>
            ))}
          </div>
          <div data-if="painted" hidden>
            <Pick g="sheen" label="Paint sheen" />
          </div>
          <Label id="l-ext">{'Extras'}</Label>
          <div className="pext">
            <div className="pline">
              <span>
                <b>{'Threaded inserts'}</b>
                <span>{'Metal threads for screws, ₹25 each'}</span>
              </span>
              <Stepper n="inserts" label="Threaded inserts" max={50} />
            </div>
            <div data-if="inserts" hidden>
              <Pick g="insertSize" label="Screw size" cols={4} />
            </div>
            <div className="pline">
              <span>
                <b>{'Magnets'}</b>
                <span>{'Fitted into the part, ₹40 each'}</span>
              </span>
              <Stepper n="magnets" label="Magnets" max={50} />
            </div>
          </div>
          <Pick g="textStyle" label="Text or logo, ₹100" />
          <label className="fld ptop" data-if="text" hidden>
            {'What should it say, and where?'}
            <input id="ptext" data-f="text" maxLength={120} placeholder="e.g. MARK 2026, on the base" />
          </label>
          <Check f="assemble" title="Put the parts together for me" hint="For models made of several pieces, ₹200" />
        </div>

        <div className="pstep" hidden>
          <h3>{'Order details'}</h3>
          <Label id="l-qty">{'Quantity'}</Label>
          <div className="pqty">
            <Stepper n="qty" label="Quantity" min={1} max={MAX_QTY} />
            <div className="brk" id="brk" role="group" aria-label="Quantity discounts">
              {[...BREAKS].reverse().map(([n, d]) => (
                <button key={n} type="button" data-q={n}>
                  <b>{`${n}+`}</b> <span>{`${d * 100}% off`}</span>
                </button>
              ))}
            </div>
          </div>
          <div data-if="many" hidden>
            <Check f="trial" title="Test piece first" hint="We print one for you to approve before the rest" />
          </div>
          <Pick g="speed" label="Speed" cols={2} />
          <label className="fld ptop">
            {'Needed by (optional)'}
            <input type="date" id="pdate" data-f="date" />
          </label>
          <p className="upmsg warn" id="datemsg" role="status" hidden></p>
          <Pick g="pack" label="Packaging" cols={2} />
          <Pick g="ship" label="Delivery" cols={2} />
          <label className="fld ptop" data-if="deliver">
            {'PIN code'}
            <input id="ppin" data-f="pin" inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="e.g. 302001" />
          </label>
          <Check f="secret" title="Keep my design confidential" hint="We won't show it or reuse it" />
          <label className="fld ptop">
            {'Anything else we should know?'}
            <textarea id="pnotes" data-f="notes" rows={3} maxLength={1500} placeholder="Parts it must fit, reference links, special requests"></textarea>
          </label>
        </div>

        <div className="pstep" hidden>
          <h3>{'Check your order'}</h3>
          <div className="psheet" id="psheet"></div>
          <div id="pbreakd">
            <Label id="l-pay">{'What you pay for'}</Label>
            <dl className="pbreak" id="pbreak" aria-labelledby="l-pay"></dl>
          </div>
          <p className="small">{'Sample rates. The final price is confirmed after we check your file.'}</p>
        </div>
      </div>
      <div className="qt pbar" id="pbar">
        <div>
          <div className="big" id="qtot">
            {'₹0'}
          </div>
          <div className="lines" id="qlines"></div>
        </div>
        <div className="pnav">
          <button type="button" className="btn" id="pback" hidden>
            {'Back'}
          </button>
          <button type="button" className="btn p" id="pask">
            {'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
