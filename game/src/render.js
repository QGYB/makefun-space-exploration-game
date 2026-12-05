import { ANOMALY, HAZARDS, LIMIT, MAP, REQUIRED, SITES } from './config.js';
import { seededRandom } from './random.js';
import { clock } from './world.js';

const ink = '#f2eee2';
const dim = '#9baeb3';
const mint = '#89f7ce';
const line = '#283d45';

function text(g, value, x, y, size = 12, color = ink, face = 'monospace', weight = 500) {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${face}`;
  g.fillText(value, x, y);
}

function rule(g, x, y, x2, y2, color = line) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.strokeStyle = color; g.stroke();
}

function ring(g, x, y, r, color, width = 1) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.lineWidth = 1;
}

function dot(g, x, y, r, color) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill();
}

function polygon(g, points, color, stroke) {
  g.beginPath(); g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  g.closePath(); g.fillStyle = color; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.stroke(); }
}

function wrap(g, value, x, y, width, size, leading, color = ink) {
  const words = value.split(' ');
  let row = '';
  g.font = `500 ${size}px system-ui`;
  for (const word of words) {
    const next = row ? row + ' ' + word : word;
    if (row && g.measureText(next).width > width) {
      text(g, row, x, y, size, color, 'system-ui');
      row = word;
      y += leading;
    } else row = next;
  }
  if (row) text(g, row, x, y, size, color, 'system-ui');
}

function glow(g, x, y, r, color) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, '#00000000');
  g.fillStyle = gradient; g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function spaceLayer(seed) {
  const canvas = document.createElement('canvas');
  canvas.width = MAP.w; canvas.height = MAP.h;
  const g = canvas.getContext('2d');
  const random = seededRandom(seed);
  g.fillStyle = '#071017'; g.fillRect(0, 0, MAP.w, MAP.h);
  g.save(); g.translate(490, 280); g.rotate(-0.49); g.scale(1, 0.47);
  glow(g, 0, 0, 490, '#2c4262a0');
  glow(g, -72, 40, 355, '#28666675');
  glow(g, 125, -58, 270, '#6e3c6855');
  for (let i = 0; i < 150; i++) {
    const x = (random() - .5) * 980;
    const y = (random() - .5) * 430 + Math.sin(x / 115) * 63;
    glow(g, x, y, 24 + random() * 92, i % 3 ? '#79a7c10b' : '#a886b016');
  }
  g.restore();
  for (let i = 0; i < 1350; i++) {
    const x = random() * MAP.w, y = random() * MAP.h;
    const radius = random() ** 5 * 1.45 + .24;
    g.globalAlpha = .12 + random() * .65;
    dot(g, x, y, radius, i % 5 === 0 ? '#ffdabb' : '#c3e9ff');
  }
  g.globalAlpha = 1;
  for (let x = 16; x < MAP.w; x += 54) rule(g, x, 0, x, MAP.h, '#a9cfdb12');
  for (let y = 26; y < MAP.h; y += 54) rule(g, 0, y, MAP.w, y, '#a9cfdb12');
  return canvas;
}

function planet(g, radius, color, style) {
  g.save(); g.beginPath(); g.arc(0, 0, radius, 0, Math.PI * 2); g.clip();
  g.fillStyle = color; g.fillRect(-radius, -radius, radius * 2, radius * 2);
  const random = seededRandom(style === 'moon' ? 181 : 333);
  for (let i = 0; i < 55; i++) {
    const y = (random() - .5) * radius * 2;
    if (style === 'moon') {
      dot(g, (random() - .5) * radius * 2, y, random() * 6, i % 2 ? '#26353b39' : '#fff7bc55');
    } else {
      g.beginPath(); g.moveTo(-radius, y + 6);
      g.bezierCurveTo(-6, y - 11, 8, y + 7, radius, y - 4);
      g.strokeStyle = i % 2 ? '#fff1ca57' : '#63263f51'; g.lineWidth = .4 + random() * 2.3; g.stroke();
    }
  }
  const shadow = g.createRadialGradient(-radius * .38, -radius * .43, radius * .09, 4, 2, radius * 1.15);
  shadow.addColorStop(0, '#fff9df58'); shadow.addColorStop(.52, '#10202612'); shadow.addColorStop(1, '#050d1ddb');
  g.fillStyle = shadow; g.fillRect(-radius, -radius, radius * 2, radius * 2);
  g.restore(); ring(g, 0, 0, radius, color + 'aa');
}

function rock(g, random, x, y, radius, color) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4, r = radius * (.71 + random() * .38);
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
  polygon(g, points, '#263041', color);
  polygon(g, [points[4], points[5], points[6], [x + radius * .25, y - radius * .13], points[3]], color + '69');
}

function station(g, kind, color) {
  g.rotate(kind === 'factory' ? .25 : -.43);
  if (kind === 'relay') {
    for (const x of [-34, 12]) {
      g.fillStyle = '#193c46'; g.fillRect(x, -10, 22, 20);
      g.strokeStyle = color; g.strokeRect(x, -10, 22, 20);
      for (let i = 4; i < 22; i += 4) rule(g, x + i, -10, x + i, 10, '#5baba9');
      rule(g, x, 0, x + 22, 0, '#5baba9');
    }
    polygon(g, [[-15, 0], [-7,-15], [7,-15], [15,0], [7,15], [-7,15]], '#395a62', '#dbf7df');
    ring(g, 0, 0, 6, color, 2);
  } else {
    ring(g, 0, 0, 25, '#84beb2', 3);
    ring(g, 0, 0, 20, '#365565', 3);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      polygon(g, [[-4, -31], [4, -31], [7, -11], [-7, -11]], '#50737a', '#98cec2');
      dot(g, 0, -29, 2, color);
    }
    polygon(g, [[-12, -9], [7, -12], [13, 7], [-6, 13]], '#31525d', color);
    dot(g, 0, 0, 4, '#f9e8bc');
  }
}

function siteArt(g, site, index) {
  const { x, y, kind, color } = site;
  const random = seededRandom(130 + index * 61);
  glow(g, x, y, 65, color + '28');
  g.save(); g.translate(x, y);
  if (kind === 'relay' || kind === 'factory') station(g, kind, color);
  if (kind === 'rings') {
    g.rotate(-.26);
    for (let i = 0; i < 8; i++) {
      g.beginPath(); g.ellipse(0, 0, 37 + i * 1.7, 9 + i * .6, 0, 0, Math.PI * 2);
      g.strokeStyle = i % 3 ? '#e7b69892' : '#854d63'; g.stroke();
    }
    planet(g, 28, color, kind);
    for (let i = 0; i < 8; i++) {
      g.beginPath(); g.ellipse(0, 0, 37 + i * 1.7, 9 + i * .6, 0, .02, Math.PI - .02);
      g.strokeStyle = i % 3 ? '#e7b698b9' : '#854d63'; g.stroke();
    }
  }
  if (kind === 'moon') {
    planet(g, 31, color, kind);
    g.rotate(-.52); g.scale(1, .44);
    dot(g, 2, -10, 17, '#17282d'); ring(g, 2, -10, 17, '#e8dba8', 2); ring(g, 2, -10, 10, '#647f74');
  }
  if (kind === 'comet') {
    g.rotate(-.34);
    const tail = g.createLinearGradient(-78, 0, 10, 0);
    tail.addColorStop(0, '#4477aa00'); tail.addColorStop(1, '#78cbfbd0');
    for (let i = 0; i < 21; i++) {
      g.beginPath(); g.moveTo(-34 - random() * 63, (random() - .5) * 34);
      g.quadraticCurveTo(-22, random() * 24 - 12, 4, random() * 12 - 6);
      g.strokeStyle = tail; g.stroke();
    }
    rock(g, random, 5, 0, 13, color); dot(g, 9, -5, 3, '#e8f9ff');
  }
  if (kind === 'tomb' || kind === 'shoal') {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 22 + random() * 21;
      rock(g, random, Math.cos(a) * r, Math.sin(a) * r * .8, 2 + random() * 7, color);
    }
    rock(g, random, 0, 0, kind === 'tomb' ? 26 : 21, color);
    if (kind === 'tomb') {
      polygon(g, [[-10,14],[-8,-13],[4,-19],[10,11]], '#121828', color);
      for (let i = -7; i < 10; i += 5) rule(g, -4, i, 4, i - 2, color);
    } else {
      polygon(g, [[-18,2],[-6,-4],[-1,2],[9,-12],[6,3],[15,9],[3,7],[-2,15],[-5,5]], '#fd7f54', '#ffc68d');
    }
  }
  if (kind === 'wrecks') {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.1;
      rock(g, random, Math.cos(a) * (12 + i * 4), Math.sin(a) * (6 + i * 3), 3 + random() * 6, color);
    }
    g.rotate(-.35);
    polygon(g, [[-30,7],[-24,-7],[-4,-11],[-8,-2],[-2,5],[-12,10]], '#59404a', color);
    polygon(g, [[3,-8],[19,-9],[33,1],[24,8],[4,7],[9,0]], '#59404a', color);
    for (const y of [-4, 0, 4]) rule(g, 12, y, 22, y, '#ffb683');
  }
  if (kind === 'vault') {
    g.rotate(.24);
    polygon(g, [[-28,-12],[8,-20],[29,-8],[29,10],[-8,21],[-29,9]], '#273658', color);
    polygon(g, [[-28,-12],[8,-20],[29,-8],[-8,3]], '#546f9b', '#a8c7ff');
    polygon(g, [[-8,3],[29,-8],[29,10],[-8,21]], '#20283d', '#7595cf');
    for (let i = 0; i < 5; i++) rule(g, -3 + i * 6, 7 - i * 1.8, -3 + i * 6, 13 - i * 1.8, color);
  }
  g.restore();
}

function fold(g, time, resolved) {
  const { x, y } = ANOMALY;
  const color = resolved ? '#a2ffcf' : '#dfbcff';
  glow(g, x, y, 114, resolved ? '#58eaa653' : '#b277ee55');
  g.save(); g.translate(x, y);
  for (let i = 0; i < 22; i++) {
    g.save(); g.rotate(i * .114 + time * .08);
    g.beginPath(); g.ellipse(0, 0, 49 + i * .75, 11 + i * .55, 0, i * .13, Math.PI * 1.76);
    g.strokeStyle = i % 4 ? color + '55' : color + 'dd'; g.stroke();
    g.restore();
  }
  ring(g, 0, 0, 69, color + '4f');
  dot(g, 0, 0, 16, '#08101a'); ring(g, 0, 0, 17, color);
  polygon(g, [[0,-11],[7,0],[0,11],[-7,0]], color);
  g.restore();
}

function hazardArt(g, hazard) {
  const { x, y, r, color, type } = hazard;
  glow(g, x, y, r + 13, color + '22');
  g.setLineDash([2, 6]); ring(g, x, y, r, color + '91'); g.setLineDash([]);
  const random = seededRandom(x);
  for (let i = 0; i < 39; i++) {
    const a = random() * Math.PI * 2, d = Math.sqrt(random()) * (r - 4);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    rule(g, px, py, px + 2 + random() * 3, py - 2, color + '70');
  }
  g.fillStyle = '#101826'; g.fillRect(x - 6, y - 8, 12, 15);
  text(g, '!', x - 4, y + 4, 14, color);
  g.textAlign = 'center'; text(g, type, x, y + 22, 10, color); g.textAlign = 'left';
}

function shipArt(g, world, time) {
  const { ship, course, trail } = world;
  if (course) {
    g.setLineDash([5, 7]);
    rule(g, ship.x, ship.y, course.x, course.y, '#a0ffdf91');
    g.setLineDash([]); ring(g, course.x, course.y, 40, '#a0ffdf91');
  }
  for (const point of trail) dot(g, point.x, point.y, 1.6, `rgba(130,247,223,${Math.max(0, .48 * (1 - (world.time - point.time) / 1.75))})`);
  glow(g, ship.x, ship.y, 35, '#77ffd97a');
  g.save(); g.translate(ship.x, ship.y); g.rotate(ship.angle);
  if (ship.firing) {
    const length = 30 + Math.sin(time * 51) * 8;
    polygon(g, [[-8,-7],[-length,0],[-8,7]], '#48eac954');
    polygon(g, [[-8,-3],[-length * .74,0],[-8,3]], '#afffe6');
  }
  polygon(g, [[19,0],[-12,-10],[-7,-3],[-12,0],[-7,3],[-12,10]], '#f2f4dc', '#65facd');
  polygon(g, [[11,0],[-4,-4],[-5,4]], '#39657a');
  g.restore();
}

function labelSite(g, site, index, world) {
  const checked = world.charted.has(index);
  const title = `${checked ? '✓' : String(index + 1).padStart(2, '0')}  ${site.name}`;
  g.font = '700 15px system-ui';
  const width = g.measureText(title).width + 15;
  const y = site.y + (site.kind === 'vault' ? -48 : site.kind === 'rings' ? 38 : 33);
  g.fillStyle = '#0b1620ed'; g.fillRect(site.x - width / 2, y, width, 23);
  g.textAlign = 'center';
  text(g, title, site.x, y + 16, 15, checked ? mint : ink, 'system-ui', 700);
  if (site.safe) text(g, 'FUEL / REPAIR', site.x, y + 36, 9, mint);
  g.textAlign = 'left';
}

function meter(g, title, amount, x, color) {
  text(g, title, x, 41, 11, dim);
  text(g, String(Math.ceil(amount)).padStart(3, '0') + '%', x, 67, 23, ink, 'monospace', 700);
  g.fillStyle = '#29353c'; g.fillRect(x, 79, 98, 4);
  g.fillStyle = amount < 25 ? '#ff987e' : color; g.fillRect(x, 79, 98 * amount / 100, 4);
}

function header(g, world) {
  text(g, 'FIELD OFFICE  /  VESSEL 06', 30, 34, 12, mint);
  text(g, 'The Quiet Register', 27, 88, 54, ink, 'Georgia', 500);
  text(g, 'SALVAGE ARCHAEOLOGY  /  SECTOR V-09', 31, 114, 11, dim);
  meter(g, 'PROPELLANT', world.fuel, 645, mint);
  meter(g, 'HULL', world.hull, 769, '#9bc7fb');
  text(g, 'WINDOW REMAINING', 899, 41, 11, dim);
  text(g, clock(Math.max(0, LIMIT - world.time)).slice(0, 5), 899, 67, 23, ink, 'monospace', 700);
  text(g, `${world.credits} salvage credits`, 899, 88, 11, dim);
  rule(g, 1051, 29, 1051, 104);
  text(g, 'CHARTED', 1074, 41, 12, mint);
  text(g, `${String(world.charted.size).padStart(2, '0')} / 09`, 1071, 92, 43, ink, 'Georgia');
}

function archive(g, world, offset) {
  const x = 940, y = 139, w = 312;
  g.fillStyle = '#101c24'; g.fillRect(x, y, w, 566); g.strokeStyle = line; g.strokeRect(x + .5, y + .5, w - 1, 565);
  text(g, 'VESSEL MANIFEST', x + 17, y + 27, 11, mint);
  text(g, 'Sector checklist', x + 16, y + 57, 24, ink, 'Georgia');
  for (let i = 0; i < SITES.length; i++) {
    const row = y + 83 + i * 21;
    const checked = world.charted.has(i);
    if (i === world.focus) { g.fillStyle = '#20323b'; g.fillRect(x + 11, row - 14, w - 22, 19); }
    text(g, checked ? '✓' : '·', x + 18, row, 14, checked ? mint : dim);
    text(g, SITES[i].name, x + 39, row, 13, checked ? ink : '#c1cacf', 'system-ui', 650);
    g.textAlign = 'right'; text(g, SITES[i].label, x + w - 18, row, 9, SITES[i].safe ? mint : dim); g.textAlign = 'left';
  }
  rule(g, x + 16, y + 270, x + w - 16, y + 270);
  text(g, 'DISCOVERY LOG', x + 17, y + 294, 11, mint);
  g.textAlign = 'right'; text(g, `${world.log.length} ${world.log.length === 1 ? 'FRAGMENT' : 'FRAGMENTS'}`, x + w - 17, y + 294, 11, dim); g.textAlign = 'left';
  if (!world.log.length) {
    text(g, 'Awaiting first recovery', x + 17, y + 332, 22, ink, 'Georgia');
    wrap(g, 'Dock at Lamplock to read the relay and collect fuel. Trace the fragments back to the Listening Fold.', x + 17, y + 359, 258, 15, 22, dim);
    rule(g, x + 17, y + 458, x + w - 17, y + 458);
    text(g, 'THE LISTENING FOLD', x + 17, y + 485, 11, '#dfbcff');
    wrap(g, 'Six fragments unlock the Fold. Chart all nine sites to complete the survey.', x + 17, y + 511, 258, 14, 20, dim);
    return;
  }
  const ordered = world.log.slice().reverse();
  for (let j = 0; j < 2; j++) {
    const index = ordered[offset + j];
    if (index === undefined) break;
    const site = SITES[index], top = y + 319 + j * 105;
    if (j) rule(g, x + 17, top - 16, x + w - 17, top - 16);
    text(g, `${String(index + 1).padStart(2, '0')}  /  ${site.name.toUpperCase()}`, x + 17, top, 11, site.color);
    wrap(g, site.text, x + 17, top + 23, 276, 14, 18);
    const next = SITES[site.clue];
    text(g, next ? `TRACE → ${next.name}${world.charted.has(site.clue) ? ' ✓' : ''}` : 'TRACE → The Listening Fold', x + 17, top + 79, 11, mint);
  }
  if (ordered.length > 2) text(g, `[  ]  ARCHIVE   ${offset + 1}–${Math.min(offset + 2, ordered.length)} / ${ordered.length}`, x + 17, y + 548, 11, dim);
}

function statusBand(g, world) {
  const textByPhase = {
    start: ['READY TO DEPART', 'Recover the fragments. Find out what the Fold heard.', 'ENTER  Launch survey'],
    won: ['SURVEY COMPLETE  /  ' + clock(world.time), 'Nine sites charted. The Listening Fold is stable.', 'ENTER  Fly again'],
    lost: ['SIGNAL LOST', world.notice, 'ENTER  Fly again'],
  };
  const scan = world.scan;
  const phase = textByPhase[world.phase];
  const label = phase?.[0] ?? (scan ? 'SCAN IN PROGRESS' : world.hazard?.type ?? 'FLIGHT STATUS');
  const message = phase?.[1] ?? (world.hazard ? 'Hazard exposure  ·  fuel and hull degrading' : world.notice);
  g.fillStyle = '#14262d'; g.fillRect(29, 650, 890, 54);
  g.fillStyle = world.hazard ? '#ff987e' : mint; g.fillRect(29, 650, 3, 54);
  text(g, label, 45, 670, 10, mint);
  text(g, message, 45, 691, 16, ink, 'system-ui', 650);
  const button = phase?.[2] ?? (scan ? `${Math.floor(scan.elapsed / scan.duration * 100)}%  SAMPLING` : '');
  if (button) {
    g.fillStyle = '#24433f'; g.fillRect(698, 660, 206, 33);
    g.textAlign = 'center'; text(g, button, 801, 682, 13, '#c9ffe8'); g.textAlign = 'left';
  }
}

function controls(g) {
  rule(g, 28, 729, 1252, 729);
  const items = [['CLICK','Plot & cruise'], ['W / A / D','Thrust / turn'], ['SPACE','Brake'], ['C','Cruise toggle'],
    ['E','Dock / scan'], ['P','Pause'], ['[ / ]','Read log'], ['M','Sound'], ['R','Restart']];
  let x = 29;
  for (const [key, action] of items) {
    text(g, key, x, 753, 12, mint, 'monospace', 700);
    text(g, action, x, 775, 13, dim, 'system-ui');
    x += key === 'CLICK' || key === 'W / A / D' ? 146 : 116;
  }
}

export function createRenderer(canvas, seed) {
  const g = canvas.getContext('2d', { alpha: false });
  const stars = spaceLayer(seed);
  return (world, time, offset = 0, paused = false) => {
    g.fillStyle = '#09141b'; g.fillRect(0, 0, canvas.width, canvas.height);
    header(g, world);
    g.save(); g.beginPath(); g.rect(MAP.x, MAP.y, MAP.w, MAP.h); g.clip();
    g.drawImage(stars, MAP.x, MAP.y);
    for (const hazard of HAZARDS) hazardArt(g, hazard);
    fold(g, time, world.resolved);
    for (let i = 0; i < SITES.length; i++) {
      const site = SITES[i];
      if (world.charted.has(i)) {
        g.setLineDash([2, 5]); ring(g, site.x, site.y, 39, '#9af9d189'); g.setLineDash([]);
      }
      siteArt(g, site, i);
      labelSite(g, site, i, world);
    }
    const pulse = world.scan ? { site: world.scan.site, age: world.scan.elapsed } : world.pulse;
    if (pulse && pulse.age < 1.7) {
      for (let j = 0; j < 3; j++) ring(g, pulse.site.x, pulse.site.y, 32 + j * 15 + pulse.age * 29, ['#91ffe8', '#91ffe894', '#91ffe845'][j], 1.5);
    }
    shipArt(g, world, time);
    g.textAlign = 'center';
    text(g, 'THE LISTENING FOLD', ANOMALY.x, ANOMALY.y + 87, 13, '#f3d7ff', 'monospace', 700);
    text(g, world.resolved ? '◆  RESOLVED' : `${Math.min(world.log.length, REQUIRED)} / ${REQUIRED} SIGNALS TO TUNE`, ANOMALY.x, ANOMALY.y + 105, 10, world.resolved ? mint : '#d0aee0');
    g.textAlign = 'left';
    g.fillStyle = '#0c1922e6'; g.fillRect(28, 139, 892, 48);
    text(g, 'V-09   /   SECTOR CARTOGRAPHY', 45, 168, 13, ink, 'monospace', 700);
    text(g, '◉  SURVEY SITE      ◇  ANOMALY      !  HAZARD', 534, 168, 11, dim);
    statusBand(g, world);
    if (paused) {
      g.fillStyle = '#061017da'; g.fillRect(319, 361, 332, 126);
      g.strokeStyle = mint; g.strokeRect(319.5, 361.5, 331, 125);
      text(g, 'Survey paused', 351, 419, 41, ink, 'Georgia');
      text(g, 'P  /  RESUME FLIGHT', 354, 451, 13, mint);
    }
    g.restore();
    g.strokeStyle = line; g.strokeRect(28.5, 139.5, 891, 565);
    archive(g, world, offset);
    controls(g);
  };
}
