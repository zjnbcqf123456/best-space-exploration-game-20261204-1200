// Every tuning number, colour and planet in one place. The star system is one fixed
// 1280x720 view: a sun at the centre, six planets on elliptical orbits, an asteroid
// belt, and the Orbital Gate station where the expedition starts and delivers ore.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** The ship: thrust, drag, fuel burn, hull and cargo. */
export const SHIP = {
  radius: 11,
  accel: 300,
  drag: 0.35,
  maxSpeed: 340,
  fuelMax: 100,
  thrustBurn: 5.5,
  hullMax: 100,
  oreCap: 40,
  scanRange: 78,
  scanTime: 2.5,
  mineRate: 7,
  dockRange: 64,
  refuelRate: 30,
  invulnerable: 1.2,
};

/** Credits paid per unit of ore delivered at the station. */
export const ORE_PRICE = 5;
/** Ore that must be delivered, with all six planets surveyed, to complete the mission. */
export const ORE_GOAL = 60;

/** The six worlds of the Helios system, in orbit order. */
export const PLANETS = [
  { name: 'VULCAN-9', kind: 'Volcanic forge-world', rx: 150, ry: 96, radius: 22, speed: 0.055, angle: 0.6, base: '#c65a3a', dark: '#5e2418', ore: 40, data: 50, blurb: 'Rivers of molten metal. Rich ore veins.' },
  { name: 'THALEA', kind: 'Ocean world', rx: 225, ry: 142, radius: 28, speed: 0.042, angle: 2.4, base: '#3a8fd0', dark: '#123a5e', ore: 25, data: 80, blurb: 'One world-spanning sea. Life signs detected.' },
  { name: 'KESTREL-3', kind: 'Desert world', rx: 305, ry: 188, radius: 24, speed: 0.033, angle: 4.4, base: '#d99a4a', dark: '#6e451a', ore: 35, data: 60, blurb: 'Buried ruins under the dunes.' },
  { name: 'NIMBUS', kind: 'Ringed gas giant', rx: 395, ry: 238, radius: 38, speed: 0.024, angle: 1.2, base: '#d8b98a', dark: '#7a5c33', ring: true, ore: 20, data: 90, blurb: 'Storms wider than worlds. Harvestable gases.' },
  { name: 'FROSTBITE', kind: 'Ice world', rx: 475, ry: 272, radius: 26, speed: 0.019, angle: 5.5, base: '#a8d4e6', dark: '#3d6a80', ore: 30, data: 70, blurb: 'Frozen methane glaciers. A crashed probe.' },
  { name: 'XARATH', kind: 'Anomaly world', rx: 555, ry: 302, radius: 30, speed: 0.014, angle: 3.3, base: '#9a6ad0', dark: '#3d2160', ore: 50, data: 120, blurb: 'It should not exist. Something hums below.' },
];

export const STATION = { x: 150, y: 610, radius: 26 };

/** The asteroid belt: drifting rocks between the third and fourth orbits. */
export const ASTEROIDS = { count: 14, beltRx: 350, beltRy: 212, radiusMin: 7, radiusMax: 14, hitDamage: 12 };

export const PALETTE = {
  backdropTop: '#05070f',
  backdropBottom: '#0d1526',
  nebulaA: 'rgba(90, 60, 160, 0.20)',
  nebulaB: 'rgba(30, 110, 140, 0.16)',
  sunCore: '#ffd98a',
  sunGlow: 'rgba(255, 170, 60, 0.55)',
  orbit: 'rgba(140, 170, 220, 0.13)',
  ship: '#e8f4ff',
  flame: '#ffb347',
  panel: 'rgba(10, 18, 34, 0.78)',
  panelEdge: 'rgba(120, 170, 230, 0.35)',
  text: '#eef3fa',
  muted: '#93a5bd',
  good: '#5ee6a8',
  warn: '#ffb347',
  bad: '#ff6b5e',
  accent: '#6ec1ff',
  gold: '#f2c94c',
};

export const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
export const TITLE_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-expedition.best';
