// Generated from the original single-file markup; edit freely.
export default function QuoteBuilder() {
  return (
    <section className="band vh" id="quote" style={{ borderTop: '1px solid var(--line)' }}>
      {' '}
      <div className="wrap">
        {' '}
        <div className="ph rv" style={{ marginBottom: '0' }}>
          <div>
            <div className="eyebrow">{'Quote builder'}</div>
            <h2>{'Know your budget in a minute.'}</h2>
          </div>
          <p className="desc" style={{ margin: '0' }}>
            {
              'Pick a service and answer three quick questions. You see a price range straight away, and can send it to us when it looks right.'
            }
          </p>
        </div>{' '}
        <div className="qb rv">
          {' '}
          <div className="qtabs" id="qtabs" role="tablist" aria-label="Service"></div>{' '}
          <div className="qbody">
            {' '}
            <div className="qq">
              <div className="steps" id="qsteps">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
              </div>
              <div id="qstep" aria-live="polite"></div>{' '}
              <div className="nav2">
                <button type="button" className="btn" id="qback">
                  {'Back'}
                </button>
                <button type="button" className="btn p" id="qnext">
                  {'Next'}
                </button>
              </div>
            </div>{' '}
            <div className="qr">
              <div className="small" id="qlabel">
                {'Estimated budget'}
              </div>
              <div className="qrange">
                <b id="qlo">{'₹0'}</b>
                <span>{'to'}</span>
                <b id="qhi">{'₹0'}</b>
              </div>
              <div className="small" id="qmon"></div>{' '}
              <div className="qmeter">
                <i id="qbar"></i>
              </div>
              <ul className="qsum" id="qsum"></ul>{' '}
              <p className="small">
                {'Sample pricing for the prototype. Final quotes depend on scope, site and dates.'}
              </p>
            </div>{' '}
          </div>{' '}
        </div>{' '}
      </div>{' '}
    </section>
  );
}
