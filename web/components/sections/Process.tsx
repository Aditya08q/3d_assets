// Generated from the original single-file markup; edit freely.
const STAGES = [
  ['Discover', 'A 30-minute call to pin down goals, audience, budget and dates. You get a written scope within 48 hours.'],
  ['Design', 'Prototypes, 3D flight simulations, site plans or test prints you can see and approve before anything goes live.'],
  ['Deliver', 'We build, fly, mount or print, then report back with recordings, analytics and proof of display.'],
];

const FAQ = [
  ['Can I hire you for just one service?', 'Yes. Each service has its own team and pricing. Combining them, say a drone show plus billboards for a launch, gets you one project lead and one invoice.'],
  ['How far ahead should I book a drone show?', 'Six to eight weeks is comfortable, since airspace permissions take time. Shorter timelines are possible for private venues; ask us.'],
  ['Do your AI agents work in Hindi and other Indian languages?', 'Yes. Agents can reply in Hindi, Hinglish and major regional languages, switching to match how the customer writes.'],
  ['What file formats can I send for 3D printing?', 'STL and OBJ give an instant quote here. We also accept STEP, 3MF and design sketches for a manual quote.'],
  ['Do you provide proof that my billboard ran?', 'Every booking includes dated photos at mounting and mid-campaign, plus play logs for digital screens.'],
];

export default function Process() {
  return (
    <section className="band vh" id="process" style={{ borderTop: '1px solid var(--line)' }}>
      {' '}
      <div className="wrap">
        {' '}
        <div className="ph rv" style={{ marginBottom: '0' }}>
          <div>
            <div className="eyebrow">{'Process'}</div>
            <h2>{'One brief. One team that ships.'}</h2>
          </div>
          <p className="desc" style={{ margin: '0' }}>
            {
              'Every project, from a chatbot to a 500-drone finale, runs through the same three stages with a single point of contact.'
            }
          </p>
        </div>{' '}
        <div className="proc" id="proc">
          {STAGES.map(([h, p], i) => (
            <div key={h} className="rv">
              <p className="n">{`Stage ${i + 1}`}</p>
              <h3>{h}</h3>
              <p className="mute">{p}</p>
            </div>
          ))}
        </div>{' '}
        <div className="faq rv" id="faq">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <i></i>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>{' '}
      </div>{' '}
    </section>
  );
}
