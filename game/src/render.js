
import { FLIGHT, MAP } from './config.js';
import { seededRandom } from './random.js';

const TAU = Math.PI * 2;
const amber = '#ffc578';
const cyan = '#8cddd3';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const random = seededRandom(143);
  const stars = Array.from({ length: 490 }, () => ({
    x: random() * MAP.width, y: random() * MAP.height,
    size: .4 + random() ** 3 * 2, depth: random(), glow: random(),
  }));
  const sky = document.createElement('canvas');
  sky.width = MAP.width;
  sky.height = MAP.height;
  const paint = sky.getContext('2d');
  paint.fillStyle = '#071719';
  paint.fillRect(0, 0, MAP.width, MAP.height);
  for (let index = 0; index < 700; index++) {
    const t = random();
    const x = t * 1070 - 70;
    const y = 355 - t * 255 + Math.sin(t * 8.8) * 54 + (random() - .5) * 290;
    const radius = 13 + random() * 66;
    const haze = paint.createRadialGradient(x, y, 0, x, y, radius);
    haze.addColorStop(0, t > .55 ? 'rgba(118,83,52,.035)' : 'rgba(39,140,122,.042)');
    haze.addColorStop(1, 'transparent');
    paint.fillStyle = haze;
    paint.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  let scale = 1;
  let viewX = 0;
  let viewY = 0;

  function circle(x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
  }

  function glow(x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function polygon(points, fill, stroke) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function words(text, x, y, size, color, align = 'left', font = 'monospace') {
    ctx.font = size + 'px ' + font;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function planet(x, y, radius, light, middle, ring) {
    ctx.save();
    ctx.translate(x, y);
    glow(0, 0, radius * 1.75, middle + '75');
    if (ring) {
      ctx.save();
      ctx.rotate(-.32);
      for (let line = 0; line < 11; line++) {
        ctx.strokeStyle = line % 3 === 0 ? '#dcad746a' : '#ab956245';
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.32 + line * 2.2, radius * .30 + line * .64, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    circle(0, 0, radius);
    ctx.clip();
    const surface = ctx.createLinearGradient(0, -radius, 0, radius);
    surface.addColorStop(0, light);
    surface.addColorStop(.44, middle);
    surface.addColorStop(1, '#162c2d');
    ctx.fillStyle = surface;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.rotate(-.29);
    for (let line = -radius; line < radius; line += 3) {
      const height = 1.1 + Math.sin(line * .32) ** 2 * 2.3;
      ctx.fillStyle = line % 2 === 0 ? '#ffe5af2e' : '#1c263249';
      ctx.beginPath();
      ctx.ellipse(4, line, radius * 1.25, height, 0, 0, TAU);
      ctx.fill();
    }
    const shadow = ctx.createRadialGradient(-radius * .48, -radius * .56, 1, 0, 0, radius * 1.05);
    shadow.addColorStop(0, '#ffe7bb3d');
    shadow.addColorStop(.57, 'transparent');
    shadow.addColorStop(1, '#040e15df');
    ctx.fillStyle = shadow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.strokeStyle = light + '90';
    circle(0, 0, radius);
    ctx.stroke();
    if (ring) {
      ctx.rotate(-.32);
      for (let line = 0; line < 11; line++) {
        ctx.strokeStyle = line % 3 === 0 ? '#e1ba817d' : '#ab956249';
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.32 + line * 2.2, radius * .30 + line * .64, 0, .05, Math.PI - .05);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function backdrop(ship, time) {
    ctx.drawImage(sky, 0, 0);
    for (const star of stars) {
      const x = (star.x - ship.x * star.depth * .025 + MAP.width) % MAP.width;
      const y = (star.y - ship.y * star.depth * .025 + MAP.height) % MAP.height;
      ctx.globalAlpha = (.22 + star.glow * .63) * (.86 + .14 * Math.sin(time + star.x));
      ctx.fillStyle = star.depth < .32 ? '#ffc99b' : '#b7e5db';
      ctx.fillRect(x, y, star.size, star.size);
      if (star.size > 2.22) {
        ctx.fillRect(x - 3, y + .8, 8, .7);
        ctx.fillRect(x + .8, y - 3, .7, 8);
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#9ac9b515';
    ctx.beginPath();
    for (let x = 50; x < MAP.width; x += 80) {
      ctx.moveTo(x, 58); ctx.lineTo(x, 507);
    }
    for (let y = 92; y < 505; y += 80) {
      ctx.moveTo(25, y); ctx.lineTo(875, y);
    }
    ctx.stroke();
    planet(826, 230, 82, '#e8b775', '#997252', true);
    planet(73, 332, 55, '#8bd8b3', '#417e76', false);
    planet(555, 498, 26, '#aa9abf', '#655981', false);
    words('VEYRA SECTOR', 27, 35, 18, '#d4ebe0');
    words('LOCAL NAVIGATION', 872, 35, 13, '#8eb6ab', 'right');
    words('✦ Survey signal     ◇ Surveyed', 872, 520, 12, cyan, 'right');
  }

  function port(market, state, time) {
    const { x, y, color, kind, name, id } = market;
    const active = state.selected === id;
    const rim = active ? amber : color;
    glow(x, y, active ? 52 : 39, color + (active ? '64' : '38'));
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = rim + '8c';
    ctx.setLineDash(active ? [7, 3] : [2, 4]);
    circle(0, 0, active ? 23 : 19);
    ctx.stroke();
    ctx.setLineDash([]);
    if (kind === 'Colony') {
      ctx.fillStyle = '#172e2d';
      ctx.fillRect(-13, 4, 26, 5);
      for (const [offset, radius] of [[-6, 8], [8, 5]]) {
        ctx.beginPath();
        ctx.arc(offset, 4, radius, Math.PI, TAU);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    } else if (kind === 'Station') {
      ctx.rotate(.45 + id * .52);
      ctx.fillStyle = '#163337';
      ctx.fillRect(-17, -4, 34, 8);
      ctx.strokeStyle = color;
      ctx.strokeRect(-17, -4, 34, 8);
      polygon([[0,-12],[10,-6],[10,6],[0,12],[-10,6],[-10,-6]], '#234746', color);
      ctx.fillStyle = '#f4ca84';
      ctx.fillRect(-2, -5, 4, 10);
    } else {
      polygon([[0,-13],[11,4],[4,11],[-12,5]], '#263337', color);
      ctx.fillStyle = color;
      ctx.globalAlpha = .55 + .45 * Math.sin(time * 3);
      ctx.fillRect(-3, -2, 6, 4);
    }
    ctx.restore();
    ctx.font = '600 15px system-ui';
    const labelWidth = ctx.measureText(name).width + 16;
    ctx.fillStyle = '#071619e8';
    ctx.fillRect(x - labelWidth / 2, y - 46, labelWidth, 20);
    words(name, x, y - 31, '600 15', active ? amber : '#e2f0e6', 'center', 'system-ui');
  }

  function signal(site, time) {
    const radius = site.found ? 9 : 11 + 2 * Math.sin(time * 3);
    const { x, y } = site;
    glow(x, y, 33, '#65e6cb48');
    polygon([[x,y-radius],[x+radius,y],[x,y+radius],[x-radius,y]], '#143435', cyan);
    words(site.found ? '◇' : '✦', x, y + 4, 13, '#bafde6', 'center');
    words(site.name, x, y + 28, 13, cyan, 'center');
  }

  function route(state) {
    const destination = state.course || state.markets[state.selected];
    if (!destination || state.docked === destination.id) return;
    const ship = state.ship;
    ctx.strokeStyle = state.course ? amber : '#ffc57885';
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(destination.x, destination.y);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
  }

  function marrow(state, time) {
    const { ship } = state;
    for (const spark of state.particles) {
      ctx.globalAlpha = spark.life / .68;
      ctx.fillStyle = '#ffbc70';
      circle(spark.x, spark.y, spark.radius);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    glow(ship.x, ship.y, 48, '#ffc48744');
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    const nose = [[27,0],[7,-9],[-2,-9],[-14,-17],[-23,-15],[-20,-5],[-23,0],[-20,5],[-23,15],[-14,17],[-2,9],[7,9]];
    if (ship.thrust > .02) {
      const tail = 25 + ship.thrust * 18 + Math.sin(time * 49) * 5;
      glow(-tail, 0, 31, '#fa833d80');
      for (const y of [-9, 9]) polygon([[-18,y-3],[-tail,y],[-18,y+3]], '#ffd289');
    }
    polygon(nose, '#e0a569', '#ffe6a7');
    polygon([[22,0],[4,-6],[-10,-5],[-19,0],[-10,5],[4,6]], '#21383b', '#4f7569');
    polygon([[16,0],[5,-3],[1,0],[5,3]], '#a2ffe4');
    ctx.fillStyle = '#ffe1a4';
    ctx.fillRect(-20,-12,8,3);
    ctx.fillRect(-20,9,8,3);
    ctx.restore();
    words('MARROW', ship.x, ship.y + 36, 13, amber, 'center');
    const sweep = state.scan ? state.scan.progress / FLIGHT.scanTime :
      state.lastScan ? 1 + (state.elapsed - state.lastScan.time) * .8 : 3;
    if (sweep <= 2) {
      ctx.strokeStyle = cyan;
      ctx.globalAlpha = sweep > 1 ? 2 - sweep : .9;
      circle(ship.x, ship.y, 30 + sweep * 44);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function draw(state, time = state.elapsed) {
    const ratio = Math.min(2, devicePixelRatio);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    scale = Math.min(width / MAP.width, height / MAP.height);
    viewX = (width - MAP.width * scale) / 2;
    viewY = (height - MAP.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#091a1c';
    ctx.fillRect(0, 0, width, height);
    ctx.setTransform(scale, 0, 0, scale, viewX, viewY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, MAP.width, MAP.height);
    ctx.clip();
    backdrop(state.ship, time);
    route(state);
    state.sites.forEach(site => signal(site, time));
    state.markets.filter(market => !market.hidden).forEach(market => port(market, state, time));
    marrow(state, time);
    ctx.restore();
  }

  function point(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((clientX - bounds.left) * canvas.width / bounds.width - viewX) / scale,
      y: ((clientY - bounds.top) * canvas.height / bounds.height - viewY) / scale,
    };
  }

  return { draw, point };
}
