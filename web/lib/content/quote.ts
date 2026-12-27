// Quote builder: three questions per service. The first answer sets a price range
// [label, low ₹, high ₹]; later answers multiply it [label, factor].

export type QOption = readonly [string, number, number?];
export type QService = { n: string; max: number; t: string; mon?: [number, number]; x?: string; q: [string, QOption[]][] };
export type QKey = 'ai' | 'drones' | 'billboards' | 'print';

export const QB: Record<QKey, QService> = {
  ai: {
    n: 'AI Agents',
    max: 1200000,
    t: 'Live in 2 to 6 weeks',
    mon: [15000, 40000],
    q: [
      [
        'What should the agent do?',
        [
          ['Website chat assistant', 60000, 150000],
          ['WhatsApp sales agent', 90000, 250000],
          ['Voice call agent', 200000, 500000],
          ['Workflow automation', 120000, 400000],
        ],
      ],
      [
        'How many tools should it connect to?',
        [
          ['None, it works on its own', 1],
          ['1 or 2, like a CRM', 1.25],
          ['3 or more', 1.6],
        ],
      ],
      [
        'Which languages?',
        [
          ['English only', 1],
          ['English and Hindi', 1.15],
          ['3 or more Indian languages', 1.35],
        ],
      ],
    ],
  },
  drones: {
    n: 'Drone Shows',
    max: 7000000,
    t: 'Book 3 to 6 weeks ahead',
    q: [
      [
        'How many drones?',
        [
          ['100 drones', 550000, 700000],
          ['200 drones', 1100000, 1400000],
          ['300 drones', 1500000, 1900000],
          ['500 drones', 2400000, 3100000],
          ['800 drones', 4000000, 5200000],
        ],
      ],
      [
        'How long a show?',
        [
          ['6 to 8 minutes', 1],
          ['10 to 12 minutes', 1.2],
          ['15 minutes or more', 1.4],
        ],
      ],
      [
        'Any extras?',
        [
          ['Keep it simple', 1],
          ['Custom 3D animation', 1.15],
          ['Pyro drones and live broadcast', 1.35],
        ],
      ],
    ],
  },
  billboards: {
    n: 'Billboards',
    max: 12000000,
    t: 'Live within 7 days of approval',
    q: [
      [
        'Which city?',
        [
          ['Mumbai', 120000, 180000],
          ['Delhi', 70000, 160000],
          ['Bengaluru', 60000, 90000],
          ['Hyderabad or Pune', 55000, 80000],
        ],
      ],
      [
        'Which format?',
        [
          ['Hoarding', 1],
          ['Backlit', 1.1],
          ['Digital screen', 1.35],
        ],
      ],
      [
        'For how long?',
        [
          ['1 week', 1],
          ['2 weeks', 2],
          ['4 weeks', 3.6],
          ['8 weeks', 6.8],
        ],
      ],
    ],
    x: 'Per site. Printing and mounting from ₹25,000 for static sites.',
  },
  print: {
    n: '3D Printing',
    max: 900000,
    t: 'Ready in 2 to 10 working days',
    q: [
      [
        'What are we printing?',
        [
          ['A prototype part', 1500, 6000],
          ['An architectural model', 25000, 150000],
          ['A prop or display piece', 8000, 60000],
          ['A batch production run', 20000, 200000],
        ],
      ],
      [
        'How big is it?',
        [
          ['Palm sized', 1],
          ['Shoebox sized', 2.4],
          ['Bigger than a shoebox', 5],
        ],
      ],
      [
        'What finish?',
        [
          ['As printed', 1],
          ['Sanded and primed', 1.3],
          ['Painted and detailed', 1.7],
        ],
      ],
    ],
    x: 'Upload a file on the 3D printing page for an exact price.',
  },
};

export const QKEYS = Object.keys(QB) as QKey[];
