import { DRIVE, MAP, MISSION, PRICE, SURVEY } from './config.js';
import { seededRandom } from './random.js';

// Survey cells leave a clear flight corridor between neighboring bodies.
const CATALOG = [
  { name: 'Tern Relay', x: 182, y: 388, r: 15, color: '#9cebd7', kind: 'relay', ore: 2, data: 8, fuel: 30 },
  { name: 'Iona Veil', x: 375, y: 398, r: 45, color: '#80c7ff', kind: 'ice world', ore: 11, data: 9 },
  { name: 'Ochre Wake', x: 210, y: 557, r: 30, color: '#f4a775', kind: 'silicate moon', ore: 17, data: 5 },
  { name: 'Hush Spindle', x: 520, y: 539, r: 18, color: '#e4bb8a', kind: 'derelict', ore: 5, data: 16, fuel: 37 },
  { name: 'Serein Crown', x: 678, y: 152, r: 58, color: '#e9ad79', kind: 'ringed giant', ore: 23, data: 16 },
  { name: 'Morrow Glass', x: 480, y: 225, r: 35, color: '#6fc4b3', kind: 'ocean world', ore: 12, data: 17 },
  { name: 'Vesper Fold', x: 702, y: 369, r: 32, color: '#d1a0ff', kind: 'anomaly', ore: 2, data: 30, boost: true },
  { name: 'Kite Cinder', x: 815, y: 515, r: 33, color: '#ff846b', kind: 'volcanic moon', ore: 29, data: 9, hazard: 2.5 },
  { name: 'Nacre Reach', x: 825, y: 276, r: 27, color: '#f0bfd7', kind: 'crystal moon', ore: 21, data: 24, hazard: 1.5 },
];

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clock = (seconds) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};

export function generateSites(seed) {
  const random = seededRandom(seed);
  return CATALOG.map((cell, id) => ({
    ...cell, id, x: cell.x + (random() - 0.5) * 36, y: cell.y + (random() - 0.5) * 32,
    ore: cell.ore + Math.floor(random() * 4), data: cell.data + Math.floor(random() * 3),
    texture: Math.floor(random() * 10000), scanned: false, collected: false,
  }));
}

export function createWorld(seed) {
  const state = {
    seed, sites: generateSites(seed), time: 0, visualTime: 0, fuel: MISSION.fuel, ore: 0,
    data: 0, credits: 0, boost: false, hazard: null, result: '', target: null, waypoint: null,
    scan: 0, dock: 0, pulse: null, banner: null, log: [], particles: [],
    ship: { x: 301, y: 495, vx: 0, vy: 0, angle: -0.82, power: 0 },
  };
  const exhaustRandom = seededRandom(seed ^ 0xa258e345);
  let workingSite = null;
  let exhaust = 0;

  function record(title, detail, kind, banner = true) {
    const event = { title, detail, kind, time: clock(state.time), at: state.visualTime };
    state.log.push(event);
    if (banner) state.banner = event;
    return kind;
  }

  record('Kestrel online', 'Survey charter received.', 'flight', false);

  function plot(point) {
    const site = state.sites.find((body) => distance(body, point) <= body.r + 25);
    state.target = site?.id ?? null;
    state.waypoint = site ? null : point;
    return site;
  }

  function reveal(site) {
    site.scanned = true;
    state.data += 2;
    state.credits += 2 * PRICE.data;
    state.pulse = { x: site.x, y: site.y, at: state.visualTime, color: site.color, r: site.r };
    return record(
      site.boost ? `Anomaly · ${site.name}` : `Found ${site.name}`,
      site.boost ? 'Slipstream lattice. Dock to tune your drive.' :
        `${site.ore} ore · ${site.data} data${site.fuel ? ` · +${site.fuel} fuel cache` : site.hazard ? ' · ion hazard' : ''}`,
      site.boost ? 'anomaly' : 'scan',
    );
  }

  function collect(site) {
    site.collected = true;
    state.ore += site.ore;
    state.data += site.data;
    state.credits += site.ore * PRICE.ore + site.data * PRICE.data;
    const fuelGain = Math.min(MISSION.fuel - state.fuel, site.fuel ?? 0);
    state.fuel += fuelGain;
    if (site.boost) state.boost = true;
    return record(`Docked · ${site.name}`,
      `+${site.ore} ore · +${site.data} data${site.boost ? ' · burn reduced 35%' : fuelGain ? ` · +${Math.round(fuelGain)} fuel` : ''}`, 'dock');
  }

  function advanceVisuals(dt) {
    state.visualTime += dt;
    for (const spark of state.particles) {
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
    state.particles = state.particles.filter((spark) => spark.life > 0);
  }

  function fly(dt, { x = 0, y = 0, brake = false }) {
    const { ship } = state;
    const length = Math.hypot(x, y);
    const power = Math.min(1, length);
    ship.power = state.fuel > 0 ? power : 0;
    if (ship.power > 0) {
      ship.angle = Math.atan2(y, x);
      ship.vx += x / length * ship.power * DRIVE.thrust * dt;
      ship.vy += y / length * ship.power * DRIVE.thrust * dt;
      state.fuel -= ship.power * DRIVE.burn * dt * (state.boost ? 0.65 : 1);
      exhaust += dt * 110 * ship.power;
      while (exhaust >= 1) {
        exhaust--;
        const spread = ship.angle + (exhaustRandom() - 0.5) * 0.45;
        state.particles.push({
          x: ship.x - 15 * Math.cos(ship.angle), y: ship.y - 15 * Math.sin(ship.angle),
          vx: ship.vx * 0.12 - Math.cos(spread) * (40 + 45 * exhaustRandom()),
          vy: ship.vy * 0.12 - Math.sin(spread) * (40 + 45 * exhaustRandom()),
          life: 0.28 + exhaustRandom() * 0.78, size: 0.7 + exhaustRandom() * 2.6,
        });
      }
    }
    const speed = Math.hypot(ship.vx, ship.vy);
    const damping = Math.min(1, DRIVE.maxSpeed / (speed || 1)) * Math.exp(-(brake ? DRIVE.brake : DRIVE.drift) * dt);
    ship.vx *= damping;
    ship.vy *= damping;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    for (const [axis, velocity, max] of [['x', 'vx', MAP.width], ['y', 'vy', MAP.height]]) {
      if (ship[axis] < 16 || ship[axis] > max - 16) {
        ship[axis] = Math.max(16, Math.min(max - 16, ship[axis]));
        ship[velocity] *= -0.45;
      }
    }
  }

  function step(dt, controls = {}) {
    if (state.result) return;
    advanceVisuals(dt);
    state.time += dt;
    fly(dt, controls);
    const { ship, sites } = state;
    state.hazard = sites.find((site) => site.hazard && distance(ship, site) < site.r + 51) ?? null;
    state.fuel = Math.max(0, state.fuel - (state.hazard?.hazard ?? 0) * dt);

    const near = sites.filter((site) => !site.collected && distance(ship, site) < site.r + SURVEY.range);
    const site = near.find((body) => body.id === state.target) ??
      near.sort((a, b) => distance(ship, a) - distance(ship, b))[0];
    if (site !== workingSite) {
      state.scan = 0;
      state.dock = 0;
      workingSite = site;
    }
    let event;
    if (site && !site.scanned) {
      state.scan += dt * (controls.scan ? 2.5 : 1);
      if (state.scan >= SURVEY.scanTime) event = reveal(site);
    } else if (site && distance(ship, site) < site.r + SURVEY.dock && Math.hypot(ship.vx, ship.vy) < SURVEY.dockSpeed) {
      state.dock += dt;
      if (state.dock >= SURVEY.dockTime) event = collect(site);
    } else {
      state.dock = 0;
    }

    if (sites.every((body) => body.scanned)) state.result = 'atlas';
    else if (state.credits >= MISSION.credits && state.data >= MISSION.data) state.result = 'charter';
    else if (state.time >= MISSION.seconds) state.result = 'timeout';
    else if (state.fuel <= 0 && !sites.some((body) => body.fuel && !body.collected && distance(ship, body) < body.r + SURVEY.dock)) state.result = 'adrift';
    return state.result || event;
  }

  return { state, step, plot, advanceVisuals };
}
