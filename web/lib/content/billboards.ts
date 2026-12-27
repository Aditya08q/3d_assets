// Billboards content: rotating demo creatives, bookable sample sites, formats,
// and the colour pairs for "preview your ad".

/** [background, text colour, headline, subline] */
export const ADS: readonly (readonly [string, string, string, string])[] = [
  ['#ff4d2e', '#140804', 'Season sale. Up to 50% off.', 'This weekend only at all city stores'],
  ['#f2ede3', '#0b0b0d', 'Homes that face the lake.', '2 and 3 BHK from ₹68 lakh · Site visits daily'],
  ['#1d3b2f', '#f2ede3', 'The new electric SUV.', 'Test drives open now'],
  ['#0b0b0d', '#ff4d2e', 'Grand opening. Saturday.', 'Live music · First 500 guests get a gift'],
];

/** [name, format, daily views, ₹ lakh per week, city] */
export type Site = readonly [string, string, number, number, string];
export const SITES: readonly Site[] = [
  ['Western Express Highway gantry', 'Digital · 60×20 ft', 420000, 1.8, 'Mumbai'],
  ['Bandra Kurla Complex', 'Hoarding · 40×20 ft', 310000, 1.2, 'Mumbai'],
  ['Airport expressway', 'Digital · 50×20 ft', 380000, 1.6, 'Delhi'],
  ['Connaught Place', 'Backlit · 20×10 ft', 240000, 0.7, 'Delhi'],
  ['Outer Ring Road tech corridor', 'Digital · 30×15 ft', 260000, 0.9, 'Bengaluru'],
  ['MG Road metro', 'Backlit · 20×10 ft', 190000, 0.6, 'Bengaluru'],
  ['HITEC City junction', 'Hoarding · 40×20 ft', 210000, 0.8, 'Hyderabad'],
  ['Hinjewadi IT park gate', 'Digital · 30×15 ft', 150000, 0.55, 'Pune'],
];

/** Cities with live sites, in first-seen order. */
export const CITIES: string[] = [...new Set(SITES.map((s) => s[4]))];
/** Cities whose map label sits to the left of the pin. */
export const LEFT: Record<string, 1> = { Mumbai: 1, Bengaluru: 1, Jaipur: 1, Ahmedabad: 1 };

export const FORMATS: readonly (readonly [string, string])[] = [
  ['Digital LED', 'Rotating creatives, day-parted'],
  ['Front-lit hoarding', 'Large-format vinyl, lit all night'],
  ['Backlit box', 'Crisp at night, metro and malls'],
  ['Gantry', 'Spans the expressway'],
  ['Bus shelter', 'Street level, high frequency'],
];

/** Background/text colour pairs for the "preview your ad" swatches. */
export const AD_COLOURS: readonly (readonly [string, string])[] = [
  ['#ff4d2e', '#140804'],
  ['#f2ede3', '#0b0b0d'],
  ['#0b0b0d', '#ff4d2e'],
  ['#1d3b2f', '#f2ede3'],
  ['#123a6b', '#f2ede3'],
  ['#ffd23f', '#140804'],
];
