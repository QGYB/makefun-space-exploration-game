
import { CHARTER, FLIGHT, GOODS, STEP } from './config.js';
import { clock, createWorld, distance } from './world.js';
import { bindPilot } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const numericSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(numericSeed) ? numericSeed : shot ? 7 : Math.floor(Math.random() * 2 ** 32);
const canvas = byId('game');
const renderer = createRenderer(canvas);
const audio = createAudio();
const fmt = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const cash = value => fmt.format(value);
let world = createWorld(seed);
let screen = 'title';
let selectedGood = 2;
let shownLog = -1;
let bannerShown;
let visualTime = 0;
let elapsedFrame = 0;

const rows = GOODS.map((good, index) => {
  const row = byId('quotes').insertRow();
  const name = row.insertCell();
  name.className = 'good-name';
  name.innerHTML = '<span class="good-symbol" aria-hidden="true">' + good.symbol + '</span>' + good.name;
  name.firstChild.style.color = good.color;
  const quoteCells = ['ask', 'bid', 'change', 'hold'].map(className => {
    const cell = row.insertCell();
    cell.className = className;
    return cell;
  });
  const actions = row.insertCell();
  const button = side => {
    const control = document.createElement('button');
    control.className = 'trade';
    control.textContent = side === 'buy' ? 'Buy' : 'Sell';
    control.setAttribute('aria-label', side + ' ' + good.name + ' (Shift for five)');
    control.addEventListener('click', event => trade(side, index, event.shiftKey ? 5 : 1));
    actions.append(control);
    return control;
  };
  const buy = button('buy');
  const sell = index === 4 ? null : button('sell');
  row.addEventListener('click', () => { selectedGood = index; refresh(); });
  return { row, quoteCells, buy, sell, before: null };
});

const ports = world.state.markets.map(market => {
  const button = document.createElement('button');
  button.className = 'port';
  const price = document.createElement('span');
  button.append(market.name, price);
  button.addEventListener('click', () => choose(world.state.markets[market.id]));
  byId('ports').append(button);
  return { button, price };
});

function signed(value) {
  return (value > 0 ? '+' : '') + cash(value);
}

function resources(state) {
  byId('credits').innerHTML = cash(state.credits) + ' <small>cr</small>';
  byId('fuel').innerHTML = Math.ceil(state.fuel) + ' <small>/ ' + CHARTER.fuel + '</small>';
  byId('fuel').classList.toggle('warning', state.fuel <= 18);
  byId('fuel-meter').style.width = state.fuel + '%';
  byId('cargo').innerHTML = world.used() + ' <small>/ ' + CHARTER.cargo + '</small>';
  byId('profit').innerHTML = signed(state.profit) + ' <small>/ ' + cash(CHARTER.target) + ' cr</small>';
  byId('profit-meter').style.width = Math.max(0, Math.min(100, state.profit / CHARTER.target * 100)) + '%';
  byId('clock').textContent = clock(CHARTER.seconds - state.elapsed);
  byId('clock').classList.toggle('warning', CHARTER.seconds - state.elapsed <= 30);
}

function marketBoard(state) {
  const market = state.markets[state.selected];
  const docked = state.docked === market.id;
  byId('market-name').textContent = market.name;
  const scanStatus = state.scan && 'Scanning ' + state.scan.site.name;
  byId('port-status').textContent = scanStatus || market.kind + ' · ' + (docked ? 'Moored' : 'Remote quotes');
  const go = byId('navigation');
  go.disabled = screen !== 'play' || docked || !!state.scan;
  if (docked) go.textContent = 'Berth secured · trading open';
  else if (state.course === market) go.textContent = 'Cruising · click to cancel';
  else go.textContent = 'Cruise to market [R] · ' + Math.round(distance(state.ship, market)) + ' nmi';
  const open = screen === 'play' && docked;
  rows.forEach(({ row, quoteCells, buy, sell }, index) => {
    const quote = world.quote(market, index);
    const [ask, bid, move, held] = quoteCells;
    const previous = rows[index].before;
    const sameMarket = previous?.market === market.id;
    const delta = sameMarket && previous.tick === state.tick ?
      quote.sell === previous.bid ? previous.delta : quote.sell - previous.bid : market.moves[index];
    if (previous?.market === market.id && previous.bid !== quote.sell) {
      move.classList.remove('pulse');
      requestAnimationFrame(() => move.classList.add('pulse'));
    }
    rows[index].before = { market: market.id, bid: quote.sell, tick: state.tick, delta };
    ask.textContent = quote.buy;
    bid.textContent = index === 4 ? '—' : quote.sell;
    move.textContent = index !== 4 && delta ? signed(delta) : '·';
    move.className = 'change ' + (index !== 4 ? delta > 0 ? 'up' : delta < 0 ? 'down' : '' : '') + (move.classList.contains('pulse') ? ' pulse' : '');
    held.textContent = index === 4 ? '—' : state.hold[index];
    buy.disabled = !open || state.credits < quote.buy || (index === 4 ? state.fuel >= CHARTER.fuel : world.used() >= CHARTER.cargo);
    if (sell) sell.disabled = !open || !state.hold[index];
    row.classList.toggle('selected', index === selectedGood);
  });

  let best;
  state.markets.forEach((port, id) => {
    const entry = ports[id];
    entry.button.hidden = port.hidden;
    if (port.hidden) return;
    entry.button.setAttribute('aria-pressed', String(port.id === market.id));
    entry.price.textContent = selectedGood === 4 ? world.quote(port, 4).buy : world.quote(port, selectedGood).sell;
    if (port === market) return;
    GOODS.slice(0, 4).forEach((good, index) => {
      const margin = world.quote(port, index).sell - world.quote(market, index).buy;
      if (!best || margin > best.margin) best = { port, good, margin };
    });
  });
  byId('directory-good').textContent = GOODS[selectedGood].name + (selectedGood === 4 ? ' ask' : ' bid');
  byId('opportunity').textContent = best.margin > 0 ? best.good.name + ' · ' + signed(best.margin) + ' cr/unit' : 'No positive spread from this market';
  byId('opportunity-detail').textContent = best.margin > 0 ? 'Buy here → sell at ' + best.port.name : 'Select another origin to compare live quotes.';
}

function logbook(state) {
  if (shownLog === state.log.length) return;
  shownLog = state.log.length;
  const list = byId('log');
  list.replaceChildren(...state.log.slice().reverse().map(entry => {
    const row = document.createElement('li');
    row.className = entry.type;
    const timestamp = document.createElement('time');
    timestamp.textContent = entry.time;
    row.append(timestamp, entry.text);
    return row;
  }));
}

function showBanner(state) {
  const element = byId('banner');
  const active = state.banner && state.elapsed < state.banner.until && screen === 'play' ? state.banner : null;
  if (bannerShown === active) return;
  bannerShown = active;
  element.hidden = !active;
  if (active) {
    element.dataset.type = active.type;
    element.firstElementChild.textContent = active.title;
    element.lastElementChild.textContent = active.text;
  }
}

function refresh() {
  const state = world.state;
  resources(state);
  marketBoard(state);
  logbook(state);
  showBanner(state);
}

function setScreen(next) {
  screen = next;
  document.body.dataset.screen = screen;
  const state = world.state;
  const screens = {
    title: ['Veyra Exchange', 'Trade the sector. Clear ' + cash(CHARTER.target) + ' cr in five minutes. Survey signals can rewrite a route.', 'Launch charter ↵'],
    paused: ['Charter paused', 'Marrow is holding position.', 'Resume charter ↵'],
    won: ['Charter cleared', signed(state.profit) + ' cr net · ' + state.trades + ' trades · ' + state.discoveries + ' discoveries', 'Fly again ↵'],
    expired: ['Charter expired', signed(state.profit) + ' cr net before the deadline.', 'Try again ↵'],
    adrift: ['Marrow adrift', 'Propellant exhausted between berths.', 'Try again ↵'],
  };
  const copy = screens[screen];
  byId('notice').hidden = !copy;
  if (copy) {
    byId('headline').textContent = copy[0];
    byId('brief').textContent = copy[1];
    byId('primary').textContent = copy[2];
  }
  byId('pause').textContent = screen === 'paused' ? 'Resume [P]' : 'Pause [P]';
  byId('pause').disabled = screen !== 'play' && screen !== 'paused';
  refresh();
}

function launch() {
  audio.unlock();
  if (screen === 'paused') setScreen('play');
  else if (screen !== 'play') {
    world = createWorld(seed);
    selectedGood = 2;
    shownLog = -1;
    elapsedFrame = 0;
    setScreen('play');
  }
}

function react(cue) {
  if (!cue) return;
  audio.play(cue);
  if (world.state.outcome) setScreen(world.state.outcome);
}

function trade(side, index, amount) {
  if (screen !== 'play' || world.state.docked !== world.state.selected) return;
  audio.unlock();
  selectedGood = index;
  react(world.trade(side, index, amount));
  refresh();
}

function choose(market) {
  if (screen !== 'play' && screen !== 'title') return;
  world.select(market);
  refresh();
}

function cruise() {
  if (screen !== 'play') return;
  const market = world.state.markets[world.state.selected];
  if (world.state.course === market) world.state.course = null;
  else world.navigate(market);
  refresh();
}

function pause() {
  if (screen === 'play' || screen === 'paused') {
    elapsedFrame = 0;
    setScreen(screen === 'play' ? 'paused' : 'play');
  }
}

if (shot) {
  document.body.dataset.stagedShot = shot;
  const scene = stageShot(shot, world);
  setScreen(scene.screen);
  renderer.draw(world.state, scene.visualTime);
  window.__shotReady = true;
  addEventListener('resize', () => renderer.draw(world.state, scene.visualTime));
} else {
  const readPilot = bindPilot(canvas, (code, shift) => {
    audio.unlock();
    if (code === 'Enter') launch();
    if (code === 'KeyP' || code === 'Escape') pause();
    if (screen !== 'play') return;
    if (code === 'KeyR') cruise();
    if (code === 'KeyE') react(world.interact());
    if (/^Digit[1-5]$/.test(code)) selectedGood = Number(code.at(-1)) - 1;
    if (code === 'KeyB' || code === 'KeyV') trade(code === 'KeyB' ? 'buy' : 'sell', selectedGood, shift ? 5 : 1);
    refresh();
  }, (x, y) => {
    if (screen !== 'play' && screen !== 'title') return;
    const point = renderer.point(x, y);
    const { markets, sites } = world.state;
    const targets = [...markets.filter(market => !market.hidden), ...sites.filter(site => !site.found)];
    const target = targets.filter(entry => distance(entry, point) < 29 || distance(entry, { x: point.x, y: point.y + 35 }) < 27)
      .sort((a, b) => distance(a, point) - distance(b, point))[0];
    if (!target) return;
    if (Number.isInteger(target.id)) choose(target);
    else if (screen === 'play') {
      world.navigate(target);
      refresh();
    }
  });
  byId('primary').addEventListener('click', launch);
  byId('navigation').addEventListener('click', cruise);
  byId('pause').addEventListener('click', pause);
  byId('sound').addEventListener('click', event => {
    const muted = audio.toggle();
    event.currentTarget.textContent = muted ? 'Sound off' : 'Sound on';
    event.currentTarget.setAttribute('aria-pressed', String(muted));
    if (!muted) audio.unlock();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') pause();
  });
  let last = performance.now();
  let nextHud = 0;
  function frame(now) {
    const dt = Math.min(.15, Math.max(0, (now - last) / 1000));
    last = now;
    visualTime += dt;
    if (screen === 'play') {
      elapsedFrame += dt;
      const control = readPilot();
      while (elapsedFrame >= STEP && screen === 'play') {
        elapsedFrame -= STEP;
        react(world.step(STEP, control));
      }
      if (now >= nextHud) {
        refresh();
        nextHud = now + 120;
      }
    }
    renderer.draw(world.state, screen === 'title' ? visualTime : world.state.elapsed);
    requestAnimationFrame(frame);
  }
  setScreen('title');
  requestAnimationFrame(frame);
}
