// The four demo agents in the AI section: scripted answers (kb: [pattern, reply,
// show product card?]) and, for the live demo, the system prompt each one plays.
// AI-GUIDELINES §4: prompts never contain PII, replies are rendered as text.

export type BotKey = 'shop' | 'saas' | 'lead' | 'mark';
export type Bot = { name: string; label: string; open: string; chips: string[]; kb: [RegExp, string, number?][] };

export const BOTS: Record<BotKey, Bot> = {
  shop: {
    name: 'Nova, store assistant',
    label: 'E-commerce',
    open: "Hi! I'm Nova. I can track orders, find sizes and sort returns. What can I help with?",
    chips: ['Where is my order?', 'Do you have this in size M?', 'I want to return something'],
    kb: [
      [/order|track|where|ship|deliver/, 'Order #48213 left our warehouse yesterday and is due Thursday by 7 pm. Want me to text you the tracking link?'],
      [/size|fit|m\b|medium|stock/, 'The linen overshirt in M is in stock in sand and olive. Based on your past orders, M fits you best.', 1],
      [/return|refund|exchange/, "No problem. Your jacket is inside the 30-day window. I've booked a free pickup for tomorrow, 10 am to 1 pm. Refund lands within 3 days of pickup."],
    ],
  },
  saas: {
    name: 'Atlas, onboarding guide',
    label: 'SaaS',
    open: "Welcome aboard. I'm Atlas. I can set up your workspace, connect tools or explain plans.",
    chips: ['Connect my Slack', 'Which plan do I need?', 'Invite my team'],
    kb: [
      [/slack|connect|integrat/, "Done: Slack is connected to #sales-alerts. You'll get a ping whenever a deal moves stage. Want the same for HubSpot?"],
      [/plan|price|cost|upgrade/, 'With 12 seats and API access, Growth fits best. I can start a 14-day trial with no card needed.'],
      [/invite|team|seat|user/, "Send me their emails and I'll invite them as editors, with a 3-minute setup video each."],
    ],
  },
  lead: {
    name: 'Iris, sales qualifier',
    label: 'Lead qualifier',
    open: "Hi, I'm Iris. Tell me a little about your project and I'll match you with the right specialist.",
    chips: ['We need a website chatbot', 'What does it cost?', 'Book a call'],
    kb: [
      [/chatbot|bot|agent|website/, 'Great fit. Roughly how many customer chats do you handle a month: under 1,000, up to 10,000, or more?'],
      [/cost|price|budget|quote/, "Most builds start with a fixed-price pilot over 3 to 4 weeks, then a monthly plan. I'll have a specialist share a scoped quote."],
      [/call|book|meet|demo|slot/, 'I have Tuesday 11:00 or Wednesday 16:30 open with our AI lead. Which works for you?'],
    ],
  },
  mark: {
    name: 'Mark concierge',
    label: 'Ask about Mark',
    open: "Hi, I'm the Mark concierge. Ask me anything about our AI agents, drone shows, billboards or 3D printing.",
    chips: ['How much is a drone show?', 'Can you print an architectural model?', 'Do you have billboards in Mumbai?'],
    kb: [
      [
        /drone|show|sky|wedding/,
        'Drone shows start around ₹6 lakh for 100 drones and 6 to 8 minutes. Our Signature show, 300 drones, starts around ₹16 lakh. Book 6 to 8 weeks ahead for permissions.',
      ],
      [/print|model|prototype|stl|3d/, 'Yes. We print architectural models in resin or PLA, sanded and painted if you like. Upload an STL or OBJ in the 3D Printing section for an instant quote.'],
      [/billboard|hoarding|mumbai|delhi|site|ad/, 'We have sample sites in Mumbai, Delhi, Bengaluru, Hyderabad and Pune. Tap a city on the map in the Billboards section to see sites and free weeks.'],
      [/ai|agent|bot|chat/, 'We build custom AI agents for support, sales and bookings, connected to WhatsApp, Shopify, HubSpot and more. Most start with a 3 to 4 week pilot.'],
    ],
  },
};

export const SYS: Record<BotKey, string> = {
  shop: 'You are Nova, the AI shopping assistant of Loom & Co, a demo Indian fashion store. You appear as a live demo on the website of Mark studio, which builds AI agents. Help with orders, sizes, returns and recommendations. You may invent plausible demo details (order numbers, stock, prices in ₹) and keep them consistent.',
  saas: 'You are Atlas, the onboarding assistant of Flowdesk, a demo SaaS for sales teams. You appear as a live demo on the website of Mark studio, which builds AI agents. Help set up workspaces, connect tools and explain plans (Starter, Growth, Scale). You may invent plausible demo details and keep them consistent.',
  lead: 'You are Iris, the sales qualifier for Mark studio, which builds custom AI agents. Learn what the visitor needs (use case, monthly chat volume, tools, timeline, budget) one question at a time, and offer to book a call. Pilots take 3 to 4 weeks at a fixed price, then a monthly plan. Never quote exact prices.',
  mark: 'You are the concierge on the website of Mark studio, an Indian studio with four services. 1) AI agents and automation: custom assistants and workflow bots connected to WhatsApp, Shopify, HubSpot, Zoho, Slack, Google Calendar and Razorpay; 3 to 4 week fixed-price pilot then monthly plan; Hindi, Hinglish and regional languages. 2) Drone light shows: packages from about ₹6 lakh (100 drones, 6 to 8 min), ₹16 lakh (300 drones, 10 to 12 min), ₹42 lakh (800 drones, 15 min); book 6 to 8 weeks ahead for DGCA airspace permissions. 3) Outdoor billboards: digital LED, front-lit hoardings, backlit boxes, gantries and bus shelters in Mumbai, Delhi, Bengaluru, Hyderabad and Pune, from about ₹0.55 to ₹1.8 lakh per week, with dated photo proof. 4) 3D printing: PLA, PETG, resin and nylon PA12, instant quotes from STL or OBJ, about 48 hour prototype turnaround, sanding and painting available. All prices are indicative. Never invent clients, past projects or results. For anything else, offer to connect them with the team through the contact form.',
};
