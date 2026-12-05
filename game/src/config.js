
export const MAP = { width: 900, height: 540 };
export const CHARTER = { seconds: 300, credits: 1500, target: 2800, cargo: 24, fuel: 100 };
export const FLIGHT = { acceleration: 49, speed: 64, drag: .12, brake: 3.6, burn: 2.4, berth: 22, scanRange: 48, scanTime: 2.2 };
export const STEP = 1 / 60;

export const GOODS = [
  { name: 'Ore', color: '#e6a377', base: 37, symbol: '◆' },
  { name: 'Water-ice', color: '#91dcff', base: 58, symbol: '✦' },
  { name: 'Gene-seed', color: '#bde387', base: 91, symbol: '●' },
  { name: 'Relics', color: '#ddb5fb', base: 126, symbol: '◈' },
  { name: 'Fuel', color: '#ffc565', base: 12, symbol: '▲' },
];

// Relative prices and atlas positions. The seed moves both within local bounds.
export const ATLAS = [
  ['Veyra Prime', 'Station', 240, 266, '#68ede0', [1.20, .94, 1.12, 1.01, .78]],
  ['Kestrel Yards', 'Station', 478, 155, '#76e4e2', [.72, 1.21, 1.09, 1.12, .92]],
  ['Hollow Reach', 'Derelict', 695, 335, '#eaaa78', [1.20, 1.18, .81, .89, 1.19]],
  ['Tarn’s Rest', 'Colony', 160, 145, '#e7bd86', [1.29, .72, 1.32, 1.04, 1.08]],
  ['Ember Drift', 'Colony', 753, 451, '#e6a28a', [.84, 1.41, .95, 1.09, .74]],
  ['Coldwater', 'Station', 429, 456, '#7ebbe9', [1.13, .64, 1.05, 1.00, .97]],
  ['Gilded Maw', 'Station', 753, 148, '#edc382', [1.37, 1.05, 1.18, .95, 1.23]],
  ['Farlight', 'Colony', 122, 420, '#b2dba5', [.90, 1.08, .70, 1.14, .88]],
  ['Hollow Exchange', 'Black market', 604, 82, '#d9a7fc', [1.25, 1.22, .94, .76, 1.28]],
];

export const SURVEYS = [
  { name: 'Kessil Ruins', x: 370, y: 347, report: 'Crop blight', market: 3, good: 2, factor: 1.58 },
  { name: 'Albatross Wreck', x: 334, y: 92, report: 'Salvage oversupply', market: 1, good: 0, factor: .66 },
  { name: 'Veil Anomaly', x: 564, y: 408, report: 'Coolant shortage', market: 4, good: 1, factor: 1.46 },
];
