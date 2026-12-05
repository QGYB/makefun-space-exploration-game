
import { ATLAS, CHARTER, FLIGHT, GOODS, MAP, SURVEYS } from './config.js';
import { seededRandom } from './random.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function clock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds - 1e-8));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export function createWorld(seed) {
  const random = seededRandom(seed);
  const markets = ATLAS.map(([name, kind, x, y, color, lean], id) => ({
    id, name, kind, color, x: x + (random() - .5) * 18, y: y + (random() - .5) * 16,
    hidden: id === 8, quotes: lean.map(rate => rate * (.97 + random() * .06)),
    pressure: GOODS.map(() => 0), shocks: GOODS.map(() => 1), moves: GOODS.map(() => 0),
  }));
  const state = {
    seed, markets, sites: SURVEYS.map(site => ({ ...site, found: false })),
    ship: { x: markets[0].x - 25, y: markets[0].y + 19, vx: 0, vy: 0, angle: -.65, thrust: 0 },
    selected: 0, docked: 0, course: null, elapsed: 0, credits: CHARTER.credits, profit: 0,
    fuel: 84, hold: [0, 0, 0, 0, 0], basis: [0, 0, 0, 0, 0],
    log: [], banner: null, scan: null, lastScan: null, outcome: null, trades: 0, discoveries: 0,
    tick: 0, particles: [], exhaust: 0,
  };
  const effects = seededRandom(seed ^ 0x71ba8c);
  const used = () => state.hold.reduce((total, units) => total + units, 0);
  const note = (type, text) => state.log.push({ time: clock(Math.floor(state.elapsed)), type, text });
  const announce = (type, title, text, seconds = 5) => {
    state.banner = { type, title, text, start: state.elapsed, until: state.elapsed + seconds };
  };
  note('charter', 'Charter signed at Veyra Prime');
  note('signal', 'Kessil Ruins broadcasting emergency telemetry');

  function quote(market, index) {
    const drift = Math.sin(state.tick * .23 + market.id * 2.1 + index * 1.4) * .043;
    const mid = GOODS[index].base * (market.quotes[index] + drift + market.pressure[index]) * market.shocks[index];
    return { buy: Math.ceil(mid * 1.035), sell: Math.max(1, Math.floor(mid * .965)) };
  }

  function settle(outcome) {
    state.outcome = outcome;
    state.course = null;
    note(outcome === 'won' ? 'sell' : 'charter', outcome === 'won' ? 'Charter settled · profit target cleared' : outcome === 'adrift' ? 'Marrow adrift · propellant exhausted' : 'Charter expired · profit target missed');
    return outcome === 'won' ? 'win' : 'loss';
  }

  function trade(side, index, amount = 1) {
    const market = markets[state.docked];
    if (!market || !GOODS[index] || state.outcome || !Number.isSafeInteger(amount) || amount < 1) return;
    const { buy, sell } = quote(market, index);
    const fuel = index === 4;
    const name = GOODS[index].name;
    if (side === 'buy') {
      const count = Math.min(amount, fuel ? Math.ceil((CHARTER.fuel - state.fuel) / 3) : CHARTER.cargo - used(), Math.floor(state.credits / buy));
      if (!count) return;
      state.credits -= count * buy;
      if (fuel) {
        state.fuel = Math.min(CHARTER.fuel, state.fuel + count * 3);
        state.profit -= count * buy;
      } else {
        state.hold[index] += count;
        state.basis[index] += count * buy;
      }
      note('buy', 'Bought ' + count + ' ' + name + ' @ ' + buy + ' · ' + market.name);
    } else if (side === 'sell' && !fuel) {
      const count = Math.min(amount, state.hold[index]);
      if (!count) return;
      const cost = state.basis[index] * count / state.hold[index];
      const margin = count * sell - cost;
      state.credits += count * sell;
      state.profit += margin;
      state.basis[index] -= cost;
      state.hold[index] -= count;
      note('sell', 'Sold ' + count + ' ' + name + ' @ ' + sell + ' · ' + market.name);
      announce('sell', 'Deal closed', name + ' settlement · ' + Math.round(margin) + ' cr net');
      if (state.profit + 1e-8 >= CHARTER.target) {
        state.trades++;
        return settle('won');
      }
    } else return;
    // Trades shift the next quote. The full lot pays the quote seen on the board.
    market.pressure[index] = clamp(market.pressure[index] + Math.min(amount, 8) * (side === 'buy' ? .009 : -.009), -.17, .17);
    state.trades++;
    return side;
  }

  function select(target) {
    if (!target || target.hidden || state.outcome) return;
    state.selected = target.id;
  }

  function navigate(target) {
    if (!target || target.hidden || state.outcome || state.scan || target.id === state.docked) return;
    if (Number.isInteger(target.id)) select(target);
    state.course = target;
  }

  function berth(market) {
    state.docked = market.id;
    state.selected = market.id;
    state.course = null;
    Object.assign(state.ship, { x: market.x - 24, y: market.y + 17, vx: 0, vy: 0, thrust: 0 });
    note('charter', 'Moored at ' + market.name);
    return 'dock';
  }

  function interact() {
    if (state.outcome || state.scan) return;
    const ship = state.ship;
    const site = state.sites.find(entry => !entry.found && distance(ship, entry) <= FLIGHT.scanRange);
    if (site && state.docked === null) {
      if (Math.hypot(ship.vx, ship.vy) > 26) {
        announce('signal', 'Brake to scan', 'Slow below 26 to lock the survey beam', 3);
        return;
      }
      state.course = null;
      state.scan = { site, progress: 0 };
      return 'scan';
    }
    if (state.docked !== null) return;
    const port = markets.find(market => !market.hidden && distance(ship, market) <= FLIGHT.berth + 9);
    if (port && Math.hypot(ship.vx, ship.vy) <= 26) return berth(port);
    announce('signal', 'No lock', 'Brake beside a survey signal or fly closer to a berth', 3);
  }

  function finishSurvey() {
    const { site } = state.scan;
    const market = markets[site.market];
    const previous = quote(market, site.good).sell;
    market.shocks[site.good] = site.factor;
    const current = quote(market, site.good).sell;
    const message = market.name + ' · ' + GOODS[site.good].name + ' bid ' + previous + ' → ' + current + ' cr';
    site.found = true;
    state.discoveries++;
    state.scan = null;
    state.lastScan = { site, time: state.elapsed };
    state.selected = market.id;
    note('signal', site.name + ' · ' + site.report);
    note('signal', message);
    if (markets[8].hidden) {
      markets[8].hidden = false;
      note('signal', 'Hidden berth charted · Hollow Exchange');
    }
    announce('signal', site.report, message, 8);
    return 'discovery';
  }

  function flight(dt, input) {
    const ship = state.ship;
    let { x = 0, y = 0, brake = false } = input;
    const manual = x !== 0 || y !== 0 || brake;
    if (manual) state.course = null;
    if (state.scan) { x = 0; y = 0; brake = true; }
    const target = state.course;
    if (target) {
      const range = distance(ship, target);
      if (Number.isInteger(target.id) && range <= FLIGHT.berth && Math.hypot(ship.vx, ship.vy) <= 26) return berth(target);
      if (!Number.isInteger(target.id) && range <= 18 && Math.hypot(ship.vx, ship.vy) <= 20) {
        state.course = null;
        return interact();
      }
      const speed = clamp((range - 10) * 1.55, 0, FLIGHT.speed);
      const scale = speed / Math.max(range, 1);
      x = ((target.x - ship.x) * scale - ship.vx) / 18;
      y = ((target.y - ship.y) * scale - ship.vy) / 18;
    }
    const magnitude = Math.hypot(x, y);
    if (state.docked !== null) {
      if (magnitude < .01) return;
      state.docked = null;
    }
    const thrust = brake || state.fuel <= 0 ? 0 : Math.min(1, magnitude);
    if (thrust > .01) {
      ship.angle = Math.atan2(y, x);
      ship.vx += Math.cos(ship.angle) * thrust * FLIGHT.acceleration * dt;
      ship.vy += Math.sin(ship.angle) * thrust * FLIGHT.acceleration * dt;
    }
    state.fuel = Math.max(0, state.fuel - (thrust * FLIGHT.burn + .28) * dt);
    ship.thrust = thrust;
    const drag = Math.exp(-dt * (brake ? FLIGHT.brake : FLIGHT.drag));
    const limit = Math.min(drag, FLIGHT.speed / Math.max(1, Math.hypot(ship.vx, ship.vy)));
    ship.vx *= limit;
    ship.vy *= limit;
    ship.x = clamp(ship.x + ship.vx * dt, 26, MAP.width - 26);
    ship.y = clamp(ship.y + ship.vy * dt, 26, MAP.height - 26);
    if (thrust > .11 && state.elapsed >= state.exhaust) {
      state.exhaust = state.elapsed + .026;
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 23, y: ship.y - Math.sin(ship.angle) * 23,
        vx: -58 * Math.cos(ship.angle) + (effects() - .5) * 32,
        vy: -58 * Math.sin(ship.angle) + (effects() - .5) * 32, life: .68, radius: 1 + effects() * 2.2,
      });
    }
  }

  function step(dt, input = {}) {
    if (state.outcome) return;
    state.elapsed = Math.min(CHARTER.seconds, state.elapsed + dt);
    if (state.elapsed >= CHARTER.seconds - 1e-8) {
      state.elapsed = CHARTER.seconds;
      return settle('expired');
    }
    if (state.elapsed >= (state.tick + 1) * 4) {
      const old = markets.map(market => GOODS.map((_, index) => quote(market, index).sell));
      state.tick++;
      for (const market of markets) {
        market.pressure = market.pressure.map(value => value * .88);
        market.moves = GOODS.map((_, index) => quote(market, index).sell - old[market.id][index]);
      }
    }
    state.particles = state.particles.filter(particle => particle.life > dt);
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
    }
    let event = flight(dt, input);
    if (state.scan) {
      state.scan.progress += dt;
      if (state.scan.progress >= FLIGHT.scanTime) event = finishSurvey();
    }
    if (state.fuel <= 0 && state.docked === null) return settle('adrift');
    return event;
  }

  return { state, used, quote, select, navigate, interact, step, trade };
}
