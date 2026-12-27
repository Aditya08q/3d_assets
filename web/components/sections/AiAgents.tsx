// Generated from the original single-file markup; edit freely.
import { Crumb, NextService } from '@/components/ServiceNav';
import { FlowContent } from '@/components/art/Scenes';
import { BOTS, type Bot, type BotKey } from '@/lib/content/bots';

const FEATURES = [
  ['c', 'Trained on your catalogue and policies', 'Answers stay on-brand and accurate.'],
  ['b', 'Takes real actions', 'Books slots, updates orders and logs leads in your CRM.'],
  ['k', 'Hands off cleanly', 'Routes tricky chats to your team with the full context.'],
] as const;

const TOOLS = ['WhatsApp', 'Shopify', 'HubSpot', 'Zoho', 'Slack', 'Google Calendar', 'Razorpay'];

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
              <a className="btn p mag" href="#chatbox">
                {'Try the demo'}
              </a>
              <a className="btn mag" href="#contact" data-p="AI Agents">
                {'Book a discovery call'}
              </a>
            </div>
          </div>
        </div>
        <div className="cols">
          <div className="panel rv" id="chatbox">
            <div className="presets" id="presets" role="group" aria-label="Choose a demo agent">
              {(Object.entries(BOTS) as [BotKey, Bot][]).map(([k, b]) => (
                <button key={k} type="button" data-k={k} className={k === 'shop' ? 'on' : ''} aria-pressed={k === 'shop'}>
                  <b>{b.label}</b>
                  <span>{b.does}</span>
                </button>
              ))}
            </div>
            <div className="chat-top">
              <div className="av"></div>
              <div>
                <b id="agname">{'Nova, store assistant'}</b>
                <small>{'Typically replies instantly'}</small>
              </div>
              <span className="live" id="live" hidden>
                {'Live AI'}
              </span>
              <button type="button" className="chatre" id="chatre" hidden>
                {'Start over'}
              </button>
            </div>
            <div className="msgs" id="msgs" role="log" aria-live="polite" aria-label="Conversation" tabIndex={0} data-lenis-prevent=""></div>
            <div className="sugs" id="sugs" role="group" aria-label="Suggested questions"></div>
            <form className="chat-in" id="chatf">
              <input id="chatin" placeholder={'Ask the agent anything…'} autoComplete="off" enterKeyHint="send" maxLength={400} aria-label="Message" />
              <button id="chatsend" aria-label="Send">
                <svg viewBox="0 0 24 24">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>
            <p className="small chatnote" id="chatnote">
              {'Scripted preview. The answers and actions are examples, and a live build connects to your own tools.'}
            </p>
          </div>
          <div className="panel pad rv agwork">
            <h3>{'Watch it work'}</h3>
            <p className="mute">{'Ask a question and see what the agent does before it replies.'}</p>
            <svg
              className="flow"
              id="flow"
              viewBox="0 0 420 260"
              role="img"
              aria-label="Diagram: a customer message goes to the agent, which uses your data, calendar and WhatsApp"
            >
              <FlowContent />
            </svg>
            <p className="logempty" id="aglogempty">
              {'Actions will appear here.'}
            </p>
            <ol className="aglog" id="aglog" aria-label="What the agent did" hidden></ol>
            <div className="agcta">
              <p>
                <b>{'Want an agent like this?'}</b>
                <span>{'Tell us your tools and we scope a pilot of 3 to 4 weeks.'}</span>
              </p>
              <div className="ctas">
                <button type="button" className="btn p" id="agwant">
                  {'Get one like this'}
                </button>
                <a className="btn" href="#quote" data-q="ai">
                  {'Estimate the cost'}
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="feat3 rv" id="aifeat">
          {FEATURES.map(([i, b, s]) => (
            <div key={i}>
              <FeatureIcon k={i} />
              <b>{b}</b>
              <span>{s}</span>
            </div>
          ))}
        </div>
        <div className="logos rv">
          {TOOLS.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <NextService id="ai" />
      </div>
    </section>
  );
}
