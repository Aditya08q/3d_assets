// The four demo agents in the AI section: scripted answers and, for the live demo,
// the system prompt each one plays. Every scripted answer lists the example actions
// shown in the "Watch it work" panel and the questions offered next.
// AI-GUIDELINES §4: prompts never contain PII, replies are rendered as text.
import type { ServiceId } from './services';

export type BotKey = 'shop' | 'saas' | 'lead' | 'mark';
/** Which node of the flow diagram an action lights up. */
export type FlowNode = 'data' | 'cal' | 'wa';
/** [diagram node, tool name, what the agent did] */
export type Step = readonly [FlowNode, string, string];
/** `next`: questions offered afterwards; each must match an entry of the same bot. */
export type Answer = { match: RegExp; say: string; steps: readonly Step[]; next: readonly string[]; card?: boolean; go?: readonly [ServiceId, string] };
export type Bot = { name: string; label: string; does: string; open: string; chips: readonly string[]; brief: string; kb: readonly Answer[] };

/** First matching answer wins, so narrower patterns come first. */
export const BOTS: Record<BotKey, Bot> = {
  shop: {
    name: 'Nova, store assistant',
    label: 'E-commerce',
    does: 'Orders, sizes, returns',
    open: "Hi! I'm Nova. I can track orders, find sizes and sort returns. What can I help with?",
    chips: ['Where is my order?', 'Do you have this in size M?', 'I want to return something'],
    brief: 'an online store assistant that handles orders, sizes and returns',
    kb: [
      {
        match: /exchange|swap/,
        say: 'Sure. I can swap it for another size at the same pickup, with nothing extra to pay. Tell me the size you need.',
        steps: [
          ['data', 'Shopify', 'Checked the exchange policy'],
          ['data', 'Shopify', 'Switched the return to an exchange'],
        ],
        next: ['Do you have this in size M?', 'Where is my order?'],
      },
      {
        match: /return|refund/,
        say: "No problem. Your jacket is inside the 30-day window. I've booked a free pickup for tomorrow, 10 am to 1 pm. Refund lands within 3 days of pickup.",
        steps: [
          ['data', 'Shopify', 'Checked the 30-day return window'],
          ['cal', 'Calendar', 'Booked a pickup for tomorrow, 10 am'],
          ['wa', 'WhatsApp', 'Sent the pickup confirmation'],
        ],
        next: ['Exchange it instead', 'Where is my order?'],
      },
      {
        match: /\b(text|sms|whatsapp|link)\b/,
        say: "Sent. The tracking link is on your WhatsApp, and I'll message you again when it's out for delivery.",
        steps: [
          ['wa', 'WhatsApp', 'Sent the tracking link'],
          ['cal', 'Calendar', 'Set a delivery-day reminder'],
        ],
        next: ['Change my delivery address', 'I want to return something'],
      },
      {
        match: /address|pincode/,
        say: "You can still change it, because the parcel isn't out for delivery yet. Tell me the new pincode and I'll check the date still holds.",
        steps: [
          ['data', 'Shopify', 'Found order #48213'],
          ['data', 'Shopify', 'Checked the address can still change'],
        ],
        next: ['Where is my order?', 'I want to return something'],
      },
      {
        match: /order|track|where|\bship|deliver/,
        say: 'Order #48213 left our warehouse yesterday and is due Thursday by 7 pm. Want me to text you the tracking link?',
        steps: [
          ['data', 'Shopify', 'Found order #48213'],
          ['data', 'Shopify', 'Read the courier status: due Thursday'],
        ],
        next: ['Yes, text me the link', 'Change my delivery address'],
      },
      {
        match: /reserve|hold|\bbuy\b/,
        say: "Done. The olive overshirt in M is held for you for 24 hours, and I've sent a checkout link.",
        steps: [
          ['data', 'Shopify', 'Reserved 1 overshirt, olive, M'],
          ['wa', 'WhatsApp', 'Sent the checkout link'],
        ],
        next: ['Where is my order?', 'I want to return something'],
      },
      {
        match: /size|\bfit\b|medium|stock/,
        say: 'The linen overshirt in M is in stock in sand and olive. Based on your past orders, M fits you best.',
        steps: [
          ['data', 'Shopify', 'Checked stock for size M'],
          ['data', 'Shopify', 'Compared with past orders'],
        ],
        next: ['Reserve the olive one', 'I want to return something'],
        card: true,
      },
    ],
  },
  saas: {
    name: 'Atlas, onboarding guide',
    label: 'SaaS',
    does: 'Setup, plans, invites',
    open: "Welcome aboard. I'm Atlas. I can set up your workspace, connect tools or explain plans.",
    chips: ['Connect my Slack', 'Which plan do I need?', 'Invite my team'],
    brief: 'an onboarding agent that sets up accounts, connects tools and explains plans',
    kb: [
      {
        match: /hubspot|\bcrm\b/,
        say: "HubSpot is connected. I've matched your pipeline stages, and new deals will sync on their own from now on.",
        steps: [
          ['data', 'HubSpot', 'Connected the account'],
          ['data', 'HubSpot', 'Matched 5 pipeline stages'],
        ],
        next: ['Which plan do I need?', 'Invite my team'],
      },
      {
        match: /slack|connect|integrat/,
        say: "Done: Slack is connected to #sales-alerts. You'll get a ping whenever a deal moves stage. Want the same for HubSpot?",
        steps: [
          ['data', 'Slack', 'Connected #sales-alerts'],
          ['data', 'Slack', 'Sent a test alert'],
        ],
        next: ['Yes, connect HubSpot', 'Which plan do I need?'],
      },
      {
        match: /trial/,
        say: "Your 14-day Growth trial is on. I'll remind you 3 days before it ends, so nothing renews by surprise.",
        steps: [
          ['data', 'Billing', 'Started the Growth trial'],
          ['cal', 'Calendar', 'Set a reminder for day 11'],
        ],
        next: ['Invite my team', 'Connect my Slack'],
      },
      {
        match: /plan|price|cost|upgrade/,
        say: 'With 12 seats and API access, Growth fits best. I can start a 14-day trial with no card needed.',
        steps: [
          ['data', 'Billing', 'Read usage: 12 seats, API on'],
          ['data', 'Billing', 'Compared the three plans'],
        ],
        next: ['Start the trial', 'Invite my team'],
      },
      {
        match: /invite|team|seat|user/,
        say: "Send me their emails and I'll invite them as editors, with a 3-minute setup video each.",
        steps: [['data', 'Workspace', 'Checked free seats: 4 left']],
        next: ['Connect my Slack', 'Which plan do I need?'],
      },
    ],
  },
  lead: {
    name: 'Iris, sales qualifier',
    label: 'Lead qualifier',
    does: 'Questions, quotes, calls',
    open: "Hi, I'm Iris. Tell me a little about your project and I'll match you with the right specialist.",
    chips: ['We need a website chatbot', 'What does it cost?', 'Book a call'],
    brief: 'a sales agent that qualifies leads and books calls',
    kb: [
      {
        match: /under 1,?000|up to 10,?000|more than/,
        say: "Thanks, that's enough to size it. I'd start with one assistant on your website or WhatsApp. Want to go through it with a specialist?",
        steps: [
          ['data', 'HubSpot', 'Saved the monthly chat volume'],
          ['data', 'HubSpot', 'Marked the lead as qualified'],
        ],
        next: ['Book a call', 'What does it cost?'],
      },
      {
        match: /tuesday|wednesday/,
        say: "That slot is yours. On a real site, you'd get a calendar invite and a WhatsApp reminder now.",
        steps: [
          ['cal', 'Calendar', 'Held the slot with the AI lead'],
          ['data', 'HubSpot', 'Attached this chat to the lead'],
          ['wa', 'WhatsApp', 'Scheduled a reminder'],
        ],
        next: ['We need a website chatbot', 'What does it cost?'],
      },
      {
        match: /cost|price|budget|quote/,
        say: "Most builds start with a fixed-price pilot over 3 to 4 weeks, then a monthly plan. I'll have a specialist share a scoped quote.",
        steps: [
          ['data', 'HubSpot', 'Created a lead'],
          ['data', 'HubSpot', 'Asked a specialist for a quote'],
        ],
        next: ['Book a call', 'We need a website chatbot'],
      },
      {
        match: /\bcall\b|book|meet|demo|slot/,
        say: 'I have Tuesday 11:00 or Wednesday 16:30 open with our AI lead. Which works for you?',
        steps: [['cal', 'Calendar', 'Found 2 open slots this week']],
        next: ['Tuesday 11:00', 'Wednesday 16:30'],
      },
      {
        match: /chatbot|\bbot\b|agent|website/,
        say: 'Great fit. Roughly how many customer chats do you handle a month: under 1,000, up to 10,000, or more?',
        steps: [['data', 'HubSpot', 'Created a lead: website chatbot']],
        next: ['Under 1,000', 'Up to 10,000', 'More than 10,000'],
      },
    ],
  },
  mark: {
    name: 'Mark concierge',
    label: 'Ask about Mark',
    does: 'Our services and prices',
    open: "Hi, I'm the Mark concierge. Ask me anything about our AI agents, drone shows, billboards or 3D printing.",
    chips: ['How much is a drone show?', 'Can you print an architectural model?', 'Do you have billboards in Mumbai?'],
    brief: 'a website concierge that answers questions about our services',
    kb: [
      {
        match: /billboard|hoarding|mumbai|delhi|bengaluru|hyderabad|pune/,
        say: 'We have sample sites in Mumbai, Delhi, Bengaluru, Hyderabad and Pune. Tap a city on the map in the Billboards section to see sites and free weeks.',
        steps: [
          ['data', 'Site list', 'Looked up billboard cities'],
          ['cal', 'Calendar', 'Checked which weeks are free'],
        ],
        next: ['How much is a drone show?', 'What can your AI agents do?'],
        go: ['billboards', 'Open the billboard map'],
      },
      {
        match: /drone|\bsky\b|wedding|light show/,
        say: 'Drone shows start around ₹6 lakh for 100 drones and 6 to 8 minutes. Our Signature show, 300 drones, starts around ₹16 lakh. Book 6 to 8 weeks ahead for permissions.',
        steps: [
          ['data', 'Price list', 'Read the drone show packages'],
          ['cal', 'Calendar', 'Checked the lead time for permissions'],
        ],
        next: ['Do you have billboards in Mumbai?', 'What can your AI agents do?'],
        go: ['drones', 'Plan a drone show'],
      },
      {
        match: /print|model|prototype|\bstl\b|\b3d\b/,
        say: 'Yes. We print architectural models in resin or PLA, sanded and painted if you like. Upload an STL or OBJ in the 3D Printing section for an instant quote.',
        steps: [['data', 'Price list', 'Read materials and finishes']],
        next: ['How much is a drone show?', 'What can your AI agents do?'],
        go: ['print', 'Get a print quote'],
      },
      {
        match: /\bai\b|agent|\bbot|chat/,
        say: 'We build custom AI agents for support, sales and bookings, connected to WhatsApp, Shopify, HubSpot and more. Most start with a 3 to 4 week pilot.',
        steps: [['data', 'Services', 'Read the AI agents page']],
        next: ['How much is a drone show?', 'Can you print an architectural model?'],
      },
    ],
  },
};

export const SYS: Record<BotKey, string> = {
  shop: 'You are Nova, the AI shopping assistant of Loom & Co, a demo Indian fashion store. You appear as a live demo on the website of Mark studio, which builds AI agents. Help with orders, sizes, returns and recommendations. You may invent plausible demo details (order numbers, stock, prices in ₹) and keep them consistent.',
  saas: 'You are Atlas, the onboarding assistant of Flowdesk, a demo SaaS for sales teams. You appear as a live demo on the website of Mark studio, which builds AI agents. Help set up workspaces, connect tools and explain plans (Starter, Growth, Scale). You may invent plausible demo details and keep them consistent.',
  lead: 'You are Iris, the sales qualifier for Mark studio, which builds custom AI agents. Learn what the visitor needs (use case, monthly chat volume, tools, timeline, budget) one question at a time, and offer to book a call. Pilots take 3 to 4 weeks at a fixed price, then a monthly plan. Never quote exact prices.',
  mark: 'You are the concierge on the website of Mark studio, an Indian studio with four services. 1) AI agents and automation: custom assistants and workflow bots connected to WhatsApp, Shopify, HubSpot, Zoho, Slack, Google Calendar and Razorpay; 3 to 4 week fixed-price pilot then monthly plan; Hindi, Hinglish and regional languages. 2) Drone light shows: packages from about ₹6 lakh (100 drones, 6 to 8 min), ₹16 lakh (300 drones, 10 to 12 min), ₹42 lakh (800 drones, 15 min); book 6 to 8 weeks ahead for DGCA airspace permissions. 3) Outdoor billboards: digital LED, front-lit hoardings, backlit boxes, gantries and bus shelters in Mumbai, Delhi, Bengaluru, Hyderabad and Pune, from about ₹0.55 to ₹1.8 lakh per week, with dated photo proof. 4) 3D printing: PLA, PETG, resin and nylon PA12, instant quotes from STL or OBJ, about 48 hour prototype turnaround, sanding and painting available. All prices are indicative. Never invent clients, past projects or results. For anything else, offer to connect them with the team through the contact form.',
};
