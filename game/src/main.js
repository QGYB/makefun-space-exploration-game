import { FlightAudio } from './audio.js';
import { MAP, SITES } from './config.js';
import { bindFlightInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { clamp, Survey } from './world.js';

const canvas = document.querySelector('canvas');
const params = new URLSearchParams(location.search);
const render = createRenderer(canvas, Number(params.get('seed')) || 17061);
const shot = params.get('shot');
const staged = ['start', 'play', 'discovery', 'end'].includes(shot);
let world = staged ? stageShot(shot) : new Survey();
let paused = false, archiveOffset = 0;
const audio = new FlightAudio();

function restart() {
  world = new Survey();
  world.launch();
  paused = false;
  archiveOffset = 0;
}

function scroll(direction) {
  archiveOffset = clamp(archiveOffset + direction, 0, Math.max(0, world.log.length - 2));
}

function action(code) {
  if (code === 'KeyM') audio.enabled = !audio.enabled;
  audio.wake();
  if (code === 'KeyR' || (code === 'Enter' && world.phase !== 'flight')) restart();
  if (code === 'BracketLeft') scroll(-1);
  if (code === 'BracketRight') scroll(1);
  if (world.phase !== 'flight') return;
  if (code === 'KeyP') paused = !paused;
  if (paused) return;
  if (code === 'KeyE') world.interact();
  if (code === 'KeyC' && world.course) world.cruise = !world.cruise;
}

function point(x, y) {
  audio.wake();
  if (world.phase !== 'flight' && x >= 698 && x <= 904 && y >= 650 && y < 704) {
    restart();
    return;
  }
  if (x >= 950 && x <= 1242 && y >= 208 && y < 400) {
    const index = Math.floor((y - 208) / 21);
    const site = SITES[index];
    if (!site) return;
    if (!paused && world.phase === 'flight') world.plot(site.x, site.y);
    if (world.charted.has(index)) scroll(world.log.length - 1 - world.log.indexOf(index) - archiveOffset);
    return;
  }
  if (!paused && x >= MAP.x && x <= MAP.x + MAP.w && y >= 187 && y < 650) world.plot(x, y);
}

function frame(now) {
  const dt = Math.min(.05, (now - previous) / 1000);
  previous = now;
  if (!paused) world.step(dt, keys);
  for (const event of world.events.splice(0)) {
    audio.play(event);
    if (event === 'find' || event === 'win') archiveOffset = 0;
  }
  audio.thrust(!paused && world.phase === 'flight' && world.ship.firing);
  render(world, now / 1000, archiveOffset, paused);
  requestAnimationFrame(frame);
}

let previous = performance.now();
const keys = staged ? new Set() : bindFlightInput(canvas, action, point, scroll);
render(world, staged ? 16 : 0);
if (!staged) requestAnimationFrame(frame);
