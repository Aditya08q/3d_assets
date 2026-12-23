// Generated from the original single-file markup; edit freely.
const MARQUEE = ['AI chat agents', 'Drone light shows', 'Digital billboards', '3D printing', 'Workflow automation', 'Sky branding', 'Hoardings', 'Rapid prototyping', 'Architectural models'];

export default function Marquee() {
  return (
    <div className="mq vh" aria-hidden="true">
      <div id="mq">
        {[...MARQUEE, ...MARQUEE].map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}
