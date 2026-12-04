import { MISSION, SHOT_SEED, STEP, SURVEY } from './config.js';
import { createWorld, clock, distance } from './world.js';
import { bindInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const element = (id) => document.getElementById(id);
const canvas = element('map');
const cockpit = element('cockpit');
const drawChart = createRenderer(canvas);
const audio = createAudio();
const shot = new URLSearchParams(location.search).get('shot');
const newSeed = () => Math.floor(Math.random() * 4294967296);
const digits = (number, width = 2) => String(number).padStart(width, '0');
let world = createWorld(shot ? SHOT_SEED : newSeed());
let screen = 'title';
let scanAssist = 0;
let lastLog;
let lastCount = -1;

function text(id, value) {
  const node = element(id);
  if (node.textContent !== String(value)) node.textContent = value;
}

function fitCockpit() {
  cockpit.style.setProperty('--scale', Math.min(innerWidth / 1280, innerHeight / 800));
}

function show(next) {
  screen = next;
  cockpit.dataset.screen = next;
  element('overlay').hidden = next === 'play';
  element('pause').disabled = !['play', 'paused'].includes(next);
  element('pause').setAttribute('aria-label', next === 'paused' ? 'Resume expedition' : 'Pause expedition');
  if (next === 'play' || next === 'title') return;
  const { state } = world;
  const panels = {
    paused: ['KESTREL / STANDBY', 'Expedition<br><em>paused</em>', 'Flight and mission clock suspended.', 'Resume flight'],
    victory: ['SURVEY ACCEPTED / VICTORY', 'Survey<br><em>complete</em>',
      `${state.result === 'atlas' ? 'Full atlas delivered' : 'Charter fulfilled'} in ${clock(state.time)}. ${state.credits} credits and ${state.data} TB secured.`, 'New expedition'],
    loss: ['MISSION ENDED', state.result === 'timeout' ? 'Flight time<br><em>expired</em>' : 'Kestrel<br><em>adrift</em>',
      `${state.result === 'timeout' ? 'The survey window closed.' : 'The drive ran out of fuel.'} ${state.sites.filter((site) => site.scanned).length} sites charted.`, 'Try another route'],
  };
  const [kicker, title, detail, button] = panels[next];
  text('screen-kicker', kicker);
  element('screen-title').innerHTML = title;
  text('screen-text', detail);
  element('confirm').firstChild.textContent = button + ' ';
}

function updateLog(state) {
  if (lastLog === state.log && lastCount === state.log.length) return;
  lastLog = state.log;
  lastCount = state.log.length;
  const list = element('log');
  const rows = [...state.log].reverse().map((entry) => {
    const item = document.createElement('li');
    const timestamp = document.createElement('time');
    const title = document.createElement('strong');
    const detail = document.createElement('span');
    item.dataset.kind = entry.kind;
    timestamp.textContent = entry.time;
    title.textContent = entry.title;
    detail.textContent = entry.detail;
    item.append(timestamp, title, detail);
    return item;
  });
  list.replaceChildren(...rows);
  list.scrollTop = 0;
  text('log-count', digits(state.log.length));
}

function updateNavigation(state) {
  const target = state.sites[state.target];
  const speed = Math.round(Math.hypot(state.ship.vx, state.ship.vy));
  const nearby = state.sites.filter((site) => !site.collected && distance(site, state.ship) < site.r + SURVEY.range);
  const localSite = nearby.find((site) => site === target) ??
    nearby.sort((a, b) => distance(a, state.ship) - distance(b, state.ship))[0];
  const activeScan = screen === 'play' && localSite && !localSite.scanned ? localSite : null;
  element('scan').disabled = !activeScan;
  text('nav-title', target?.name ?? (state.waypoint ? 'Manual waypoint' : activeScan?.name ?? 'No course plotted'));
  const gap = target ? Math.max(0, Math.round(distance(target, state.ship) - target.r)) : 0;
  let detail = state.waypoint ? `${Math.round(distance(state.waypoint, state.ship))} au to waypoint` : 'Select a site on the chart.';
  if (target) {
    if (target.collected) detail = 'Cargo secured.';
    else if (!target.scanned) detail = gap < SURVEY.range ? 'In scan range · E to accelerate' : `${gap} au · fly within ${SURVEY.range} au to scan`;
    else if (gap < SURVEY.dock) detail = speed >= SURVEY.dockSpeed ? 'Hold Space to slow for docking' : 'Docking approach acquired';
    else detail = `${gap} au · dock within ${SURVEY.dock} au`;
  }
  if (activeScan && (target === activeScan || (!target && !state.waypoint))) {
    const progress = Math.min(99, Math.floor(100 * state.scan / SURVEY.scanTime));
    detail = `Surveying · ${progress}% · E to accelerate`;
  }
  if (screen === 'victory') detail = 'Expedition record archived.';
  text('nav-detail', detail);
  const statuses = { title: 'STANDBY', paused: 'FLIGHT PAUSED', victory: 'SURVEY TRANSMITTED', loss: 'SIGNAL LOST' };
  text('flight-status', statuses[screen] ?? (state.hazard ? 'ION HAZARD / FUEL LEAK' : `${state.boost ? 'SLIPSTREAM DRIVE' : 'KESTREL'} / ${speed} AU·S⁻¹`));
}

function updateCockpit() {
  const { state } = world;
  const fuel = Math.ceil(state.fuel);
  text('fuel', digits(fuel));
  element('fuel-bar').style.width = `${fuel}%`;
  text('ore', digits(state.ore));
  text('data', digits(state.data));
  text('credits', digits(state.credits, 3));
  text('clock', clock(Math.ceil(MISSION.seconds - state.time)));
  const charted = state.sites.filter((site) => site.scanned).length;
  text('charted', digits(charted));
  [...element('progress').children].forEach((mark, index) => mark.classList.toggle('done', index < charted));
  updateNavigation(state);
  updateLog(state);
  const banner = state.banner;
  element('banner').hidden = screen !== 'play' || !banner || state.visualTime - banner.at > 4.2;
  if (!element('banner').hidden) {
    text('banner-label', { anomaly: '✦  RARE SIGNAL', scan: '⌖  NEW DISCOVERY', dock: '✓  CARGO SECURED' }[banner.kind]);
    text('banner-title', banner.title);
    text('banner-detail', banner.detail);
  }
}

function confirm() {
  audio.unlock();
  if (screen === 'play') return;
  if (screen === 'loss' || screen === 'victory') world = createWorld(newSeed());
  scanAssist = 0;
  element('confirm').blur();
  show('play');
}

function togglePause() {
  if (screen === 'play') show('paused');
  else if (screen === 'paused') confirm();
}

function action(key, point) {
  if (key === 'KeyP' || key === 'Escape') togglePause();
  else if (key === 'Enter' || (key === 'Space' && screen !== 'play')) confirm();
  else if (screen === 'play' && key === 'plot') {
    if (world.plot(point)) scanAssist = 0.8;
  } else if (screen === 'play' && key === 'KeyE') scanAssist = 0.65;
}

function startFlight() {
  const direction = bindInput(canvas, action);
  element('confirm').addEventListener('click', confirm);
  element('pause').addEventListener('click', () => {
    element('pause').blur();
    togglePause();
  });
  element('scan').addEventListener('click', () => {
    element('scan').blur();
    scanAssist = 0.8;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') show('paused');
  });

  let lastFrame = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (screen === 'title') world.advanceVisuals(elapsed);
    if (screen === 'play') {
      accumulator += elapsed;
      while (accumulator >= STEP && screen === 'play') {
        const controls = direction();
        controls.scan ||= scanAssist > 0;
        scanAssist = Math.max(0, scanAssist - STEP);
        const event = world.step(STEP, controls);
        if (event) audio.chime(event);
        if (world.state.result) show(['atlas', 'charter'].includes(event) ? 'victory' : 'loss');
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    drawChart(world.state);
    updateCockpit();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

fitCockpit();
window.addEventListener('resize', fitCockpit);
element('progress').append(...world.state.sites.map(() => document.createElement('b')));
if (shot) {
  show(stageShot(shot, world));
  drawChart(world.state);
  updateCockpit();
  requestAnimationFrame(() => { window.__shotReady = true; });
} else {
  show('title');
  startFlight();
}
