import { STEP } from './config.js';
import { distance } from './world.js';

function flyToward(ship, destination, scan) {
  const x = (destination.x - ship.x) * 0.92 - ship.vx;
  const y = (destination.y - ship.y) * 0.92 - ship.vy;
  const scale = Math.max(28, Math.hypot(x, y));
  return { x: x / scale, y: y / scale, scan };
}

export function stageShot(name, world) {
  const { state, plot, step } = world;
  if (!['play', 'discovery', 'end'].includes(name)) {
    for (let frame = 0; frame < 300; frame++) world.advanceVisuals(STEP);
    return 'title';
  }

  for (const index of [0, 2, 1, 3, 6, 4, 5, 8, 7]) {
    const site = state.sites[index];
    plot(site);
    const angle = Math.atan2(state.ship.y - site.y, state.ship.x - site.x);
    // The atlas route charts these two sites in a flyby, saving the descent and braking.
    const flyby = name === 'end' && (index === 5 || index === 8);
    const approach = flyby ? 56 : 13;
    const destination = {
      x: site.x + (site.r + approach) * Math.cos(angle),
      y: site.y + (site.r + approach) * Math.sin(angle),
    };
    let pulseFrame = 0;
    for (let frame = 0; frame < 1800 && !state.result && !(flyby ? site.scanned : site.collected); frame++) {
      const event = step(STEP, flyToward(state.ship, destination, index !== 6));
      if (name === 'play' && index === 6 && distance(state.ship, site) < site.r + 120) return 'play';
      if (event === 'anomaly') pulseFrame = frame;
      if (name === 'discovery' && pulseFrame && frame - pulseFrame >= 26) return 'play';
    }
    if (state.result) return ['atlas', 'charter'].includes(state.result) ? 'victory' : 'loss';
  }
  return 'play';
}
