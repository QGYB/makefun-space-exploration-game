import { ANOMALY, HAZARDS, HOME, LIMIT, MAP, REQUIRED, SITES } from './config.js';

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const clock = seconds => {
  const ticks = Math.floor(seconds * 100 + 0.000001);
  return [Math.floor(ticks / 6000), Math.floor(ticks / 100) % 60]
    .map(n => String(n).padStart(2, '0')).join(':') + '.' + String(ticks % 100).padStart(2, '0');
};

export class Survey {
  phase = 'start';
  ship = { ...HOME, vx: 0, vy: 0, angle: -1, firing: false };
  course = null;
  cruise = false;
  time = 0;
  fuel = 76;
  hull = 100;
  credits = 0;
  charted = new Set();
  log = [];
  events = [];
  resolved = false;
  scan = null;
  pulse = null;
  hazard = null;
  notice = 'Flight clearance granted.';
  focus = 0;
  trail = [];
  trailTime = 0;

  launch() { this.phase = 'flight'; this.notice = 'Plot a course to Lamplock for fuel and the first signal.'; }

  plot(x, y) {
    if (this.phase !== 'flight' || this.scan) return;
    this.course = { x: clamp(x, MAP.x + 14, MAP.x + MAP.w - 14), y: clamp(y, MAP.y + 58, MAP.y + MAP.h - 15) };
    const index = SITES.findIndex(site => distance(site, this.course) < 35);
    if (index >= 0) {
      this.focus = index;
      this.course = { x: SITES[index].x, y: SITES[index].y };
    } else if (distance(ANOMALY, this.course) < 44) {
      this.course = { x: ANOMALY.x, y: ANOMALY.y };
    }
    this.cruise = true;
  }

  nearby() {
    const targets = [...SITES, ANOMALY];
    return targets.reduce((nearest, site) => distance(this.ship, site) < (nearest ? distance(this.ship, nearest) : 42) ? site : nearest, null);
  }

  interact() {
    if (this.phase !== 'flight' || this.scan) return;
    const site = this.nearby();
    if (!site) { this.notice = 'Approach a site within docking range.'; return; }
    if (Math.hypot(this.ship.vx, this.ship.vy) > 32) {
      this.notice = 'Brake before engaging the docking collar.';
      return;
    }
    if (site === ANOMALY && (this.log.length < REQUIRED || this.resolved)) {
      this.notice = this.resolved ? 'The Fold is stable. Complete the sector chart.' : `The Fold needs ${REQUIRED - this.log.length} more fragments to tune.`;
      return;
    }
    const index = SITES.indexOf(site);
    if (this.charted.has(index) && !site.safe) {
      this.focus = index;
      this.notice = 'Cache recovered. Fragment available in the archive.';
      return;
    }
    this.course = null;
    this.cruise = false;
    this.ship.vx = this.ship.vy = 0;
    this.scan = { site, index, elapsed: 0, duration: site === ANOMALY ? 2.5 : 1.35 };
    this.notice = site === ANOMALY ? 'Tuning the Fold to receive only…' : `Reading ${site.name}…`;
    this.events.push('scan');
  }

  finishScan() {
    const { site, index } = this.scan;
    this.scan = null;
    this.pulse = { site, age: 0 };
    if (site === ANOMALY) {
      this.resolved = true;
      this.notice = 'The Fold is receiving. Nine voices return to the sector.';
    } else if (!this.charted.has(index)) {
      this.charted.add(index);
      this.log.push(index);
      this.credits += 30 + 5 * index;
      this.fuel = Math.min(100, this.fuel + site.fuel);
      this.focus = index;
      this.notice = `Fragment recovered  ·  +${site.fuel} fuel`;
    } else {
      const transfer = Math.min(32, 100 - this.fuel, this.credits);
      this.fuel += transfer;
      this.credits -= Math.ceil(transfer);
      this.hull = Math.min(100, this.hull + 22);
      this.notice = `Service complete  ·  +${Math.round(transfer)} fuel  ·  hull patched`;
    }
    if (this.charted.size === SITES.length && this.resolved) {
      this.phase = 'won';
      this.events.push('win');
    } else this.events.push('find');
  }

  step(dt, keys = new Set()) {
    if (this.phase !== 'flight') return;
    this.time += dt;
    if (this.pulse) this.pulse.age += dt;
    if (this.time >= LIMIT) { this.fail('The survey window closed.'); return; }
    if (this.scan) {
      this.scan.elapsed += dt;
      if (this.scan.elapsed >= this.scan.duration) this.finishScan();
      return;
    }
    this.fly(dt, keys);
    this.applyHazards(dt);
    if (this.hull <= 0) this.fail('The hull lost pressure.');
    if (this.fuel <= 0 && Math.hypot(this.ship.vx, this.ship.vy) < 2 && !this.nearby()) this.fail('The ship ran dry beyond docking range.');
  }

  fly(dt, keys) {
    const ship = this.ship;
    const brake = keys.has('Space') || keys.has('KeyS') || keys.has('ArrowDown');
    const thrust = keys.has('KeyW') || keys.has('ArrowUp');
    const turn = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    if (brake) this.cruise = false;
    ship.firing = false;
    if (this.cruise && this.course && !thrust && !turn && this.fuel > 0) {
      const dx = this.course.x - ship.x;
      const dy = this.course.y - ship.y;
      const range = Math.hypot(dx, dy);
      if (range > 4) {
        const speed = Math.min(104, range * 2.8);
        const correction = Math.min(1, dt * 6);
        ship.vx += (dx / range * speed - ship.vx) * correction;
        ship.vy += (dy / range * speed - ship.vy) * correction;
        ship.angle = Math.atan2(dy, dx);
        ship.firing = true;
        this.fuel -= 8.4 * dt;
      } else {
        this.cruise = false;
        this.notice = 'Course complete  ·  E to dock or scan';
      }
    }
    if (turn || thrust) this.cruise = false;
    ship.angle += turn * dt * 3;
    if (thrust && !brake && this.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * 154 * dt;
      ship.vy += Math.sin(ship.angle) * 154 * dt;
      this.fuel -= 11.4 * dt;
      ship.firing = true;
    }
    const drag = Math.exp(-(brake ? 8 : ship.firing ? 0.55 : 1.9) * dt);
    const speedLimit = Math.min(1, 145 / Math.max(1, Math.hypot(ship.vx, ship.vy)));
    ship.vx *= drag * speedLimit;
    ship.vy *= drag * speedLimit;
    ship.x = clamp(ship.x + ship.vx * dt, MAP.x + 14, MAP.x + MAP.w - 14);
    ship.y = clamp(ship.y + ship.vy * dt, MAP.y + 55, MAP.y + MAP.h - 15);
    this.trailTime += dt;
    if (this.trailTime >= 0.068 && Math.hypot(ship.vx, ship.vy) > 10) {
      this.trail.push({ x: ship.x, y: ship.y, time: this.time });
      this.trailTime = 0;
    }
    this.trail = this.trail.filter(point => this.time - point.time < 1.75);
  }

  applyHazards(dt) {
    const zone = HAZARDS.find(hazard => distance(this.ship, hazard) < hazard.r);
    if (zone) {
      if (zone !== this.hazard) this.events.push('alarm');
      this.fuel -= zone.drain * dt;
      this.hull = Math.max(0, this.hull - zone.damage * dt);
      if (zone.type === 'GRAVITY') {
        this.ship.vx += (zone.x - this.ship.x) * dt * 0.65;
        this.ship.vy += (zone.y - this.ship.y) * dt * 0.65;
      }
    }
    this.hazard = zone;
    this.fuel = Math.max(0, this.fuel);
  }

  fail(message) {
    this.phase = 'lost';
    this.notice = message;
    this.events.push('alarm');
  }
}
