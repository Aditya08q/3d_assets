// The four services: ids (also section ids / routes), names, list copy, story
// steps and full-screen menu entries.

export const SERVICE_IDS = ['ai', 'drones', 'billboards', 'print'] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export const SERVICE_NAMES: Record<ServiceId | 'home', string> = {
  home: 'Mark studio',
  ai: 'AI Agents',
  drones: 'Drone Shows',
  billboards: 'Billboards',
  print: '3D Printing',
};

/** Services shown behind a "Coming soon" lock. Remove an id to open that service. */
export const COMING_SOON: readonly ServiceId[] = ['drones', 'billboards'];
export const isComingSoon = (id: string): boolean => (COMING_SOON as readonly string[]).includes(id);

export type Panel = { id: ServiceId; n: string; d: string };
export const PANELS: Panel[] = [
  { id: 'ai', n: 'AI Agents & Automation', d: 'Custom assistants, workflow bots and web agents that sell, support and book around the clock.' },
  { id: 'drones', n: 'Drone Light Shows', d: 'Synchronised LED formations for brand launches, festivals and luxury weddings.' },
  { id: 'billboards', n: 'Outdoor Billboards', d: "Hoardings and digital screens placed in the city's highest-traffic zones." },
  { id: 'print', n: '3D Printing & Prototyping', d: 'Parts, models, props and prototypes, priced instantly from your file.' },
];

/** Scroll-story steps: [heading, line, service]. */
export const STORY: readonly (readonly [string, string, ServiceId])[] = [
  ['AI Agents', 'Assistants that talk, book and sell for you, day and night.', 'ai'],
  ['Drone Shows', 'Hundreds of lights, one story, written across the night sky.', 'drones'],
  ['Billboards', "Your name above the city's busiest roads, booked by the week.", 'billboards'],
  ['3D Printing', 'From a file on your laptop to a part in your hand in days.', 'print'],
];

/** Full-screen menu: [target id or address, name, caption]. */
export const MENU: readonly (readonly [string, string, string])[] = [
  ['top', 'Home', 'Back to the start'],
  ['ai', 'AI Agents', 'Assistants and automation'],
  ['drones', 'Drone Shows', 'Light shows in the sky'],
  ['billboards', 'Billboards', 'Hoardings and screens'],
  ['print', '3D Printing', 'Parts and prototypes'],
  ['/shop', '3D print shop', 'Order ready-made prints'],
  ['process', 'Process', 'How we work'],
  ['contact', 'Contact', 'Start a project'],
];
