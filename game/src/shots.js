import { ANOMALY, SITES } from './config.js';
import { distance, Survey } from './world.js';

function advance(world, condition) {
  for (let frame = 0; frame < 3600; frame++) {
    if (condition()) return;
    world.step(1 / 60);
  }
  throw new Error('Staged flight did not reach its mark');
}

function approach(world, site) {
  world.plot(site.x, site.y);
  advance(world, () => distance(world.ship, site) < 32 && Math.hypot(world.ship.vx, world.ship.vy) < 30);
  world.interact();
}

function recover(world, site) {
  approach(world, site);
  advance(world, () => !world.scan);
}

export function stageShot(name) {
  const world = new Survey();
  if (name === 'start') return world;
  world.launch();
  if (name === 'play') {
    for (const site of SITES.slice(0, 4)) recover(world, site);
    world.plot(SITES[4].x, SITES[4].y);
    advance(world, () => world.ship.x > 658);
  }
  if (name === 'discovery') {
    for (const site of SITES.slice(0, 6)) recover(world, site);
    advance(world, () => world.pulse.age > .37);
  }
  if (name === 'end') {
    for (const site of SITES) recover(world, site);
    recover(world, ANOMALY);
  }
  return world;
}
