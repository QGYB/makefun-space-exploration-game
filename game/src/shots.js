
import { CHARTER, STEP } from './config.js';

const ADVANCE = 1;
const ROUTE = [
  [8, 'survey', 0],
  [32, 'buy', 7, 2, 14],
  [55, 'sell', 3, 2, 14],
  [75, 'buy', 3, 1, 15],
  [97, 'sell', 4, 1, 15],
  [99, 'buy', 4, 4, 19],
  [116, 'buy', 5, 1, 14],
  [147, 'sell', 4, 1, 14],
  [161, 'survey', 2],
  [179, 'buy', 5, 1, 21],
  [206, 'sell', 4, 1, 21],
  [207, 'buy', 4, 4, 22],
  [224, 'buy', 7, 2, 22],
  [258, 'sell', 3, 2, 22],
];

export function stageShot(name, world) {
  const { state } = world;
  if (name === 'start') {
    world.select(state.markets[1]);
    return { screen: 'title', visualTime: 5 };
  }
  const limit = name === 'play' ? 150 : CHARTER.seconds;
  let cursor = 0;
  const begun = new Set();
  for (let tick = 0; tick < Math.round(limit / STEP) && !state.outcome; tick++) {
    const task = ROUTE[cursor];
    if (task && state.elapsed + ADVANCE * STEP >= task[0]) {
      const [, action, id, good, quantity] = task;
      if (action === 'survey') {
        const site = state.sites[id];
        if (site.found) cursor++;
        else if (!begun.has(cursor)) {
          world.navigate(site);
          begun.add(cursor);
        }
      } else if (state.docked === id) {
        world.trade(action, good, quantity);
        cursor++;
      } else if (!begun.has(cursor)) {
        world.navigate(state.markets[id]);
        begun.add(cursor);
      }
    }
    const event = world.step(STEP);
    if (name === 'discovery' && event === 'discovery') break;
  }
  return { screen: state.outcome || 'play', visualTime: state.elapsed };
}
