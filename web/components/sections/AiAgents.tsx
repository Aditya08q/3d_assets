// Generated from the original single-file markup; edit freely.
import { Crumb, NextService } from '@/components/ServiceNav';
import { FlowContent } from '@/components/art/Scenes';
import { BOTS } from '@/lib/content/bots';

const FEATURES = [
  ['c', 'Trained on your catalogue and policies', 'Answers stay on-brand and accurate.'],
  ['b', 'Takes real actions', 'Books slots, updates orders and logs leads in your CRM.'],
  ['k', 'Hands off cleanly', 'Routes tricky chats to your team with the full context.'],
] as const;

function FeatureIcon({ k }: { k: 'c' | 'b' | 'k' }) {
  return (
    <svg viewBox="0 0 24 24">
      {k === 'c' && <path d="M4 5h16v11H8l-4 4z" />}
      {k === 'b' && <path d="M5 12l4 4L19 6" />}
      {k === 'k' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 3" />
        </>
      )}
    </svg>
  );
}

export default function AiAgents() {
  return (
    <section className="band pillar vs" id="ai" hidden>
      {' '}
      <div className="wrap">
        <Crumb id="ai" />
        {' '}
        <div className="ph rv">
          {' '}
          <div>
            <div className="eyebrow">{'AI agents and automation'}</div>
            <h2>{'Digital intelligence that talks to your customers.'}</h2>
          </div>{' '}
          <div>
            {' '}
            <p className="desc">
              {
                'Custom AI assistants, workflow bots and interactive web agents that answer, qualify, book and follow up, trained on your products and wired into the tools you already use.'
              }
            </p>{' '}
            <div className="who">
              <span>{'Startups'}</span>
              <span>{'SaaS'}</span>
              <span>{'E-commerce'}</span>
              <span>{'Enterprises'}</span>
            </div>{' '}
            <div className="ctas">
              <a className="btn p mag" href="#chatin">
                {'Try the live demo'}
              </a>
              <a className="btn mag" href="#contact" data-p="AI Agents">
                {'Book a discovery call'}
              </a>
              <a className="btn mag" href="#quote" data-q="ai">
                {'Estimate the cost'}
              </a>
            </div>{' '}
          </div>{' '}
        </div>{' '}
        <div className="cols">
          {' '}
          <div className="panel rv">
            {' '}
            <div className="chat-top">
              <div className="av"></div>
              <div>
                <b id="agname">{'Nova, store assistant'}</b>
                <small>{'Typically replies instantly'}</small>
              </div>
              <span className="live" id="live" hidden>
                {'Live AI'}
              </span>
            </div>{' '}
            <div className="presets" id="presets">
              {(Object.entries(BOTS) as [string, { label: string }][]).map(([k, b]) => (
                <button key={k} type="button" data-k={k} className={k === 'shop' ? 'on' : ''}>
                  {b.label}
                </button>
              ))}
            </div>{' '}
            <div className="msgs" id="msgs" aria-live="polite" data-lenis-prevent=""></div>{' '}
            <form className="chat-in" id="chatf">
              <input
                id="chatin"
                placeholder={'Ask the agent anything…'}
                autoComplete="off"
                aria-label="Message"
              />
              <button aria-label="Send">
                <svg viewBox="0 0 24 24">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>{' '}
            <p className="small" style={{ padding: '0 20px 14px' }} id="chatnote">
              {'Scripted preview with sample answers. A live build connects to your own data.'}
            </p>{' '}
          </div>{' '}
          <div className="panel pad rv">
            {' '}
            <h3>{'How an agent works for you'}</h3>{' '}
            <p className="mute">
              {'Every message is understood, acted on and logged, with a human pulled in only when needed.'}
            </p>{' '}
            <svg
              className="flow"
              id="flow"
              viewBox="0 0 420 260"
              aria-label="Diagram: customer message flows to the agent, which updates CRM, calendar and WhatsApp"
            >
              <FlowContent />
            </svg>{' '}
            <div className="feat" id="aifeat">
              {FEATURES.map(([i, b, s]) => (
                <div key={i}>
                  <FeatureIcon k={i} />
                  <p>
                    <b>{b}</b>
                    <span>{s}</span>
                  </p>
                </div>
              ))}
            </div>{' '}
            <div className="logos">
              <span>{'WhatsApp'}</span>
              <span>{'Shopify'}</span>
              <span>{'HubSpot'}</span>
              <span>{'Zoho'}</span>
              <span>{'Slack'}</span>
              <span>{'Google Calendar'}</span>
              <span>{'Razorpay'}</span>
            </div>{' '}
          </div>{' '}
        </div>{' '}
        <NextService id="ai" />
      </div>{' '}
    </section>
  );
}
